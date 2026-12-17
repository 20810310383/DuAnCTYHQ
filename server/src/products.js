// Đọc danh sách sản phẩm (mỗi SKU là một document trong collection "products").
import mongoose from 'mongoose';
import { defaultProduct } from '../../shared/product.js';
import { coverImage } from '../../shared/media.js';
import { Product } from './models.js';

export const dbReady = () => mongoose.connection.readyState === 1;

const heading = (kicker = '') => ({ kicker, title: '' });

export const blankProduct = (name = '', contact = defaultProduct.contact) => ({
  name,
  sku: '',
  published: false,
  sortOrder: 0,
  unit: 'sản phẩm',
  tagline: '',
  price: 0,
  originalPrice: 0,
  discountPercent: 0,
  rating: '5.0',
  reviewCount: 0,
  soldCount: 0,
  promoEndsAt: null,
  priceHeading: heading('ƯU ĐÃI CHỈ HÔM NAY'),
  tiers: [{ qty: 1, total: 0, shipping: 30000, note: '', best: false }],
  colors: [],
  sizes: [],
  addonTitle: '',
  addons: [],
  tags: [],
  slides: [],
  lead: '',
  promoText: 'Ưu đãi kết thúc sau',
  trust: [],
  offerShow: true,
  offerHeading: heading(''),
  offerLead: '',
  offerBanner: '',
  flashShow: false,
  flashLabel: 'FLASH SALE',
  flashTitle: '',
  flashPrice: 0,
  flashOldPrice: 0,
  flashSold: '',
  flashEnd: '',
  offerItems: [],
  offerAddons: true,
  compareHeading: heading('PHÂN BIỆT THẬT – GIẢ'),
  compareUs: 'Hàng của shop',
  compareThem: 'Hàng giả, hàng nhái',
  compareUsImage: '',
  compareThemImage: '',
  comparisons: [],
  compareNote: '',
  featuresHeading: heading('VÌ SAO NÊN CHỌN'),
  features: [],
  detailHeading: heading('CHI TIẾT SẢN PHẨM'),
  detailImage: '',
  specs: [],
  galleryHeading: { kicker: 'TRẢI NGHIỆM THỰC TẾ', title: 'Trải nghiệm của những người nổi tiếng' },
  detailPhotos: [],
  workshopPhotos: [],
  blocks: [],
  sizeHeading: heading('HƯỚNG DẪN CHỌN SIZE'),
  sizeImage: '',
  policyHeading: heading('BẢO HÀNH & ĐỔI TRẢ'),
  policyImage: '',
  warrantyCard: '',
  policies: [],
  reviewHeading: heading('KHÁCH HÀNG NÓI GÌ'),
  reviewImages: [],
  reviews: [],
  orderHeading: heading('ĐẶT HÀNG NHANH'),
  orderPoints: [],
  contact: { ...contact },
});

// Bỏ trường nội bộ của MongoDB và bù những trường mà document cũ chưa có
function plain(doc) {
  const { _id, __v, createdAt, updatedAt, ...data } = doc;
  const isDefault = [data.slug, ...(data.aliases ?? [])].includes(defaultProduct.slug);
  const base = isDefault ? defaultProduct : blankProduct(data.name, defaultProduct.contact);
  return { ...base, ...data, contact: { ...base.contact, ...data.contact } };
}

// Ảnh của sản phẩm khách đã đặt: đúng màu đã chọn, không có thì lấy ảnh bìa
export function orderImage(order, products) {
  const product = products.find((p) => p.slug === order.productSlug || p.aliases?.includes(order.productSlug));
  if (!product) return '';
  return product.colors?.find((c) => c.name === order.color)?.image || coverImage(product);
}

export async function listProducts({ publishedOnly = false } = {}) {
  // Mất database thì vẫn hiện được sản phẩm mặc định
  const products = dbReady()
    ? (await Product.find().sort({ createdAt: 1 }).lean()).map(plain)
    : [defaultProduct];
  products.sort((a, b) => a.sortOrder - b.sortOrder);
  return publishedOnly ? products.filter((p) => p.published) : products;
}

export async function findProduct(slug) {
  if (typeof slug !== 'string') return null;
  if (!dbReady()) return slug === defaultProduct.slug ? defaultProduct : null;
  // Link cũ (trước khi đổi tên sản phẩm) vẫn tìm ra đúng sản phẩm
  const doc = await Product.findOne({ slug }).lean() ?? await Product.findOne({ aliases: slug }).lean();
  return doc ? plain(doc) : null;
}

// Thông tin rút gọn để hiện thẻ sản phẩm
export const summary = (p) => ({
  slug: p.slug,
  sku: p.sku,
  name: p.name,
  tagline: p.tagline,
  price: p.price,
  originalPrice: p.originalPrice,
  discountPercent: p.discountPercent,
  soldCount: p.soldCount,
  published: p.published,
  sortOrder: p.sortOrder,
  image: coverImage(p),
});

export const slugify = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');

// Sản phẩm nằm ngay dưới tên miền (/giay-k255) nên không được trùng đường dẫn của hệ thống
const RESERVED = ['admin', 'api', 'assets', 'images', 'san-pham', 'xem-truoc', 'uploads'];

// Đường dẫn đã bị hệ thống hoặc sản phẩm khác (kể cả link cũ) chiếm chưa
export function slugTaken(slug, products, own) {
  if (RESERVED.includes(slug)) return true;
  return products.some((p) => p.slug !== own && [p.slug, ...(p.aliases ?? [])].includes(slug));
}

export function uniqueSlug(name, products, own) {
  const base = slugify(name);
  if (!base) return '';
  const taken = new Set(RESERVED);
  for (const p of products) {
    if (p.slug === own) continue;
    for (const s of [p.slug, ...(p.aliases ?? [])]) taken.add(s);
  }
  let slug = base;
  for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

// Chỉ tạo sản phẩm mẫu khi database chưa có sản phẩm nào (xóa rồi thì không tự hiện lại)
export async function seedProducts() {
  if (await Product.exists({})) return;
  await Product.updateOne({ slug: defaultProduct.slug }, { $setOnInsert: defaultProduct }, { upsert: true });
}
