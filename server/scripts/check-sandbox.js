// Gửi 1 đơn giả sang Sandbox để kiểm tra. Đơn này SẼ xuất hiện trong Sandbox, nhớ xóa. Không ghi vào MongoDB.
import './env.js';
import { sandboxEnabled, sendToSandbox, toSandbox } from '../src/sandbox.js';

if (!sandboxEnabled()) {
  console.error('Chưa điền SANDBOX_API_URL trong file .env');
  process.exit(1);
}

const order = {
  name: 'TEST - đừng gọi',
  phone: '0900000000',
  address: 'Đơn kiểm thử, vui lòng bỏ qua',
  state: 'Hà Nội',
  district: 'Quận Bắc Từ Liêm',
  ward: 'Phường Liên Mạc',
  color: 'Đen',
  size: 41,
  quantity: 2,
  subtotal: 318000,
  shipping: 0,
  note: 'Đơn kiểm thử',
  addons: [{ label: '1 DÂY THẮT LƯNG DA: 75K' }],
};

try {
  console.log('Dữ liệu gửi:', toSandbox(order));
  const { status, text } = await sendToSandbox(order);
  console.log(`Sandbox trả lời HTTP ${status}: ${text}`);
} catch (err) {
  console.error('Thất bại:', err.message);
  process.exit(1);
}
