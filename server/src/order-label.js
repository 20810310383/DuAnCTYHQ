// Chữ mô tả đơn hàng, dùng chung khi gửi Google Sheet và Sandbox.
import { defaultProduct } from '../../shared/product.js';

export const addonLabel = (order) => Array.from(order.addons ?? [], (a) => a.label).join(', ');

// Form Sandbox cũ chỉ dành cho sản phẩm đầu tiên, nên SKU khác phải ghi rõ tên
export function otherProduct(order) {
  if (!order.productSlug || order.productSlug === defaultProduct.slug) return '';
  return order.sku ? `${order.productName} (${order.sku})` : order.productName ?? order.productSlug;
}
