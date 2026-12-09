import test from 'node:test';
import assert from 'node:assert/strict';
import { toSandbox } from '../src/sandbox.js';
import { buildOrder } from '../src/order.js';
import { defaultProduct } from '../../shared/product.js';

const input = { name: 'Nguyễn Văn A', phone: '0912345678', address: 'Số 1, đường ABC', state: 'Hà Nội', district: 'Quận Bắc Từ Liêm', ward: 'Phường Liên Mạc', color: 'nau', size: 41 };
const send = (quantity) => toSandbox(buildOrder({ ...input, quantity }, defaultProduct).order);

test('dữ liệu gửi Sandbox đúng tên trường và cách ghi của LadiPage', () => {
  assert.deepEqual(Object.keys(send(1)), ['name', 'phone', 'address', 'state|district|ward', 'form_item573', 'form_item555', 'form_item574', 'message', 'form_item100']);
  assert.equal(send(1)['state|district|ward'], 'Hà Nội|Quận Bắc Từ Liêm|Phường Liên Mạc');
  assert.equal(send(1).form_item573, 'NÂU');
  assert.equal(send(1).form_item574, 'SIZE 41');
  assert.equal(send(1).form_item555, '✔ 1 ĐÔI : 169K + 30K SHIP');
  assert.equal(send(2).form_item555, '✔ 2 ĐÔI : 318K + FREE SHIP (159K/1 ĐÔI)');
});
