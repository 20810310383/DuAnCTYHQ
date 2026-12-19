import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUrls } from '../src/adsreport.js';

test('parseUrls: nhiều dòng/dấu phẩy, bỏ link sai và trùng', () => {
  const text = 'https://a.com/api/orders/ingest/k1\n ftp://x , https://b.com/i/k2 https://a.com/api/orders/ingest/k1';
  assert.deepEqual(parseUrls(text), ['https://a.com/api/orders/ingest/k1', 'https://b.com/i/k2']);
  assert.deepEqual(parseUrls(''), []);
  assert.deepEqual(parseUrls(undefined), []);
});
