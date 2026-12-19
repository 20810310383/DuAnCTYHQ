import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  { slug: { type: String, required: true, unique: true } },
  { strict: false, timestamps: true },
);

const orderSchema = new mongoose.Schema(
  {
    productSlug: String,
    productName: String,
    sku: String,
    unit: String,
    name: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    address: { type: String, required: true },
    note: String,
    color: String,
    size: String,
    quantity: Number,
    subtotal: Number,
    shipping: Number,
    addons: [{ _id: false, id: String, label: String, price: Number }],
    addonTotal: { type: Number, default: 0 },
    total: Number,
    adminNote: String,
    status: { type: String, default: 'new' }, // xem STATUSES trong stats.js
    sheetSyncedAt: { type: Date, default: null },
    state: String,
    district: String,
    ward: String,
    tracking: { type: Object, default: {} }, // campaign_id, adset_id, ad_id, utm_*... từ đường dẫn quảng cáo
    ip: String,
    sandboxStatus: String, // 'sent' | 'failed'
  },
  { timestamps: true },
);

const adminSchema = new mongoose.Schema(
  { username: { type: String, required: true, unique: true }, passwordHash: { type: String, required: true } },
  { timestamps: true },
);

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB tự xóa khi hết hạn
});

// Ảnh tải lên từ trang quản trị
const imageSchema = new mongoose.Schema({ mime: String, data: Buffer }, { timestamps: true });

const settingSchema = new mongoose.Schema({ key: { type: String, unique: true }, value: String }, { timestamps: true });

export const Setting = mongoose.model('Setting', settingSchema);
export const Admin = mongoose.model('Admin', adminSchema);
export const Session = mongoose.model('Session', sessionSchema);
export const Image = mongoose.model('Image', imageSchema);
export const Product = mongoose.model('Product', productSchema);
export const Order = mongoose.model('Order', orderSchema);
