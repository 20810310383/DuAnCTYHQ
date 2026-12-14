// Nhận diện loại nội dung từ đường dẫn: ảnh, video tải lên hoặc video YouTube. Dùng chung cho web và server.
export function youtubeId(url) {
  const match = String(url ?? '').trim().match(
    /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?:[?&#/]|$)/,
  );
  return match ? match[1] : '';
}

export const mediaType = (src) => {
  if (youtubeId(src)) return 'youtube';
  if (/^\/api\/videos\/[a-f0-9]{24}$/i.test(String(src ?? ''))) return 'video';
  return 'image';
};

// Các bề rộng server thu nhỏ ảnh đã tải lên (xem server/src/variants.js)
export const IMAGE_WIDTHS = [160, 480, 768, 1080];
const UPLOAD_IMAGE = /^\/api\/images\/[a-f0-9]{24}$/i;
export const sized = (src, width) => (UPLOAD_IMAGE.test(src) ? `${src}?w=${width}` : src);
export const srcSet = (src) =>
  UPLOAD_IMAGE.test(src) ? IMAGE_WIDTHS.map((w) => `${sized(src, w)} ${w}w`).join(', ') : undefined;

// Ảnh đầu trang nằm trong khung 5:4. Kiểu "contain" với ảnh dọc chỉ chiếm một phần bề ngang khung.
// Dùng cho cả thẻ <img> lẫn <link rel=preload> nên hai nơi luôn chọn cùng một bản ảnh.
export const heroSizes = (fit, size) => {
  if (fit !== 'contain' || !size) return '(min-width: 960px) 560px, 100vw';
  const part = Math.min(1, (size[0] / size[1]) * 0.8);
  return `(min-width: 960px) ${Math.ceil(560 * part)}px, ${Math.ceil(100 * part)}vw`;
};

// Ảnh đại diện của sản phẩm: ảnh đầu tiên ở đầu trang, không có thì lấy ảnh màu
export const coverImage = (product) =>
  product.slides?.find((s) => mediaType(s.src) === 'image')?.src
  || product.colors?.find((c) => c.image)?.image
  || '';
