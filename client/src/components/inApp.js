// Trình duyệt bên trong Zalo mở toàn màn hình mọi video đang phát, nên ở đó không tự phát:
// video đứng yên, khách bấm nút phát mới chạy.
export const noAutoplay = /Zalo/i.test(navigator.userAgent);

// Thuộc tính xin phát ngay trong trang cho các trình duyệt nhúng (iOS, Android X5).
export const inlineAttrs = { playsInline: true, 'webkit-playsinline': 'true', 'x5-playsinline': 'true' };

// Không tự phát thì tải sẵn khung hình đầu để làm ảnh chờ
export const poster = (src) => (noAutoplay ? `${src}#t=0.1` : src);
// Ảnh bìa (khung hình đầu) do máy chủ tạo, chỉ cho video đã tải lên
export const posterImage = (src) => (/^\/api\/videos\/[a-f0-9]{24}$/.test(src) ? `${src}/poster` : undefined);
