// "/" là sản phẩm đầu tiên, "/<tên-sản-phẩm>" là từng sản phẩm, "/admin" là trang quản trị
import { useSyncExternalStore } from 'react';

const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('popstate', fn);
  };
};

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);

export function navigate(path, { replace = false } = {}) {
  // giữ lại tham số quảng cáo (utm...) khi đổi sản phẩm
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path + window.location.search);
  listeners.forEach((fn) => fn());
}

export const productPath = (slug) => `/${slug}`;

// Thẻ <a> sang sản phẩm khác: tải lại cả trang (vẫn giữ tham số quảng cáo), vì mã GTM / Google Ads
// của sản phẩm trước đã chạy thì không gỡ ra được. Vẫn mở được tab mới bằng Ctrl / chuột giữa.
export const linkTo = (path) => ({
  href: path,
  onClick: (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (path !== window.location.pathname) window.location.assign(path + window.location.search);
  },
});
