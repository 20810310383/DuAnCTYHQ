export const TRACKING_KEYS = [
  'campaign_id', 'adset_id', 'ad_id',
  'utm_id', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid',
  'landing_url',
];

const clean =(v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

// Kiểm tra dữ liệu khách gửi và TỰ TÍNH TIỀN theo bảng giá của server (không tin giá từ trình duyệt).
export function buildOrder(body, product) {
  const errors = {};
  const name = clean(body?.name);
  const phone = clean(body?.phone).replace(/[ .-]/g, '').replace(/^\+84/, '0');
  const address = clean(body?.address);
  const note = clean(body?.note);
  const [state, district, ward] = [body?.state, body?.district, body?.ward].map((v) => clean(v).slice(0, 80));
  const color = product.colors.find((c) => c.id === body?.color);
  const size = product.sizes.find((s) => String(s) === String(body?.size));
  const tier = product.tiers.find((t) => t.qty === body?.quantity);

  // Sản phẩm mua kèm: chỉ nhận món đang bật, giá lấy từ server
  const wanted = Array.isArray(body?.addons) ? [...new Set(body.addons)] : [];
  const addons = (product.addons ?? [])
    .filter((a) => a.enabled && wanted.includes(a.id))
    .map(({ id, label, price }) => ({ id, label, price }));
  const addonTotal = addons.reduce((sum, a) => sum + a.price, 0);

  if (name.length < 2 || name.length > 80) errors.name = 'Vui lòng nhập họ và tên';
  if (!/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
  if (address.length < 5 || address.length > 300) errors.address = 'Vui lòng nhập địa chỉ đầy đủ';
  if (note.length > 500) errors.note = 'Ghi chú tối đa 500 ký tự';
  if (product.colors.length && !color) errors.color = 'Vui lòng chọn màu';
  if (product.sizes.length && size === undefined) errors.size = 'Vui lòng chọn size';
  if (!tier) errors.quantity = 'Vui lòng chọn số lượng';
  if (addons.length !== wanted.length) errors.addons = 'Sản phẩm mua kèm đã thay đổi, vui lòng tải lại trang';
  if (Object.keys(errors).length) return { errors };

  // Mã quảng cáo: chỉ nhận đúng các khóa cho phép, mỗi giá trị là chuỗi ngắn
  const tracking = {};
  for (const key of TRACKING_KEYS) {
    const value = clean(body?.tracking?.[key]).slice(0, key === 'landing_url' ? 1000 : 200);
    if (value) tracking[key] = value;
  }

  return {
    order: {
      productSlug: product.slug,
      productName: product.name,
      sku: product.sku ?? '',
      unit: product.unit || 'sản phẩm',
      name,
      phone,
      address,
      state,
      district,
      ward,
      note,
      color: color?.name ?? '',
      size: size === undefined ? '' : String(size),
      quantity: tier.qty,
      subtotal: tier.total,
      shipping: tier.shipping,
      addons,
      addonTotal,
      total: tier.total + tier.shipping + addonTotal,
      tracking,
    },
  };
}
