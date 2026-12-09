import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import sharp from 'sharp';
import { compressImage, saveImage, serveImage, serveVideo } from '../src/media.js';
import { sanitizeProduct } from '../src/product-input.js';
import { defaultProduct } from '../../shared/product.js';

const picture = (width, height) => sharp({ create: { width, height, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 0.5 } } });

test('ảnh lớn được thu về tối đa 2000px, giữ tỉ lệ và nền trong suốt', async () => {
  const { data, ext } = await compressImage(await picture(4000, 1000).png().toBuffer());
  const meta = await sharp(data).metadata();
  assert.equal(ext, 'webp');
  assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [2000, 500, true]);
});

test('ảnh nhỏ không bị phóng to', async () => {
  const { data } = await compressImage(await picture(300, 200).png().toBuffer());
  assert.equal((await sharp(data).metadata()).width, 300);
});

test('ảnh lưu vào thư mục uploads và xem lại được', async (t) => {
  process.env.UPLOAD_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'uploads-'));
  const app = express();
  app.get('/api/images/:id', serveImage);
  app.get('/api/videos/:id', serveVideo);
  const server = app.listen(0);
  t.after(async () => {
    server.close();
    await fs.rm(process.env.UPLOAD_DIR, { recursive: true, force: true });
    delete process.env.UPLOAD_DIR;
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const id = await saveImage(await picture(100, 100).png().toBuffer());
  assert.match(id, /^[a-f0-9]{24}$/);
  const res = await fetch(`${base}/images/${id}`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^image\//);
  assert.match(res.headers.get('cache-control'), /immutable/);
  assert.equal((await fetch(`${base}/images/${'0'.repeat(24)}`)).status, 404);

  // Video trên đĩa phải trả được từng đoạn cho iPhone
  const video = 'b'.repeat(24);
  await fs.mkdir(path.join(process.env.UPLOAD_DIR, 'videos'));
  await fs.writeFile(path.join(process.env.UPLOAD_DIR, 'videos', `${video}.mp4`), Buffer.alloc(100));
  const part = await fetch(`${base}/videos/${video}`, { headers: { Range: 'bytes=0-9' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 0-9/100');
});

test('ô cam kết chỉ có ảnh vẫn được giữ, ảnh link ngoài bị loại', () => {
  const url = `/api/images/${'a'.repeat(24)}`;
  const { product } = sanitizeProduct({ ...defaultProduct, trust: [{ image: url }, { image: 'https://xau.example/a.png' }] });
  assert.deepEqual(product.trust, [{ icon: '', image: url, title: '', text: '' }]);
});
