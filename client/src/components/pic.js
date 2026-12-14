import { sized, srcSet } from '../../../shared/media.js';

// Kích thước gốc của ảnh đã tải lên, server gửi kèm sản phẩm ({ id: [rộng, cao] })
const known = {};
export const registerSizes = (map) => { Object.assign(known, map); };
export const sizeOf = (src) => known[String(src).slice(-24)];

// Thuộc tính cho <img>: điện thoại tự chọn bản đủ nét theo `sizes`; có width/height nên trang không giật.
// Ảnh tĩnh (/images/...) giữ nguyên đường dẫn.
export function pic(src, sizes = '(min-width: 960px) 560px, 100vw') {
  const set = srcSet(src);
  if (!set) return { src, decoding: 'async' };
  const size = sizeOf(src);
  // sizes và srcSet đứng trước src để trình duyệt không tải thừa bản mặc định
  return { sizes, srcSet: set, src: sized(src, 768), width: size?.[0], height: size?.[1], decoding: 'async' };
}
