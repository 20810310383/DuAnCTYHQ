import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTags, getGoogleTag } from '../src/tags.js';
import { Setting } from '../src/models.js';
import { googleTag, renderPage } from '../src/pages.js';

test('parseTags: bỏ mã sai, mã trùng, viết hoa', () => {
  assert.deepEqual(parseTags('gtm-abcd1, GTM-ABCD1 <script> G-XYZ12'), ['GTM-ABCD1', 'G-XYZ12']);
  assert.deepEqual(parseTags(undefined), []);
});

test('googleTag: ghi gtm.start trước khi nạp GTM', () => {
  const html = googleTag('GTM-ABCD1');
  assert.ok(html.indexOf("'gtm.start'") < html.indexOf('gtm.js?id=GTM-ABCD1'));
  assert.equal(googleTag(''), '');
});

test('renderPage: chỉ gắn đúng mã được truyền vào', () => {
  process.env.GOOGLE_TAG_ID = 'GTM-CHUNG1';
  const html = renderPage('<html><head><title>x</title></head><body></body></html>',
    { title: 't', description: 'd', url: 'https://a.test/x', image: '', tagIds: 'GTM-RIENG1' });
  assert.ok(html.includes('GTM-RIENG1'));
  assert.ok(!html.includes('GTM-CHUNG1'));
});

test('getGoogleTag: chép mã ở .env sang database một lần, không ghi đè mã đã lưu', async (t) => {
  let saved = null;
  t.mock.method(Setting, 'findOne', () => ({ lean: async () => saved }));
  t.mock.method(Setting, 'updateOne', async (filter, update) => { saved ??= { value: update.$setOnInsert.value }; });
  process.env.GOOGLE_TAG_ID = 'gtm-aaaa1,GTM-BBBB2';
  assert.equal(await getGoogleTag(), 'GTM-AAAA1,GTM-BBBB2');
  assert.equal(saved.value, 'GTM-AAAA1,GTM-BBBB2');
  saved = { value: '' };
  assert.equal(await getGoogleTag(), '');
});
