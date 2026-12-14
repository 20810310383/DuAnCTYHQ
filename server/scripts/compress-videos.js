// Nén lại toàn bộ video đã tải lên (H.264, cạnh ngắn tối đa 720px). Bản gốc được giữ trong uploads/videos-goc/.
// Chạy trên máy chủ: npm run compress:videos   (chạy lại nhiều lần được, video đã nén thì bỏ qua)
import './env.js';
import fs from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import mongoose from 'mongoose';
import { compressVideo, uploadDir } from '../src/media.js';

const videos = uploadDir('videos');
const backup = uploadDir('videos-goc');
const mb = (bytes) => `${(bytes / 1048576).toFixed(2)} MB`;
const size = async (file) => (await fs.stat(file).catch(() => null))?.size;
await fs.mkdir(videos, { recursive: true });
await fs.mkdir(backup, { recursive: true });
// Video đã có bản gốc cất đi (bỏ qua file chép dở .part và file tạm .gridfs của lần chạy bị ngắt)
const done = new Map((await fs.readdir(backup))
  .filter((name) => /\.(mp4|webm)$/.test(name))
  .map((name) => [name.slice(0, 24), path.join(backup, name)]));

async function compress(id, input, keepOriginal) {
  const temp = path.join(videos, `${id}.tmp.mp4`);
  try {
    await compressVideo(input, temp);
    const before = await size(input);
    const after = await size(temp);
    if (after >= before * 0.9) return console.log(`${id}: ${mb(before)} đã đủ nhẹ, giữ nguyên`);
    await keepOriginal();
    const output = path.join(videos, `${id}.mp4`);
    await fs.rename(temp, output);
    if (input !== output && path.dirname(input) === videos) await fs.rm(input);
    console.log(`${id}: ${mb(before)} -> ${mb(after)}`);
  } catch (error) {
    console.error(`${id}: không nén được (${error.message}), giữ bản cũ`);
    process.exitCode = 1;
  } finally {
    await fs.rm(temp, { force: true });
  }
}

const onDisk = new Set();
for (const name of await fs.readdir(videos)) {
  const [, id, ext] = /^([a-f0-9]{24})\.(mp4|webm)$/.exec(name) ?? [];
  if (!id) continue;
  onDisk.add(id);
  const file = path.join(videos, name);
  // Cùng dung lượng với bản gốc nghĩa là lần trước bị ngắt trước khi kịp thay, làm lại
  if (done.has(id) && await size(file) !== await size(done.get(id))) continue;
  // Chép bản gốc ra trước, rồi mới thay: ngắt giữa chừng thì trang vẫn còn video
  await compress(id, file, async () => {
    const part = path.join(backup, `${name}.part`);
    await fs.copyFile(file, part);
    await fs.rename(part, path.join(backup, name));
  });
}

// Video cũ lưu trong MongoDB: bản gốc vẫn nằm yên trong database, bản nén ghi ra đĩa (server ưu tiên file trên đĩa)
if (process.env.MONGODB_URI) {
  await mongoose.connect(process.env.MONGODB_URI);
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'videos' });
  for (const { _id } of await bucket.find().toArray()) {
    const id = String(_id);
    if (onDisk.has(id) || done.has(id)) continue;
    const original = path.join(backup, `${id}.gridfs`);
    await pipeline(bucket.openDownloadStream(_id), createWriteStream(original));
    await compress(id, original, async () => {});
    await fs.rm(original, { force: true });
  }
  await mongoose.disconnect();
}
console.log('Xong.');
