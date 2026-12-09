// Gửi 1 đơn giả lên Google Sheet để kiểm tra cấu hình. Không ghi vào MongoDB.
import './env.js';
import { sheetEnabled, sendToSheet } from '../src/sheet.js';

if (!sheetEnabled()) {
  console.error('Chưa điền GOOGLE_SHEET_WEBHOOK_URL hoặc GOOGLE_SHEET_SECRET trong file .env');
  process.exit(1);
}

try {
  const result = await sendToSheet({
    _id: `test-${Date.now()}`,
    createdAt: new Date(),
    name: 'TEST - xóa dòng này',
    phone: '0900000000',
    address: 'Đơn kiểm thử, vui lòng bỏ qua',
    color: 'Đen',
    size: 41,
    quantity: 2,
    subtotal: 318000,
    shipping: 0,
    total: 318000,
    addons: [{ label: '1 DÂY THẮT LƯNG DA: 75K' }],
    note: '',
  });
  console.log('Thành công! Mở Google Sheet, tab "DonHang" sẽ thấy dòng TEST.');
  console.log(result.sheetUrl
    ? `Đơn được ghi vào: ${result.sheetUrl}`
    : 'Muốn in link file Sheet: dán lại Code.gs rồi triển khai phiên bản mới (xem HUONG-DAN.md).');
} catch (err) {
  console.error('Thất bại:', err.message);
  process.exit(1);
}
