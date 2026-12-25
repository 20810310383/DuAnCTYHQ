// Trả trang web (client/dist) kèm thẻ SEO riêng cho từng sản phẩm,
// vì Google và Zalo/Facebook đọc HTML trước khi JavaScript chạy.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { coverImage, heroSizes, mediaType, sized, srcSet } from '../../shared/media.js';
import { findProduct, listProducts, summary } from './products.js';
import { shell } from './shell.js';
import { getGoogleTag, parseTags } from './tags.js';
import { publicProduct } from './variants.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Nhận một hoặc nhiều mã, ngăn cách bằng dấu phẩy (vd GTM-AAAA111,GTM-BBBB222)
export function googleTag(ids) {
  const tags = parseTags(ids);
  if (!tags.length) return '';
  // Đoạn mã chuẩn của GTM: ghi gtm.start trước khi nạp thì trigger "All Pages" mới chạy
  const start = tags.some((t) => t.startsWith('GTM-'))
    ? '\n    <script>window.dataLayer = window.dataLayer || [];window.dataLayer.push({\'gtm.start\':new Date().getTime(),event:\'gtm.js\'});</script>'
    : '';
  return start + tags.map((tag) => `\n    <script async src="https://www.googletagmanager.com/gtm.js?id=${tag}"></script>`).join('')
    + '\n    <script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag(\'js\', new Date());</script>';
}

// Thẻ Google Ads gốc (gtag.js + config) của riêng sản phẩm, lấy từ mã chuyển đổi nhập trong admin.
// Có sẵn trong HTML để Google xác minh thẻ; client dùng __adsLoaded để khỏi nạp lại lần nữa.
export function adsTag(sendTo) {
  const match = /^(AW-\d+)\/[\w-]+$/.exec(String(sendTo || '').trim());
  if (!match) return '';
  const id = match[1];
  return `\n    <script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>`
    + `\n    <script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${id}');window.__adsLoaded = {'${id}': true};</script>`;
}

export function renderPage(html, { title, description, url, image, adsConversion, tagIds }, head = '') {
  const tags = [
    `<link rel="canonical" href="${escape(url)}" />`,
    '<meta property="og:type" content="product" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${escape(url)}" />`,
    image && `<meta property="og:image" content="${escape(image)}" />`,
    head,
  ].filter(Boolean).join('\n    ');
  const gtag = googleTag(tagIds);
  return html
    .replace(/<head>/, () => `<head>${gtag}${adsTag(adsConversion)}`)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () => `<meta name="description" content="${escape(description)}" />`)
    .replace('</head>', () => `  ${tags}\n  </head>`);
}

function seo(req, product, pathname) {
  const origin = `${req.protocol}://${req.get('host')}`;
  const image = coverImage(product);
  return {
    title: `${product.name} | ${product.contact?.shopName || 'Kalamita'}`,
    description: String(product.lead || product.tagline || product.name).replace(/\s+/g, ' ').slice(0, 200),
    url: `${origin}${pathname}`,
    image: image ? new URL(image, origin).href : '',
    adsConversion: product.contact?.adsConversion,
    tagIds: product.contact?.gtmId,
  };
}

// Gửi kèm dữ liệu sản phẩm để trang hiện ngay (khỏi chờ gọi API), và cho trình duyệt tải sớm ảnh đầu trang
export async function bootHead(product, others) {
  const products = others.map(summary);
  const data = await publicProduct(product, products);
  const first = product.slides?.[0];
  let preload = '';
  if (first && mediaType(first.src) === 'image') {
    const set = srcSet(first.src);
    const sizes = heroSizes(first.fit, data.imageSizes[first.src.slice(-24)]);
    preload = set
      ? `<link rel="preload" as="image" href="${escape(sized(first.src, 768))}" imagesrcset="${escape(set)}" imagesizes="${escape(sizes)}" fetchpriority="high" />\n    `
      : `<link rel="preload" as="image" href="${escape(first.src)}" fetchpriority="high" />\n    `;
  }
  // thoát dấu < để nội dung sản phẩm không đóng được thẻ script
  const json = JSON.stringify({ slug: product.slug, product: data, products }).replace(/</g, '\\u003c');
  return {
    head: `${preload}<script type="application/json" id="product-data">${json}</script>`,
    body: shell(data, data.imageSizes),
  };
}

export function mountPages(app, dist) {
  const index = path.join(dist, 'index.html');
  // Đọc lại mỗi lần để build giao diện mới không cần khởi động lại server
  const send = async (res, meta, boot) => {
    res.set('Cache-Control', 'no-cache'); // trang luôn hỏi lại server để giá, ảnh mới hiện ngay
    if (!meta) return res.sendFile(index);
    // Sản phẩm có mã riêng thì chỉ gắn mã đó; chưa điền mới dùng mã chung
    const tagIds = parseTags(meta.tagIds).length ? meta.tagIds : await getGoogleTag();
    const html = renderPage(fs.readFileSync(index, 'utf8'), { ...meta, tagIds }, boot?.head);
    res.type('html').send(boot ? html.replace('<div id="root"></div>', () => `<div id="root">${boot.body}</div>`) : html);
  };
  const query = (req) => req.originalUrl.slice(req.path.length);

  // File trong assets/ có mã băm trong tên nên giữ lâu dài được
  const assets = path.join(dist, 'assets') + path.sep;
  app.use(express.static(dist, {
    index: false,
    setHeaders: (res, file) => res.setHeader('Cache-Control',
      file.startsWith(assets) ? 'public, max-age=31536000, immutable'
        : file.endsWith('.html') ? 'no-cache' : 'public, max-age=86400'),
  }));

  app.get('/', async (req, res) => {
    const all = await listProducts({ publishedOnly: true });
    const [first] = all;
    await send(res, first && seo(req, first, '/'), first && await bootHead(first, all));
  });

  // Link kiểu cũ /san-pham/<slug>
  app.get('/san-pham/:slug', (req, res) => res.redirect(301, `/${encodeURIComponent(req.params.slug)}${query(req)}`));

  app.get('/:slug', async (req, res) => {
    const { slug } = req.params;
    const product = slug === 'admin' || slug === 'xem-truoc' ? null : await findProduct(slug);
    if (!product?.published) return send(res);
    if (product.slug !== slug) return res.redirect(301, `/${product.slug}${query(req)}`);
    await send(res, seo(req, product, `/${product.slug}`), await bootHead(product, await listProducts({ publishedOnly: true })));
  });

  app.use((req, res) => send(res));
}
