// Ảnh / video tải lên từ trang quản trị: nén rồi lưu thành file trong thư mục uploads của server.
// File tải lên trước đây nằm trong MongoDB (collection Image, GridFS "videos") vẫn xem được.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { Image } from './models.js';
import { dbReady } from './products.js';

export const MAX_VIDEO_MB = 40;
export const MAX_IMAGE_MB = 25;
const CACHE = 'public, max-age=31536000, immutable';
const run = promisify(execFile);

// Đọc biến môi trường lúc dùng, vì .env được nạp sau khi import
export const uploadDir = (kind) => path.join(
  process.env.UPLOAD_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads'),
  kind,
);
const newId = () => randomBytes(12).toString('hex');

// Nhận diện theo nội dung file, không tin tên hay Content-Type trình duyệt gửi
export function imageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function videoType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'video/webm';
  if (buffer.toString('ascii', 4, 8) !== 'ftyp') return null;
  // Cùng khung "ftyp" nhưng là ảnh hoặc .mov, trình duyệt không phát được
  return ['qt  ', 'heic', 'heix', 'mif1', 'avif'].includes(buffer.toString('ascii', 8, 12)) ? null : 'video/mp4';
}

// Rộng tối đa 2000px (đủ nét trên màn hình lớn), cao tối đa 8000px để ảnh dài không bị bóp nhỏ
export async function compressImage(buffer) {
  const meta = await sharp(buffer).metadata();
  const output = await sharp(buffer)
    .rotate() // xoay đúng chiều ảnh chụp điện thoại
    .resize({ width: 2000, height: 8000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100, smartSubsample: true, effort: 5 })
    .toBuffer();
  // File gốc đã nhẹ hơn và không cần xử lý gì thêm thì giữ nguyên, tránh nén chồng làm giảm nét
  const keep = buffer.length <= output.length && meta.width <= 2000 && meta.height <= 8000 && !meta.exif;
  return keep ? { data: buffer, ext: meta.format === 'jpeg' ? 'jpg' : meta.format } : { data: output, ext: 'webp' };
}

export async function saveImage(buffer) {
  const { data, ext } = await compressImage(buffer);
  const id = newId();
  await fs.mkdir(uploadDir('images'), { recursive: true });
  await fs.writeFile(path.join(uploadDir('images'), `${id}.${ext}`), data);
  return id;
}

// Nén về H.264 720p (cạnh ngắn tối đa 720px) bằng ffmpeg cài trên máy chủ. libx264 nén tốt nhất, bản ffmpeg không có thì dùng libopenh264.
export async function compressVideo(input, output) {
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const encoders = [['libx264', '-crf', '26', '-preset', 'medium', '-maxrate', '1800k', '-bufsize', '3600k'], ['libopenh264', '-b:v', '1500k']];
  let failure;
  for (const [codec, ...options] of encoders) {
    try {
      await run(ffmpeg, [
        '-y', '-v', 'error', '-i', input,
        '-map', '0:v:0', '-map', '0:a:0?',
        '-vf', "scale=w='if(gt(iw,ih),-2,trunc(min(720,iw)/2)*2)':h='if(gt(iw,ih),trunc(min(720,ih)/2)*2,-2)'",
        '-c:v', codec, ...options, '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', output,
      ], { timeout: 5 * 60 * 1000, windowsHide: true });
      return;
    } catch (error) {
      failure = error;
      if (error.code === 'ENOENT') break; // máy chủ chưa cài ffmpeg
    }
  }
  throw failure;
}

export async function saveVideo(buffer, mime) {
  const dir = uploadDir('videos');
  await fs.mkdir(dir, { recursive: true });
  const id = newId();
  const original = path.join(dir, `${id}.${mime === 'video/webm' ? 'webm' : 'mp4'}`);
  const temp = path.join(dir, `${id}.tmp.mp4`);
  await fs.writeFile(original, buffer);
  try {
    await compressVideo(original, temp);
    // Chỉ thay khi bản nén thật sự nhẹ hơn
    if ((await fs.stat(temp)).size < buffer.length) {
      await fs.rm(original);
      await fs.rename(temp, path.join(dir, `${id}.mp4`));
    }
  } catch (error) {
    console.warn(`Không nén được video, giữ file gốc: ${error.message}`);
  }
  await fs.rm(temp, { force: true });
  return id;
}

// Trả file trên đĩa nếu có (kèm hỗ trợ Range cho video trên iPhone)
async function sendUpload(res, kind, id, extensions) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  const root = uploadDir(kind);
  for (const ext of extensions) {
    const name = `${id.toLowerCase()}.${ext}`;
    if (await fs.stat(path.join(root, name)).catch(() => null)) {
      res.sendFile(name, { root, maxAge: '1y', immutable: true });
      return true;
    }
  }
  return false;
}

// Header Range dạng "bytes=0-", "bytes=10-500" hoặc "bytes=-10"; end tính cả byte cuối
export function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '');
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

export async function serveImage(req, res) {
  const { id } = req.params;
  if (await sendUpload(res, 'images', id, ['webp', 'jpg', 'png'])) return;
  const image = dbReady() && mongoose.isValidObjectId(id) ? await Image.findById(id) : null;
  if (!image) return res.status(404).end();
  res.set('Cache-Control', CACHE).type(image.mime).send(image.data);
}

const videoBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'videos' });

// iPhone chỉ phát video khi server trả được từng đoạn (Range)
export async function serveVideo(req, res) {
  const { id } = req.params;
  if (await sendUpload(res, 'videos', id, ['mp4', 'webm'])) return;
  const [file] = dbReady() && /^[a-f0-9]{24}$/i.test(id)
    ? await videoBucket().find({ _id: new mongoose.Types.ObjectId(id) }).toArray()
    : [];
  if (!file) return res.status(404).end();

  const size = file.length;
  const range = parseRange(req.headers.range, size);
  if (req.headers.range && !range) return res.status(416).set('Content-Range', `bytes */${size}`).end();
  const { start, end } = range ?? { start: 0, end: size - 1 };

  res.status(range ? 206 : 200).set({
    'Content-Type': file.metadata?.mime ?? 'video/mp4',
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': CACHE,
    ...(range && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
  });
  const stream = videoBucket().openDownloadStream(file._id, { start, end: end + 1 });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}
