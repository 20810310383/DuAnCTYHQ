// Gửi lại các đơn đã thử gửi sang Sandbox nhưng bị lỗi. Đơn cũ trước khi cấu hình không bị gửi.
import './env.js';
import mongoose from 'mongoose';
import { Order } from '../src/models.js';
import { sandboxEnabled, syncSandbox } from '../src/sandbox.js';

if (!sandboxEnabled() || !process.env.MONGODB_URI) {
  console.error('Thiếu MONGODB_URI hoặc SANDBOX_API_URL trong file .env');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const orders = await Order.find({ sandboxStatus: 'failed' }).sort({ createdAt: 1 });
let sent = 0;
for (const order of orders) if (await syncSandbox(order)) sent += 1;
console.log(`Đã gửi lại ${sent}/${orders.length} đơn lỗi.`);
await mongoose.disconnect();
