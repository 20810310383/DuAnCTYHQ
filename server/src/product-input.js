// Lọc dữ liệu sản phẩm gửi lên từ trang quản trị: chỉ nhận đúng trường, đúng kiểu.
import { randomBytes } from 'node:crypto';
import { mediaType, youtubeId } from '../../shared/media.js';
import { parseTags } from './tags.js';

const text = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const int = (value, max = 1_000_000_000) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
};
const image = (value) => {
  const url = text(value, 200);
  return /^\/(images|api\/images)\/[\w-]+(\.\w+)?$/.test(url) ? url : '';
};
// Ảnh, video tải lên hoặc link YouTube
const media = (value) => {
  const youtube = youtubeId(value);
  if (youtube) return `https://www.youtube.com/watch?v=${youtube}`;
  const url = text(value, 200);
  return mediaType(url) === 'video' ? url : image(url);
};
const list = (value, map, max = 30) =>
  (Array.isArray(value) ? value.slice(0, max) : []).map((item) => map(item ?? {})).filter(Boolean);

const id = (value, seen) => {
  let result = text(value, 40);
  if (!/^[a-z0-9-]+$/.test(result) || seen.has(result)) result = `sp-${randomBytes(4).toString('hex')}`;
  seen.add(result);
  return result;
};

const heading = (value) => ({ kicker: text(value?.kicker, 80), title: text(value?.title, 160) });
const titled = (value, extra = () => ({})) =>
  list(value, (item) => {
    const row = { ...extra(item), title: text(item.title, 120), text: text(item.text, 500) };
    return row.title || row.text ? row : null;
  });
const lines = (value) => list(value, (item) => (text(item.text, 500) ? { text: text(item.text, 500) } : null));
// Nhận xét: bắt buộc có lời; tên, ảnh đại diện, số sao, phân loại, ngày, ảnh / video là tuỳ chọn (trống thì không lưu)
const reviews = (value) =>
  list(value, (item) => {
    const row = { text: text(item.text, 500) };
    if (!row.text) return null;
    const extra = {
      name: text(item.name, 60),
      avatar: image(item.avatar),
      stars: int(item.stars, 5) || '',
      variant: text(item.variant, 60),
      date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '',
      photo1: media(item.photo1),
      photo2: media(item.photo2),
      photo3: media(item.photo3),
      photo4: media(item.photo4),
      photo5: media(item.photo5),
      photo6: media(item.photo6),
    };
    for (const [key, v] of Object.entries(extra)) if (v) row[key] = v;
    return row;
  }, 200);
const pictures = (value) =>
  list(value, (item) => (media(item.src) ? { src: media(item.src), caption: text(item.caption, 160) } : null));

export function sanitizeProduct(input = {}) {
  const errors = [];
  const required = (value, label) => {
    if (!value) errors.push(`Chưa nhập ${label}`);
    return value;
  };
  const money = (value, label) => {
    const n = int(value);
    if (n === null) errors.push(`${label} phải là số không âm`);
    return n ?? 0;
  };

  const colorIds = new Set();
  const colors = list(input.colors, (c) => ({
    id: id(c.id, colorIds),
    name: required(text(c.name, 40), 'tên màu'),
    hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000000',
    image: required(image(c.image), `ảnh cho màu ${text(c.name, 40)}`),
  }), 12);

  // Size là số (dép) hoặc chữ (S, M, "110cm"); để trống nếu sản phẩm không chia size
  const sizes = [...new Set((Array.isArray(input.sizes) ? input.sizes : [])
    .map((s) => text(String(s ?? ''), 20)).filter(Boolean))]
    .slice(0, 30)
    .map((s) => (/^[1-9]\d{0,3}$/.test(s) ? Number(s) : s));
  if (sizes.every((s) => typeof s === 'number')) sizes.sort((a, b) => a - b);

  const tiers = list(input.tiers, (t) => {
    const qty = int(t.qty, 99);
    if (!qty) errors.push('Số lượng của gói mua phải từ 1 đến 99');
    const total = money(t.total, 'Giá gói mua');
    if (!total) errors.push('Giá gói mua phải lớn hơn 0');
    return { qty: qty ?? 0, total, shipping: money(t.shipping, 'Phí ship'), note: text(t.note, 80), best: Boolean(t.best) };
  }, 10).sort((a, b) => a.qty - b.qty);
  if (new Set(tiers.map((t) => t.qty)).size !== tiers.length) errors.push('Hai gói mua đang trùng số lượng');

  if (!tiers.length) errors.push('Cần ít nhất 1 gói mua');

  const addonIds = new Set();
  const addons = list(input.addons, (a) => ({
    id: id(a.id, addonIds),
    label: required(text(a.label, 120), 'tên sản phẩm mua kèm'),
    price: money(a.price, 'Giá mua kèm'),
    image: image(a.image),
    enabled: Boolean(a.enabled),
  }), 10);

  const slides = list(input.slides, (s) =>
    media(s.src)
      ? {
          src: media(s.src),
          title: text(s.title, 120),
          text: text(s.text, 160),
          fit: ['contain', 'cover', 'contain dark'].includes(s.fit) ? s.fit : 'contain',
        }
      : null, 100);
  if (!slides.length) errors.push('Cần ít nhất 1 ảnh hoặc video ở đầu trang');

  let promoEndsAt = null;
  if (input.promoEndsAt) {
    if (Number.isNaN(Date.parse(input.promoEndsAt))) errors.push('Thời điểm kết thúc khuyến mãi không hợp lệ');
    else promoEndsAt = new Date(input.promoEndsAt).toISOString();
  }

  const sandboxUrl = text(input.sandboxUrl, 500);
  if (sandboxUrl && !/^https:\/\/[^\s]+$/.test(sandboxUrl)) errors.push('Link Sandbox phải bắt đầu bằng https://');

  const contact = input.contact ?? {};
  const product = {
    name: required(text(input.name, 120), 'tên sản phẩm'),
    sku: text(input.sku, 40),
    sandboxUrl,
    published: Boolean(input.published),
    sortOrder: int(input.sortOrder, 9999) ?? 0,
    unit: text(input.unit, 20) || 'sản phẩm',
    tagline: text(input.tagline, 120),
    price: money(input.price, 'Giá bán'),
    originalPrice: money(input.originalPrice, 'Giá gốc'),
    discountPercent: int(input.discountPercent, 99) ?? 0,
    rating: text(String(input.rating ?? ''), 5),
    reviewCount: int(input.reviewCount) ?? 0,
    soldCount: int(input.soldCount) ?? 0,
    promoEndsAt,
    priceHeading: heading(input.priceHeading),
    tiers,
    colors,
    sizes,
    addonTitle: text(input.addonTitle, 160),
    addons,
    tags: list(input.tags, (t) => text(t, 40) || null, 6),
    slides,
    lead: text(input.lead, 400),
    promoText: text(input.promoText, 80),
    // Ô cam kết có thể chỉ là một tấm ảnh, không cần chữ
    trust: list(input.trust, (i) => {
      const row = { icon: text(i.icon, 12), image: image(i.image), title: text(i.title, 120), text: text(i.text, 500) };
      return row.image || row.title || row.text ? row : null;
    }),
    featuresHeading: heading(input.featuresHeading),
    features: list(input.features, (i) => {
      const row = { icon: text(i.icon, 12), image: image(i.image), title: text(i.title, 120), text: text(i.text, 500) };
      return row.image || row.title || row.text ? row : null;
    }),
    offerShow: input.offerShow !== false,
    offerHeading: heading(input.offerHeading),
    offerLead: text(input.offerLead, 300),
    offerBanner: media(input.offerBanner),
    flashShow: input.flashShow === true,
    flashLabel: text(input.flashLabel, 30),
    flashTitle: text(input.flashTitle, 200),
    flashPrice: int(input.flashPrice) ?? 0,
    flashOldPrice: int(input.flashOldPrice) ?? 0,
    flashSold: text(input.flashSold, 30),
    flashEnd: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(input.flashEnd ?? '') ? input.flashEnd.slice(0, 16) : '',
    offerItems: list(input.offerItems, (o) => {
      const row = { title: text(o.title, 120), text: text(o.text, 600), src: media(o.src), tag: text(o.tag, 30) };
      return row.title || row.text || row.src ? row : null;
    }, 12),
    offerAddons: input.offerAddons !== false,
    compareHeading: heading(input.compareHeading),
    compareUs: text(input.compareUs, 60),
    compareThem: text(input.compareThem, 60),
    compareUsImage: image(input.compareUsImage),
    compareThemImage: image(input.compareThemImage),
    comparisons: list(input.comparisons, (i) => {
      const row = { title: text(i.title, 80), us: text(i.us, 200), them: text(i.them, 200), usImage: image(i.usImage), themImage: image(i.themImage) };
      return row.us || row.them || row.usImage || row.themImage ? row : null;
    }, 12),
    compareNote: text(input.compareNote, 300),
    detailHeading: heading(input.detailHeading),
    detailImage: media(input.detailImage),
    specs: titled(input.specs),
    galleryHeading: heading(input.galleryHeading),
    detailPhotos: pictures(input.detailPhotos),
    workshopPhotos: pictures(input.workshopPhotos),
    blocks: list(input.blocks, (b) => {
      const row = { title: text(b.title, 160), text: text(b.text, 3000), src: media(b.src), caption: text(b.caption, 160) };
      return row.title || row.text || row.src ? row : null;
    }),
    sizeHeading: heading(input.sizeHeading),
    sizeImage: media(input.sizeImage),
    policyHeading: heading(input.policyHeading),
    policyImage: media(input.policyImage),
    warrantyCard: image(input.warrantyCard),
    policies: titled(input.policies),
    reviewHeading: heading(input.reviewHeading),
    reviewImages: list(input.reviewImages, (i) => (media(i.src) ? { src: media(i.src) } : null)),
    reviews: reviews(input.reviews),
    orderHeading: heading(input.orderHeading),
    orderPoints: lines(input.orderPoints),
    toasts: lines(input.toasts),
    toastsHidden: Boolean(input.toastsHidden),
    contact: {
      shopName: text(contact.shopName, 60),
      gtmId: parseTags(text(contact.gtmId, 200)).join(','),
      adsConversion: /^AW-\d+\/[\w-]+$/.test(text(contact.adsConversion, 80)) ? text(contact.adsConversion, 80) : '',
      shopLogo: image(contact.shopLogo),
      shopCity: text(contact.shopCity, 60),
      fanpage: /^https?:\/\/[^\s]+$/i.test(text(contact.fanpage, 300)) ? text(contact.fanpage, 300) : '',
      slogan: text(contact.slogan, 160),
      phone: text(contact.phone, 20),
      email: text(contact.email, 120),
      address: text(contact.address, 200),
      hours: text(contact.hours, 120),
    },
  };

  return errors.length ? { errors: [...new Set(errors)] } : { product };
}
