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

export const toRow = (order) => ({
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
});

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
