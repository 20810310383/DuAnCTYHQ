// Mã thẻ Google (GTM-..., G-..., AW-...) gắn vào trang bán hàng.
// Mỗi sản phẩm có mã riêng (contact.gtmId); mã chung dưới đây chỉ dùng cho sản phẩm chưa điền mã riêng.
// Mã chung cài ở trang quản trị > Tài khoản; lần chạy đầu tiên GOOGLE_TAG_ID trong .env (nếu có) được chép sang database, từ đó sửa trong trang quản trị.
import { Setting } from './models.js';

const KEY = 'googleTagId';
const TAG = /^(GTM|G|AW)-[A-Z0-9]{4,20}$/i;

const split = (value) => String(value ?? '').split(/[\s,]+/).filter(Boolean);

// Nhiều mã ngăn cách bằng dấu phẩy hoặc khoảng trắng; bỏ mã sai dạng và mã trùng
export const parseTags = (value) => [...new Set(split(value).filter((t) => TAG.test(t)).map((t) => t.toUpperCase()))].slice(0, 5);

export async function getGoogleTag() {
  const fromEnv = parseTags(process.env.GOOGLE_TAG_ID).join(',');
  try {
    const saved = await Setting.findOne({ key: KEY }).lean();
    if (saved) return saved.value;
    // Chưa có trong database: chép mã đang dùng ở .env sang để quảng cáo không bị mất đo lường.
    // $setOnInsert: không bao giờ ghi đè giá trị đã lưu trong trang quản trị.
    if (fromEnv) await Setting.updateOne({ key: KEY }, { $setOnInsert: { value: fromEnv } }, { upsert: true });
  } catch (err) {
    console.error('Không đọc/lưu được mã thẻ Google:', err.message);
  }
  return fromEnv;
}

// Lưu chuỗi rỗng = không gắn mã chung, kể cả khi .env vẫn còn GOOGLE_TAG_ID
export async function setGoogleTag(value) {
  if (split(value).some((t) => !TAG.test(t))) {
    throw Object.assign(new Error('Mã không đúng dạng, ví dụ GTM-ABC1234 (tối đa 5 mã, ngăn cách bằng dấu phẩy)'), { status: 400 });
  }
  const tags = parseTags(value).join(',');
  await Setting.updateOne({ key: KEY }, { value: tags }, { upsert: true });
  return tags;
}
