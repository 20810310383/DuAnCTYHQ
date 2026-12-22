import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultProduct } from '../../shared/product.js';
import { Order } from './models.js';
import { dbReady, findProduct, listProducts, seedProducts, summary } from './products.js';
import { serveImage, serveVideo } from './media.js';
import { publicProduct, resizeImage, servePoster } from './variants.js';
import { buildOrder } from './order.js';
import { sheetEnabled, syncOrder } from './sheet.js';
import { sandboxEnabled, syncSandbox } from './sandbox.js';
import { syncAdsReport } from './adsreport.js';
import { ensureAdmin } from './auth.js';
import { createAdminRouter } from './admin.js';
import { mountPages } from './pages.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(root, '.env') });

const { MONGODB_URI, PORT = 5000, TRUST_PROXY } = process.env;
if (!MONGODB_URI) {
  console.error('Thiếu MONGODB_URI trong file .env');
  process.exit(1);
}

mongoose.set('bufferCommands', false);

async function connectDb() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    await seedProducts();
    console.log(`Đã kết nối MongoDB (db: ${mongoose.connection.name})`);
    await ensureAdmin();
  } catch (err) {
    console.error('Lỗi kết nối MongoDB, thử lại sau 10 giây:', err.message);
    await mongoose.disconnect().catch(() => {});
    setTimeout(connectDb, 10000);
  }
}

const app = express();
if (TRUST_PROXY) app.set('trust proxy', Number(TRUST_PROXY));
// upgradeInsecureRequests tắt để mở thử bằng điện thoại qua http trong mạng LAN
// frameSrc và referrerPolicy: để nhúng được video YouTube
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: null,
      frameSrc: ["'self'", 'https://www.youtube-nocookie.com'],
      // Meta Pixel: đoạn mã inline trong index.html, tải fbevents.js và gửi sự kiện về facebook.com
      // Cho cả họ tên miền facebook.com / facebook.net để Pixel không bị chặn khi Meta đổi địa chỉ phụ
      // Thẻ Google (GTM) tải gtm.js từ googletagmanager.com và gửi số liệu về các tên miền google
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://*.facebook.net', 'https://*.facebook.com', 'https://www.googletagmanager.com', 'https://www.googleadservices.com', 'https://googleads.g.doubleclick.net'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'", 'https://*.facebook.com', 'https://*.facebook.net', 'https://*.google-analytics.com', 'https://*.googletagmanager.com', 'https://*.google.com', 'https://*.doubleclick.net', 'https://*.googleadservices.com', 'https://*.googlesyndication.com'],
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
// Nén JS/CSS/JSON (ảnh, video đã nén sẵn thì thư viện tự bỏ qua)
app.use(compression());
// Gắn trước express.json bên dưới: trang quản trị cần giới hạn dung lượng riêng
app.use('/api/admin', createAdminRouter());
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, db: dbReady() }));

app.get('/api/products', async (req, res) => res.json((await listProducts({ publishedOnly: true })).map(summary)));

app.get('/api/products/:slug', async (req, res) => {
  const product = await findProduct(req.params.slug);
  if (!product?.published) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  res.json(await publicProduct(product)); // bỏ link Sandbox (bí mật), kèm kích thước ảnh
});

// Ảnh, video tải lên từ trang quản trị
app.get('/api/images/:id', resizeImage, serveImage);
app.get('/api/videos/:id/poster', servePoster);
app.get('/api/videos/:id', serveVideo);

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bạn gửi quá nhiều lần, vui lòng thử lại sau ít phút.' },
});

app.post('/api/orders', orderLimiter, async (req, res) => {
  const product = await findProduct(req.body?.productSlug ?? defaultProduct.slug);
  if (!product?.published) {
    return res.status(400).json({ message: 'Sản phẩm này đã ngừng bán, vui lòng tải lại trang.' });
  }
  const { order, errors } = buildOrder(req.body, product);
  if (errors) return res.status(400).json({ message: 'Thông tin chưa hợp lệ', errors });
  if (!dbReady()) {
    const { phone } = product.contact;
    return res.status(503).json({ message: `Hệ thống đang bận, vui lòng ${phone ? `gọi ${phone} để đặt hàng` : 'thử lại sau ít phút'}.` });
  }
  const saved = await Order.create({ ...order, ip: req.ip });
  res.status(201).json({ code: String(saved._id).slice(-6).toUpperCase(), total: saved.total });
  // Chạy nền, khách không phải chờ
  syncOrder(saved);
  syncSandbox(saved);
  syncAdsReport(saved);
});

app.use('/api', (req, res) => res.status(404).json({ message: 'Không tìm thấy' }));

const dist = path.join(root, 'client/dist');
if (fs.existsSync(dist)) mountPages(app, dist);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: 'Có lỗi xảy ra, vui lòng thử lại.' });
});

app.listen(PORT, () => {
  console.log(`Server chạy tại http://localhost:${PORT}`);
  console.log(`Google Sheet: ${sheetEnabled() ? 'đã bật' : 'chưa cấu hình'}`);
  console.log(`Sandbox: ${sandboxEnabled() ? 'đã bật' : 'chưa cấu hình'}`);
});
connectDb();
