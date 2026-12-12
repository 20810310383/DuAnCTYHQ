// Gửi đơn hàng sang phần mềm bán hàng Sandbox, dùng đúng tên trường của form LadiPage cũ.
import { addonLabel, otherProduct } from './order-label.js';
import { findProduct } from './products.js';

export const sandboxEnabled = () => Boolean(process.env.SANDBOX_API_URL);

// Gói mua, ghi giống lựa chọn trên LadiPage: "✔ 2 ĐÔI : 318K + FREE SHIP (159K/1 ĐÔI)"
function packageLabel({ quantity, subtotal, shipping, unit }) {
  const name = (unit || 'đôi').toUpperCase();
  const k = (v) => `${Math.round(v / 1000)}K`;
  const label = `✔ ${quantity} ${name} : ${k(subtotal)} + ${shipping ? `${k(shipping)} SHIP` : 'FREE SHIP'}`;
  return quantity > 1 ? `${label} (${k(subtotal / quantity)}/1 ${name})` : label;
}

export const toSandbox = (order) => ({
  name: order.name,
  phone: order.phone,
  address: order.address,
  // Ghép theo đúng thứ tự trong tên trường: Tỉnh|Huyện|Xã
  'state|district|ward': [order.state, order.district, order.ward].map((v) => v ?? '').join('|'),
  form_item573: (order.color ?? '').toUpperCase(), // màu
  form_item555: packageLabel(order), // gói số lượng
  form_item574: order.size ? `SIZE ${order.size}` : '',
  message: [otherProduct(order) && `SP: ${otherProduct(order)}`, order.note].filter(Boolean).join(' | '),
  form_item100: addonLabel(order), // mua kèm
});

// Thứ tự: link nhập ở trang quản trị > .env SANDBOX_URL_<ĐƯỜNG_DẪN_VIẾT_HOA> > SANDBOX_API_URL chung
export async function sandboxUrlFor(order) {
  const product = await findProduct(order.productSlug).catch(() => null);
  const fromEnv = [product?.slug, ...(product?.aliases ?? [])]
    .map((s) => s && process.env[`SANDBOX_URL_${s.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`])
    .find(Boolean);
  return product?.sandboxUrl || fromEnv || process.env.SANDBOX_API_URL || '';
}

export async function sendToSandbox(order, url) {
  const target = url || (await sandboxUrlFor(order));
  if (!target) throw new Error('Chưa có link Sandbox cho sản phẩm này');
  const res = await fetch(target, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toSandbox(order)),
    signal: AbortSignal.timeout(20000),
  });
  const text = (await res.text()).slice(0, 300);
  if (!res.ok) throw new Error(`Sandbox trả lỗi HTTP ${res.status}: ${text}`);
  return { status: res.status, text };
}

// Không bao giờ ném lỗi: đơn đã nằm trong MongoDB, đơn lỗi thì gửi lại bằng "npm run sync:sandbox".
export async function syncSandbox(order) {
  try {
    const url = await sandboxUrlFor(order);
    if (!url) return false;
    await sendToSandbox(order, url);
    await order.updateOne({ sandboxStatus: 'sent' });
    return true;
  } catch (err) {
    console.error(`Chưa gửi được đơn ${order._id} sang Sandbox:`, err.message);
    await order.updateOne({ sandboxStatus: 'failed' }).catch(() => {});
    return false;
  }
}
