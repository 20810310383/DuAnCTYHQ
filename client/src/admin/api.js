let onExpired = () => {};
export const setOnExpired = (fn) => { onExpired = fn; };

// Đánh dấu đang có chỉnh sửa chưa lưu để hỏi lại trước khi rời trang
export const unsaved = { value: false };
export const canLeave = () => !unsaved.value || window.confirm('Bạn có thay đổi chưa lưu. Vẫn rời trang?');

export async function api(path, { method = 'GET', body, file } = {}) {
  const headers = { 'X-Admin': '1' };
  if (file) headers['Content-Type'] = file.type;
  else if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`/api/admin${path}`, { method, headers, body: file ?? (body && JSON.stringify(body)) });
  } catch {
    throw new Error('Không kết nối được máy chủ');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== '/login' && path !== '/me') onExpired();
    throw Object.assign(new Error(data.message || `Lỗi máy chủ (${res.status})`), { status: res.status });
  }
  return data;
}

// Gửi file ảnh gốc, server nén và lưu. Định dạng khác (GIF, AVIF...) đổi sang WebP trước khi gửi.
export async function uploadImage(file) {
  let body = file;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error('Không đọc được ảnh này, hãy dùng JPG, PNG hoặc WebP');
    });
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    body = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.95));
  }
  if (body.size > 25 * 1024 * 1024) throw new Error('Ảnh tối đa 25MB');
  return (await api('/images', { method: 'POST', file: body })).url;
}

export async function uploadVideo(file) {
  if (!['video/mp4', 'video/webm'].includes(file.type)) throw new Error('Video phải là file MP4 hoặc WebM');
  if (file.size > 40 * 1024 * 1024) throw new Error('Video tối đa 40MB. Video dài hơn hãy đưa lên YouTube rồi dán link.');
  return (await api('/videos', { method: 'POST', file })).url;
}

export const STATUS = { new: 'Mới', confirmed: 'Đã xác nhận', shipping: 'Đang giao', done: 'Hoàn thành', cancelled: 'Đã hủy' };
export const dateTime = (d) => new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
