// Gửi đơn hàng sang Google Sheet qua Apps Script Web App (xem google-sheet/HUONG-DAN.md).
import { defaultProduct } from '../../shared/product.js';
import { addonLabel, otherProduct } from './order-label.js';

// Dành cho bản Code.gs cũ: mua kèm và tên SKU ghi chung vào cột Ghi chú.
// Bản Code.gs mới dùng customerNote, form_item100 và product (mỗi thứ một cột).
const sheetNote = (order) => [
  otherProduct(order) && `SP: ${otherProduct(order)}`,
  addonLabel(order) && `Mua kèm: ${addonLabel(order)}`,
  order.note,
].filter(Boolean).join(' | ');

export const sheetEnabled = () =>
  Boolean(process.env.GOOGLE_SHEET_WEBHOOK_URL && process.env.GOOGLE_SHEET_SECRET);

const isId = (value) => /^\d{6,}$/.test(String(value ?? ''));

// Hỗ trợ cả hai cách đặt tham số quảng cáo:
//  - mới:  campaign_id / adset_id / ad_id
//  - cũ:   utm_id = ID chiến dịch, utm_term = ID nhóm, utm_content = ID quảng cáo (hoặc tên quảng cáo)
const adIds = (t = {}) => ({
  campaignId: t.campaign_id || t.utm_id || '',
  adsetId: t.adset_id || t.utm_term || '',
  adId: t.ad_id || (isId(t.utm_content) ? t.utm_content : ''),
});

export const toRow = (order) => ({
  ...newColumns(order),
  id: String(order._id),
  code: String(order._id).slice(-6).toUpperCase(),
  createdAt: new Date(order.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
  name: order.name,
  phone: order.phone,
  address: [order.address, order.ward, order.district, order.state].filter(Boolean).join(', '),
  color: order.color,
  size: order.size,
  quantity: order.quantity,
  subtotal: order.subtotal,
  shipping: order.shipping,
  total: order.total,
  note: sheetNote(order),
  customerNote: order.note ?? '',
  form_item100: addonLabel(order),
  product: order.productName || defaultProduct.name,
  campaign_id: adIds(order.tracking).campaignId,
  adset_id: adIds(order.tracking).adsetId,
  ad_id: adIds(order.tracking).adId,
  utm_source: order.tracking?.utm_source ?? '',
  utm_campaign: order.tracking?.utm_campaign ?? '',
  utm_content: order.tracking?.utm_content ?? '',
});

// Các cột chi tiết cho tab "Đơn hàng" mới (địa chỉ tách riêng, đơn giá, link vào, IP...)
function newColumns(order) {
  const t = order.tracking ?? {};
  const quantity = Number(order.quantity) || 0;
  return {
    street: order.address ?? '',
    ward: order.ward ?? '',
    district: order.district ?? '',
    province: order.state ?? '',
    sku: order.sku ?? '',
    unitPrice: quantity ? Math.round((order.subtotal ?? 0) / quantity) : 0,
    addonTotal: order.addonTotal ?? 0,
    utm_medium: t.utm_medium ?? '',
    campaignName: t.utm_campaign ?? '',
    landingUrl: t.landing_url ?? '',
    fbclid: t.fbclid ?? '',
    ip: order.ip ?? '',
    status: order.status ?? '',
  };
}

export async function sendToSheet(order) {
  const res = await fetch(process.env.GOOGLE_SHEET_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: process.env.GOOGLE_SHEET_SECRET, order: toRow(order) }),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // Google trả trang HTML khi URL sai hoặc chưa cho phép "Bất kỳ ai" truy cập
    throw new Error(`Google không trả về JSON (HTTP ${res.status}). Kiểm tra URL /exec và quyền "Bất kỳ ai".`);
  }
  if (!data.ok) throw new Error(data.error || 'Google Sheet từ chối dữ liệu');
  return data;
}

// Không bao giờ ném lỗi: đơn đã nằm trong MongoDB, Google lỗi thì gửi bù sau bằng "npm run sync:sheet".
export async function syncOrder(order) {
  if (!sheetEnabled()) return false;
  try {
    await sendToSheet(order);
    await order.updateOne({ sheetSyncedAt: new Date() });
    return true;
  } catch (err) {
    console.error(`Chưa gửi được đơn ${order._id} lên Google Sheet:`, err.message);
    return false;
  }
}
