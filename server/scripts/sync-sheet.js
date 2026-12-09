// Gửi bù các đơn trong MongoDB chưa lên được Google Sheet.
import './env.js';
import mongoose from 'mongoose';
import { Order } from '../src/models.js';
import { sheetEnabled, syncOrder } from '../src/sheet.js';

if (!sheetEnabled() || !process.env.MONGODB_URI) {
  console.error('Thiếu MONGODB_URI, GOOGLE_SHEET_WEBHOOK_URL hoặc GOOGLE_SHEET_SECRET trong file .env');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const orders = await Order.find({ sheetSyncedAt: null }).sort({ createdAt: 1 });
let sent = 0;
for (const order of orders) if (await syncOrder(order)) sent += 1;
console.log(`Đã gửi ${sent}/${orders.length} đơn còn thiếu.`);
await mongoose.disconnect();
