import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrder } from '../src/order.js';
import { defaultProduct } from '../../shared/product.js';

const ok = { name: 'Nguyễn Văn A', phone: '+84 912 345 678', address: 'Số 1, đường ABC, Hà Nội', color: 'den', size: 41, quantity: 1 };

test('tính tiền ở server, bỏ qua giá client gửi lên', () => {
  const { order } = buildOrder({ ...ok, total: 1 }, defaultProduct);
  assert.equal(order.total, 199000);
  assert.equal(order.phone, '0912345678');
});

test('mua từ 2 đôi được freeship', () => {
  assert.equal(buildOrder({ ...ok, quantity: 2 }, defaultProduct).order.total, 318000);
});

test('từ chối dữ liệu sai', () => {
  const { errors } = buildOrder({ ...ok, phone: '123', size: 50, quantity: 9, name: { $ne: null } }, defaultProduct);
  assert.deepEqual(Object.keys(errors).sort(), ['name', 'phone', 'quantity', 'size']);
});
