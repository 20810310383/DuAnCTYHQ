// Phần đầu trang vẽ sẵn trong HTML (ảnh, tên, giá, nút mua) để khách thấy ngay khi JavaScript còn đang tải.
// Dùng đúng class của giao diện React nên bố cục trùng khớp; React vẽ đè lên khi chạy xong.
// Sửa Hero.jsx / PromoBar.jsx / Slider.jsx phần đầu trang thì sửa cả ở đây.
import { heroSizes, mediaType, sized, srcSet } from '../../shared/media.js';

const DAY = 86400000;
const VN_OFFSET = 7 * 3600000;
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

function topbar(product) {
  const discount = product.discountPercent > 0
    ? `GIẢM <em class="promo-percent">${escape(product.discountPercent)}%</em>${product.promoEndsAt ? '' : ' HÔM NAY'}`
    : 'ƯU ĐÃI';
  // Không đặt ngày hết hạn thì đếm tới hết ngày theo giờ Việt Nam (giống timeLeft trong PromoBar.jsx)
  const now = Date.now();
  const end = product.promoEndsAt
    ? Date.parse(product.promoEndsAt)
    : Math.ceil((now + VN_OFFSET + 1) / DAY) * DAY - VN_OFFSET;
  const left = Math.max(0, Math.floor((end - now) / 1000)) || 0;
  const days = Math.floor(left / 86400);
  const units = [
    ...(days > 0 ? [[days, 'Ngày']] : []),
    [Math.floor(left / 3600) % 24, 'Giờ'],
    [Math.floor(left / 60) % 60, 'Phút'],
    [left % 60, 'Giây'],
  ].map(([v, label]) => `<div class="unit"><b>${String(v).padStart(2, '0')}</b><small>${label}</small></div>`).join('');
  const countdown = !left ? '' : `<div class="countdown">${units}</div>`;
  return `<header class="topbar"><div class="promo"><div class="promo-text"><strong><i class="promo-bolt" aria-hidden="true">⚡</i>${discount}</strong><span>${escape(product.promoText)}</span></div>${countdown}</div>`
    + `<div class="brandbar"><a class="logo" href="/">${escape(product.contact?.shopName || 'KALAMITA')}</a><button type="button" class="pill-btn">Đặt hàng</button></div></header>`;
}

function slider(slide, size) {
  if (!slide || mediaType(slide.src) !== 'image') return '';
  const set = srcSet(slide.src);
  const attrs = set
    ? `sizes="${escape(heroSizes(slide.fit, size))}" srcset="${escape(set)}" src="${escape(sized(slide.src, 768))}"${size ? ` width="${size[0]}" height="${size[1]}"` : ''}`
    : `src="${escape(slide.src)}"`;
  return `<div class="slider"><div class="frame"><div class="track"><figure class="slide active"><img ${attrs} alt="${escape(slide.title)}" class="${escape(slide.fit)}" fetchpriority="high"></figure></div></div></div>`;
}

export function shell(product, imageSizes = {}) {
  const first = product.slides?.[0];
  const tags = (product.discountPercent > 0 ? `<span class="tag red">GIẢM ${escape(product.discountPercent)}%</span>` : '')
    + (product.tags ?? []).map((tag) => `<span class="tag">${escape(tag)}</span>`).join('');
  const price = `<span class="price">${money(product.price)}</span>`
    + (product.originalPrice > product.price ? `<s>${money(product.originalPrice)}</s>` : '')
    + (product.discountPercent > 0 ? `<span class="off">-${escape(product.discountPercent)}%</span>` : '');
  return `<div class="app">${topbar(product)}<main><section class="hero">${slider(first, imageSizes[first?.src?.slice(-24)])}`
    + `<div class="tags">${tags}</div><h1>${escape(product.name)} <em>${escape(product.tagline)}</em></h1>`
    + `<div class="price-row">${price}</div><p class="rating"></p><button type="button" class="cta">ĐẶT MUA NGAY</button></section></main></div>`;
}
