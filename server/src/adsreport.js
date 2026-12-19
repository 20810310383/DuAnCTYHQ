// Gửi đơn hàng (kèm ID chiến dịch / nhóm / quảng cáo) sang AdsReport để tính lead, chạy song song với Sandbox.
// Link API (lấy ở tab "Đơn hàng" của AdsReport) cài ở trang quản trị > Tài khoản; nhiều link thì mỗi dòng một link.
// Chưa cài ở admin thì dùng biến ADSREPORT_API_URL trong .env (nếu có).
import { Setting } from './models.js';
import { toRow } from './sheet.js';

const KEY = 'adsreportUrls';

export const parseUrls = (text) =>
  [...new Set(String(text ?? '').split(/[\s,]+/).filter((s) => /^https?:\/\/\S+$/.test(s)))].slice(0, 5);

export async function getAdsReportText() {
  const saved = await Setting.findOne({ key: KEY }).lean();
  return saved ? saved.value : process.env.ADSREPORT_API_URL ?? '';
}

export async function setAdsReportText(text) {
  const urls = parseUrls(text);
  const bad = String(text ?? '').split(/[\s,]+/).filter(Boolean).filter((s) => !urls.includes(s));
  if (bad.length) throw Object.assign(new Error('Link phải bắt đầu bằng http:// hoặc https:// (tối đa 5 link)'), { status: 400 });
  await Setting.updateOne({ key: KEY }, { value: urls.join('\n') }, { upsert: true });
  return urls;
}

export async function sendToAdsReport(order, url) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toRow(order)),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`AdsReport trả lỗi HTTP ${res.status}`);
}

// Không bao giờ ném lỗi: đơn đã nằm trong MongoDB, AdsReport lỗi không ảnh hưởng khách đặt hàng.
export async function syncAdsReport(order) {
  try {
    for (const url of parseUrls(await getAdsReportText())) {
      await sendToAdsReport(order, url).catch((err) => console.error(`Chưa gửi được đơn ${order._id} sang AdsReport:`, err.message));
    }
  } catch (err) {
    console.error('Không đọc được cài đặt AdsReport:', err.message);
  }
}
