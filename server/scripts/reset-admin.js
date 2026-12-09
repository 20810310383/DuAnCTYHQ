// Tạo tài khoản quản trị hoặc đặt lại mật khẩu. Nhập trực tiếp khi chạy: npm run reset:admin
import './env.js';
import readline from 'node:readline';
import mongoose from 'mongoose';
import { Admin, Session } from '../src/models.js';
import { MIN_PASSWORD, hashPassword } from '../src/auth.js';

const { MONGODB_URI } = process.env;
if (!MONGODB_URI) {
  console.error('Thiếu MONGODB_URI trong file .env');
  process.exit(1);
}

const lines = readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();
const ask = async (question) => {
  process.stdout.write(question);
  return (await lines.next()).value ?? '';
};
const username = (await ask('Tên đăng nhập: ')).trim();
const password = await ask(`Mật khẩu mới (từ ${MIN_PASSWORD} ký tự): `);
if (!username || password.length < MIN_PASSWORD) {
  console.error(`Cần tên đăng nhập và mật khẩu từ ${MIN_PASSWORD} ký tự`);
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);
const admin = await Admin.findOneAndUpdate(
  { username },
  { passwordHash: await hashPassword(password) },
  { upsert: true, returnDocument: 'after' },
);
await Session.deleteMany({ adminId: admin._id });
console.log(`\nĐã lưu mật khẩu cho "${admin.username}" vào database và đăng xuất mọi phiên cũ.`);
process.exit(0);
