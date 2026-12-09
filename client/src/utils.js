export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
export const number = (n) => Number(n || 0).toLocaleString('vi-VN');
export const telHref = (phone) => `tel:${String(phone ?? '').replace(/[^\d+]/g, '')}`;

// Cuộn tới form đặt hàng: đầu form nằm ngay dưới thanh menu để thấy cả form lẫn nút đặt hàng.
// Ảnh tải muộn ở phía trên làm lệch vị trí giữa lúc cuộn, nên cuộn xong kiểm tra và chỉnh lại.
export function scrollToOrder() {
  const section = document.getElementById('dat-hang');
  if (!section) return;
  const target = () => {
    const off = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    return Math.max(0, section.getBoundingClientRect().top + window.scrollY - off);
  };
  const fix = (behavior) => {
    if (Math.abs(target() - window.scrollY) > 3) window.scrollTo({ top: target(), behavior });
  };
  fix('smooth');
  [500, 900, 1400].forEach((t) => setTimeout(() => fix('instant'), t));
}
