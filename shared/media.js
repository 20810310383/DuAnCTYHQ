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

// Ảnh đại diện của sản phẩm: ảnh đầu tiên ở đầu trang, không có thì lấy ảnh màu
export const coverImage = (product) =>
  product.slides?.find((s) => mediaType(s.src) === 'image')?.src
  || product.colors?.find((c) => c.image)?.image
  || '';
