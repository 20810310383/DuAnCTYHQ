import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultProduct } from '../../shared/product.js';
import { buildOrder } from '../src/order.js';
import { toRow } from '../src/sheet.js';
import { toSandbox } from '../src/sandbox.js';
import { hashPassword, verifyPassword, readCookie } from '../src/auth.js';
import { sanitizeProduct } from '../src/product-input.js';
import { computeStats } from '../src/stats.js';
import { imageType, parseRange, videoType } from '../src/media.js';

const body = { name: 'Nguyễn A', phone: '0912345678', address: '12 Phố Huế', color: 'den', size: 41, quantity: 2 };

test('mua kèm được cộng tiền và gửi sang Sheet, Sandbox', () => {
  const { order } = buildOrder({ ...body, note: 'gọi trước', addons: ['that-lung-da', 'that-lung-da'] }, defaultProduct);
  assert.equal(order.total, 318000 + 75000);
  assert.equal(toSandbox(order).form_item100, '1 DÂY THẮT LƯNG DA: 75K');
  assert.equal(toRow({ ...order, _id: 'a'.repeat(24), createdAt: new Date() }).note, 'Mua kèm: 1 DÂY THẮT LƯNG DA: 75K | gọi trước');
  assert.ok(buildOrder({ ...body, addons: ['khong-co'] }, defaultProduct).errors.addons);
});

test('mật khẩu băm và cookie', async () => {
  const hash = await hashPassword('mat-khau-thu');
  assert.ok(await verifyPassword('mat-khau-thu', hash));
  assert.equal(await verifyPassword('sai', hash), false);
  assert.equal(readCookie('a=1; admin_session=xyz'), 'xyz');
  assert.equal(readCookie(undefined), '');
});

test('sản phẩm mặc định qua bộ lọc không đổi nội dung', () => {
  const { product, errors } = sanitizeProduct(defaultProduct);
  assert.equal(errors, undefined);
  assert.deepEqual(product.colors, defaultProduct.colors);
  assert.deepEqual(product.addons, defaultProduct.addons);
  assert.deepEqual(product.slides, defaultProduct.slides);
  assert.deepEqual(product.specs, defaultProduct.specs);
});

test('bộ lọc sản phẩm chặn dữ liệu xấu', () => {
  const bad = sanitizeProduct({ ...defaultProduct, tiers: [], slides: [], name: '' });
  assert.ok(bad.errors.length >= 3);
  const { product } = sanitizeProduct({ ...defaultProduct, detailImage: 'https://evil.example/a.png', extra: 1 });
  assert.equal(product.detailImage, '');
  assert.equal(product.extra, undefined);
});

test('thống kê theo ngày Việt Nam, bỏ đơn hủy khỏi doanh thu', () => {
  const now = new Date('2026-12-08T05:00:00Z');
  const order = (createdAt, extra) => ({ createdAt, total: 100, quantity: 1, phone: '1', status: 'new', ...extra });
  const stats = computeStats([
    order('2026-12-07T18:00:00Z'), // đã sang ngày 08 ở Việt Nam
    order('2026-12-05T03:00:00Z', { status: 'cancelled' }),
    order('2026-11-30T03:00:00Z', { total: 50 }),
  ], 7, now);
  assert.equal(stats.byDay.length, 7);
  assert.equal(stats.byDay.at(-1).date, '2026-12-08');
  assert.equal(stats.byDay.at(-1).orders, 1);
  assert.equal(stats.totals.orders, 2);
  assert.equal(stats.totals.revenue, 100);
  assert.equal(stats.previous.revenue, 50);
});

test('nhận diện ảnh theo nội dung', () => {
  assert.equal(imageType(Buffer.from('RIFF0000WEBPVP8 ')), 'image/webp');
  assert.equal(imageType(Buffer.from('<svg onload=alert(1)>')), null);
});

test('nhận diện video và đọc header Range', () => {
  assert.equal(videoType(Buffer.from('0000ftypisom0000')), 'video/mp4');
  assert.equal(videoType(Buffer.from('0000ftypheic0000')), null);
  assert.equal(videoType(Buffer.from('<html>khong phai video')), null);
  assert.deepEqual(parseRange('bytes=0-', 100), { start: 0, end: 99 });
  assert.deepEqual(parseRange('bytes=10-500', 100), { start: 10, end: 99 });
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.equal(parseRange('bytes=100-', 100), null);
});

test('video YouTube và video tải lên được giữ, link ngoài bị bỏ', () => {
  const video = `/api/videos/${'a'.repeat(24)}`;
  const { product } = sanitizeProduct({
    ...defaultProduct,
    slides: [{ src: 'https://youtu.be/dQw4w9WgXcQ?si=x' }, { src: video }, { src: 'https://evil.example/a.mp4' }],
  });
  assert.deepEqual(product.slides.map((s) => s.src), ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', video]);
});

test('SKU không có màu, size vẫn đặt được và ghi rõ tên sản phẩm', () => {
  const belt = { ...defaultProduct, slug: 'that-lung', name: 'Thắt lưng', sku: 'TL01', unit: 'chiếc', colors: [], sizes: [] };
  const { order, errors } = buildOrder({ ...body, color: undefined, size: undefined, quantity: 1 }, belt);
  assert.equal(errors, undefined);
  const sent = toSandbox(order);
  assert.equal(sent.form_item573, '');
  assert.equal(sent.form_item574, '');
  assert.equal(sent.form_item555, '✔ 1 CHIẾC : 169K + 30K SHIP');
  assert.equal(sent.message, 'SP: Thắt lưng (TL01)');
  const row = toRow({ ...order, _id: 'a'.repeat(24), createdAt: new Date() });
  assert.equal(row.product, 'Thắt lưng');
  assert.equal(row.form_item100, '');
});

test('đánh giá giữ tên, avatar, ngày; bỏ avatar link ngoài', () => {
  const { product } = sanitizeProduct({
    ...defaultProduct,
    reviews: [
      { name: 'Anh Nam', avatar: '/api/images/abc123', date: '2026-12-01', text: 'Dép đẹp' },
      { avatar: 'https://evil.example/a.png', date: 'hôm qua', text: 'Ổn' },
    ],
  });
  assert.deepEqual(product.reviews[0], { text: 'Dép đẹp', name: 'Anh Nam', avatar: '/api/images/abc123', date: '2026-12-01' });
  assert.deepEqual(product.reviews[1], { text: 'Ổn' });
  const [withVideo] = sanitizeProduct({ ...defaultProduct, reviews: [{ text: 'Có video', photo1: '/api/videos/aaaaaaaaaaaaaaaaaaaaaaaa', photo2: 'javascript:alert(1)' }] }).product.reviews;
  assert.deepEqual(withVideo, { text: 'Có video', photo1: '/api/videos/aaaaaaaaaaaaaaaaaaaaaaaa' });
});
