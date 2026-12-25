// API của trang quản trị, gắn tại /api/admin
import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { Admin, Order, Product, Session } from './models.js';
import { blankProduct, dbReady, findProduct, listProducts, orderImage, slugify, slugTaken, summary, uniqueSlug } from './products.js';
import { MAX_IMAGE_MB, MAX_VIDEO_MB, imageType, saveImage, saveVideo, videoType } from './media.js';
import {
  MIN_PASSWORD, endSession, hashPassword, requireAdmin, requireHeader, startSession, verifyPassword,
} from './auth.js';
import { STATUSES, computeStats, sinceDate } from './stats.js';
import { sanitizeProduct } from './product-input.js';
import { sheetEnabled, syncOrder } from './sheet.js';
import { getAdsReportText, setAdsReportText } from './adsreport.js';
import { getGoogleTag, setGoogleTag } from './tags.js';
import { sandboxEnabled, sandboxUrlFor, syncSandbox } from './sandbox.js';

const PAGE_SIZE = 20;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const query = (value) => (typeof value === 'string' ? value.trim().slice(0, 60) : '');
const pageOf = (value) => Math.max(1, Math.trunc(Number(value)) || 1);

async function findOrder(req, res) {
  const order = mongoose.isValidObjectId(req.params.id) ? await Order.findById(req.params.id) : null;
  if (!order) res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  return order;
}

export function createAdminRouter() {
  const router = express.Router();
  const json = express.json({ limit: '500kb' });

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!dbReady()) return res.status(503).json({ message: 'Chưa kết nối được database' });
    next();
  });
  router.use(requireHeader);

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Sai quá nhiều lần, vui lòng thử lại sau 15 phút.' },
  });

  router.post('/login', loginLimiter, express.json({ limit: '2kb' }), async (req, res) => {
    const { username, password } = req.body ?? {};
    const admin = typeof username === 'string' ? await Admin.findOne({ username: username.trim() }) : null;
    if (!admin || typeof password !== 'string' || !(await verifyPassword(password, admin.passwordHash))) {
      return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu' });
    }
    await startSession(req, res, admin);
    res.json({ username: admin.username });
  });

  router.use(requireAdmin);

  router.get('/me', (req, res) => res.json({
    username: req.admin.username,
    sheetEnabled: sheetEnabled(),
    sandboxEnabled: sandboxEnabled(),
  }));

  router.get('/settings/adsreport', async (req, res) => res.json({ urls: await getAdsReportText() }));

  router.put('/settings/adsreport', json, async (req, res) => {
    try {
      const urls = await setAdsReportText(req.body?.urls);
      res.json({ urls: urls.join('\n') });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  // Mã GTM chung, dùng cho sản phẩm chưa có mã riêng (lưu trong database, thay cho GOOGLE_TAG_ID ở .env)
  router.get('/settings/google-tag', async (req, res) => res.json({ value: await getGoogleTag() }));

  router.put('/settings/google-tag', json, async (req, res) => {
    try {
      res.json({ value: await setGoogleTag(req.body?.value) });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  router.post('/logout', async (req, res) => {
    await endSession(req, res);
    res.json({ ok: true });
  });

  router.post('/password', json, async (req, res) => {
    const { current, next } = req.body ?? {};
    if (typeof current !== 'string' || !(await verifyPassword(current, req.admin.passwordHash))) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng' });
    }
    if (typeof next !== 'string' || next.length < MIN_PASSWORD || next.length > 100) {
      return res.status(400).json({ message: `Mật khẩu mới cần từ ${MIN_PASSWORD} ký tự` });
    }
    req.admin.passwordHash = await hashPassword(next);
    await req.admin.save();
    await Session.deleteMany({ adminId: req.admin._id, tokenHash: { $ne: req.sessionHash } });
    res.json({ ok: true });
  });

  router.get('/stats', async (req, res) => {
    const days = [0, 7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const since = sinceDate(days);
    const orders = await Order.find(
      since ? { createdAt: { $gte: since } } : {},
      'createdAt status total quantity phone color size state addons addonTotal productName',
    ).lean();
    const recent = await Order.find({}, 'name total status createdAt quantity color size unit productName')
      .sort({ createdAt: -1 }).limit(6).lean();
    res.json({ ...computeStats(orders, days), recent });
  });

  router.get('/orders', async (req, res) => {
    const filter = {};
    const q = query(req.query.q);
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: regex }, { phone: regex }];
      if (/^[0-9a-f]{6}$/i.test(q)) {
        filter.$or.push({ $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: `${q}$`, options: 'i' } } });
      }
    }
    if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const page = pageOf(req.query.page);
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      Order.countDocuments(filter),
    ]);
    const products = items.length ? await listProducts() : [];
    res.json({ items: items.map((o) => ({ ...o, image: orderImage(o, products) })), total, page, pageSize: PAGE_SIZE });
  });

  router.patch('/orders/:id', json, async (req, res) => {
    const order = await findOrder(req, res);
    if (!order) return;
    const { status, adminNote } = req.body ?? {};
    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
      order.status = status;
    }
    if (typeof adminNote === 'string') order.adminNote = adminNote.trim().slice(0, 500);
    await order.save();
    res.json(order);
  });

  router.delete('/orders/:id', async (req, res) => {
    const order = await findOrder(req, res);
    if (!order) return;
    await order.deleteOne();
    res.json({ ok: true });
  });

  router.post('/orders/:id/resend', json, async (req, res) => {
    const order = await findOrder(req, res);
    if (!order) return;
    const toSheet = req.body?.target === 'sheet';
    if (!(toSheet ? sheetEnabled() : await sandboxUrlFor(order))) {
      return res.status(400).json({ message: 'Kênh này chưa được cấu hình trong .env' });
    }
    const ok = await (toSheet ? syncOrder(order) : syncSandbox(order));
    if (!ok) return res.status(502).json({ message: 'Gửi lại chưa thành công, xem log của server' });
    res.json(await Order.findById(order._id).lean());
  });

  // Khách hàng được gom theo số điện thoại
  router.get('/customers', async (req, res) => {
    const q = query(req.query.q);
    const page = pageOf(req.query.page);
    const regex = new RegExp(escapeRegex(q), 'i');
    const [result] = await Order.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$phone',
          name: { $first: '$name' },
          address: { $first: '$address' },
          ward: { $first: '$ward' },
          district: { $first: '$district' },
          state: { $first: '$state' },
          lastOrderAt: { $first: '$createdAt' },
          orders: { $sum: 1 },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          spent: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 0, '$total'] } },
        },
      },
      ...(q ? [{ $match: { $or: [{ _id: regex }, { name: regex }] } }] : []),
      { $sort: { lastOrderAt: -1 } },
      {
        $facet: {
          items: [{ $skip: (page - 1) * PAGE_SIZE }, { $limit: PAGE_SIZE }],
          count: [{ $count: 'n' }],
        },
      },
    ]);
    res.json({ items: result.items, total: result.count[0]?.n ?? 0, page, pageSize: PAGE_SIZE });
  });

  const notFound = (res) => res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

  router.get('/products', async (req, res) => res.json((await listProducts()).map(summary)));

  router.get('/products/:slug', async (req, res) => {
    const product = await findProduct(req.params.slug);
    if (!product) return notFound(res);
    res.json(product);
  });

  // Tạo mới (trống) hoặc nhân bản từ copyFrom. Sản phẩm mới luôn ở trạng thái ẩn.
  router.post('/products', json, async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const all = await listProducts();
    const slug = uniqueSlug(name, all);
    if (!slug) return res.status(400).json({ message: 'Chưa nhập tên sản phẩm' });

    const source = req.body.copyFrom ? all.find((p) => p.slug === req.body.copyFrom) : null;
    if (req.body.copyFrom && !source) return notFound(res);
    const base = source ?? blankProduct(name, all[0]?.contact);
    const data = {
      ...base,
      // Mã đo lường là riêng của từng sản phẩm: không chép sang sản phẩm mới, tránh đếm nhầm
      contact: { ...base.contact, adsConversion: '', gtmId: '' },
      slug,
      aliases: [],
      name,
      sku: '',
      published: false,
      sortOrder: Math.min(9999, Math.max(0, ...all.map((p) => p.sortOrder)) + 1),
    };
    await Product.create(data);
    res.status(201).json(data);
  });

  // Đường dẫn đi theo tên sản phẩm. Đường dẫn cũ được giữ trong aliases để link quảng cáo vẫn chạy.
  router.put('/products/:slug', json, async (req, res) => {
    const current = await findProduct(req.params.slug);
    if (!current) return notFound(res);
    const { product, errors } = sanitizeProduct(req.body);
    if (errors) return res.status(400).json({ message: errors.join('. ') });
    const { slug } = current;
    // Đường dẫn do quản trị tự đặt; để trống thì giữ nguyên
    const wanted = typeof req.body?.slug === 'string' ? slugify(req.body.slug) : '';
    const next = wanted || slug;
    if (next !== slug && slugTaken(next, await listProducts(), slug)) {
      return res.status(400).json({ message: `Đường dẫn "${next}" đã được dùng, hãy chọn đường dẫn khác` });
    }
    const aliases = [...new Set([...(current.aliases ?? []), slug])].filter((s) => s !== next);
    await Product.updateOne({ slug }, { $set: { ...product, slug: next, aliases } });
    res.json(await findProduct(next));
  });

  router.delete('/products/:slug', async (req, res) => {
    if ((await Product.countDocuments()) <= 1) {
      return res.status(400).json({ message: 'Phải giữ lại ít nhất 1 sản phẩm. Bạn có thể ẩn thay vì xóa.' });
    }
    const { deletedCount } = await Product.deleteOne({ slug: req.params.slug });
    if (!deletedCount) return notFound(res);
    res.json({ ok: true });
  });

  router.post('/images', express.raw({ type: ['image/webp', 'image/jpeg', 'image/png'], limit: `${MAX_IMAGE_MB}mb` }), async (req, res) => {
    const mime = imageType(req.body);
    if (!mime) return res.status(400).json({ message: 'Chỉ nhận ảnh PNG, JPG hoặc WEBP' });
    let id;
    try {
      id = await saveImage(req.body);
    } catch (error) {
      console.warn(`Không xử lý được ảnh: ${error.message}`);
      return res.status(400).json({ message: 'Không xử lý được ảnh này, hãy thử ảnh khác' });
    }
    res.status(201).json({ url: `/api/images/${id}` });
  });

  const rawVideo = express.raw({ type: ['video/mp4', 'video/webm'], limit: `${MAX_VIDEO_MB}mb` });
  router.post('/videos', rawVideo, async (req, res) => {
    const mime = videoType(req.body);
    if (!mime) return res.status(400).json({ message: 'Chỉ nhận video MP4 hoặc WEBM' });
    res.status(201).json({ url: `/api/videos/${await saveVideo(req.body, mime)}` });
  });

  return router;
}
