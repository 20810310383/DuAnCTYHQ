export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
export const number = (n) => Number(n || 0).toLocaleString('vi-VN');
export const telHref = (phone) => `tel:${String(phone ?? '').replace(/[^\d+]/g, '')}`;

export function scrollToOrder() {
  document.getElementById('dat-hang')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
