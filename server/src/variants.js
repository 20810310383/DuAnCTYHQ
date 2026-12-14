// Bản ảnh thu nhỏ (?w=) và ảnh bìa video: tạo từ bản gốc khi có người xem, lưu vào uploads/cache.
// Bản gốc không bị sửa; xoá thư mục cache bất cứ lúc nào cũng được.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createWriteStream } from 'node:fs';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { IMAGE_WIDTHS } from '../../shared/media.js';
import { uploadDir } from './media.js';
import { Image } from './models.js';
import { dbReady } from './products.js';

const run = promisify(execFile);
const CACHE = 'public, max-age=31536000, immutable';
const isId = (id) => /^[a-f0-9]{24}$/i.test(id);
const exists = (file) => fs.stat(file).then(() => true, () => false);

// Đường dẫn file gốc trên đĩa, hoặc dữ liệu cũ còn nằm trong MongoDB
async function original(id) {
  if (!isId(id)) return null;
  for (const ext of ['webp', 'jpg', 'png']) {
    const file = path.join(uploadDir('images'), `${id.toLowerCase()}.${ext}`);
    if (await exists(file)) return file;
  }
  return dbReady() ? (await Image.findById(id))?.data ?? null : null;
}

// Nhiều khách cùng xin một bản chưa có thì chỉ tạo một lần; ghi file tạm rồi đổi tên để không ai đọc phải file dở
const pending = new Map();
function cached(name, build) {
  const file = path.join(uploadDir('cache'), name);
  if (!pending.has(file)) {
    pending.set(file, (async () => {
      if (await exists(file)) return file;
      const data = await build();
      if (!data) return null;
      await fs.mkdir(path.dirname(file), { recursive: true });
      const temp = `${file}.${randomBytes(4).toString('hex')}.tmp`;
      await fs.writeFile(temp, data);
      await fs.rename(temp, file);
      return file;
    })().finally(() => pending.delete(file)));
  }
  return pending.get(file);
}

const send = (res, file, type) => res.type(type).sendFile(path.basename(file), {
  root: path.dirname(file),
  headers: { 'Cache-Control': CACHE },
});

const MAX_BYTES = 150 * 1024;

// Ảnh nhiều chi tiết nén mức thường vẫn nặng thì hạ dần chất lượng cho tới khi vừa
async function encode(source, width, webp) {
  const image = sharp(source).rotate().resize({ width, withoutEnlargement: true });
  let data;
  for (const quality of [76, 66, 56, 46]) {
    data = await (webp
      ? image.clone().webp({ quality, smartSubsample: true, effort: 4 })
      : image.clone().flatten({ background: '#fff' }).jpeg({ quality: quality + 2, mozjpeg: true })
    ).toBuffer();
    if (data.length <= MAX_BYTES) break;
  }
  return data;
}

// /api/images/:id?w=480 —không có w hợp lệ thì chuyển tiếp cho bản gốc
export async function resizeImage(req, res, next) {
  const id = req.params.id.toLowerCase();
  const width = Number(req.query.w);
  if (!IMAGE_WIDTHS.includes(width) || !isId(id)) return next();
  const webp = Boolean(req.headers.accept?.includes('image/webp'));
  let file;
  try {
    // "v2": đổi số này khi đổi cách nén để không dùng lại bản cache cũ
    file = await cached(`${id}-${width}-v2.${webp ? 'webp' : 'jpg'}`, async () => {
      const source = await original(id);
      return source ? encode(source, width, webp) : null;
    });
  } catch (error) {
    console.warn(`Không thu nhỏ được ảnh ${id}: ${error.message}`);
    return next(); // lỗi thì vẫn cho khách xem ảnh gốc
  }
  if (!file) return res.status(404).end();
  res.vary('Accept');
  send(res, file, webp ? 'image/webp' : 'image/jpeg');
}

// Kích thước ảnh (đã tính chiều xoay) để trang giữ sẵn chỗ trước khi ảnh về
const sizes = new Map();
async function imageSize(id) {
  if (!sizes.has(id)) {
    const source = await original(id);
    if (!source) return null;
    const meta = await sharp(source).metadata();
    sizes.set(id, meta.orientation >= 5 ? [meta.height, meta.width] : [meta.width, meta.height]);
  }
  return sizes.get(id);
}

export async function imageSizes(value) {
  const ids = [...new Set(Array.from(JSON.stringify(value).matchAll(/\/api\/images\/([a-f0-9]{24})/gi), (m) => m[1]))];
  const entries = await Promise.all(ids.map(async (id) => [id, await imageSize(id).catch(() => null)]));
  return Object.fromEntries(entries.filter(([, size]) => size));
}

// Dữ liệu sản phẩm gửi cho khách: bỏ link Sandbox (bí mật), kèm kích thước ảnh
// related: các sản phẩm khác hiện cùng trang (để ảnh của chúng cũng có kích thước)
export async function publicProduct({ sandboxUrl, ...product }, related = []) {
  return { ...product, imageSizes: await imageSizes([product, related]) };
}

// Video trên đĩa dùng trực tiếp; video cũ trong GridFS thì tải ra file tạm
async function videoFile(id) {
  for (const ext of ['mp4', 'webm']) {
    const file = path.join(uploadDir('videos'), `${id}.${ext}`);
    if (await exists(file)) return { file };
  }
  if (!dbReady()) return null;
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'videos' });
  const _id = new mongoose.Types.ObjectId(id);
  if (!(await bucket.find({ _id }).hasNext())) return null;
  const file = path.join(os.tmpdir(), `${id}-${randomBytes(4).toString('hex')}.video`);
  await pipeline(bucket.openDownloadStream(_id), createWriteStream(file));
  return { file, temporary: true };
}

// Khung hình đầu của video làm ảnh bìa (cần ffmpeg trên máy chủ)
export async function servePoster(req, res) {
  const id = req.params.id.toLowerCase();
  if (!isId(id)) return res.status(404).end();
  let file;
  try {
    file = await cached(`${id}-poster.webp`, async () => {
      const video = await videoFile(id);
      if (!video) return null;
      const frame = path.join(os.tmpdir(), `${id}-${randomBytes(4).toString('hex')}.png`);
      try {
        await run(process.env.FFMPEG_PATH || 'ffmpeg', [
          '-y', '-v', 'error', '-i', video.file, '-frames:v', '1',
          '-vf', "scale='min(720,iw)':-2", frame,
        ], { timeout: 60 * 1000, windowsHide: true });
        return await sharp(await fs.readFile(frame)).webp({ quality: 72 }).toBuffer();
      } finally {
        await fs.rm(frame, { force: true });
        if (video.temporary) await fs.rm(video.file, { force: true });
      }
    });
  } catch (error) {
    console.warn(`Không tạo được ảnh bìa video ${id}: ${error.message}`);
    file = null;
  }
  if (!file) return res.status(404).end();
  send(res, file, 'image/webp');
}
