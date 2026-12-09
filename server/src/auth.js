// Đăng nhập trang quản trị: mật khẩu băm scrypt, phiên lưu trong MongoDB, cookie HttpOnly.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Admin, Session } from './models.js';

const derive = promisify(scrypt);
const COOKIE = 'admin_session';
const MAX_AGE = 12 * 3600 * 1000;

export const MIN_PASSWORD = 8;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [kind, salt, hash] = String(stored).split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(String(password), Buffer.from(salt, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function readCookie(header, name = COOKIE) {
  const pair = String(header ?? '').split(';').map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return pair ? pair.slice(name.length + 1) : '';
}

const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api' });

export async function startSession(req, res, admin) {
  const token = randomBytes(32).toString('base64url');
  await Session.create({ tokenHash: sha256(token), adminId: admin._id, expiresAt: new Date(Date.now() + MAX_AGE) });
  res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: MAX_AGE });
}

export async function endSession(req, res) {
  await Session.deleteOne({ tokenHash: req.sessionHash });
  res.clearCookie(COOKIE, cookieOptions(req));
}

// Trang khác không tự gắn được header riêng này nếu không qua CORS (server không bật CORS)
export function requireHeader(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.get('X-Admin') === '1') return next();
  res.status(403).json({ message: 'Yêu cầu không hợp lệ' });
}

export async function requireAdmin(req, res, next) {
  const token = readCookie(req.headers.cookie);
  const session = token
    ? await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean()
    : null;
  const admin = session ? await Admin.findById(session.adminId) : null;
  if (!admin) return res.status(401).json({ message: 'Vui lòng đăng nhập' });
  req.admin = admin;
  req.sessionHash = session.tokenHash;
  next();
}

// Tài khoản quản trị chỉ lưu trong database (mật khẩu đã băm), không đọc từ .env hay code
export async function ensureAdmin() {
  if (await Admin.exists({})) return;
  console.warn('Chưa có tài khoản quản trị. Tạo bằng lệnh: npm run reset:admin');
}
