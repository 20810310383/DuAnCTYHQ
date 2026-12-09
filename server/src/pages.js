// Trả trang web (client/dist) kèm thẻ SEO riêng cho từng sản phẩm,
// vì Google và Zalo/Facebook đọc HTML trước khi JavaScript chạy.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { coverImage } from '../../shared/media.js';
import { findProduct, listProducts } from './products.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderPage(html, { title, description, url, image }) {
  const tags = [
    `<link rel="canonical" href="${escape(url)}" />`,
    '<meta property="og:type" content="product" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${escape(url)}" />`,
    image && `<meta property="og:image" content="${escape(image)}" />`,
  ].filter(Boolean).join('\n    ');
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () => `<meta name="description" content="${escape(description)}" />`)
    .replace('</head>', () => `  ${tags}\n  </head>`);
}

function seo(req, product, pathname) {
  const origin = `${req.protocol}://${req.get('host')}`;
  const image = coverImage(product);
  return {
    title: `${product.name} | Kalamita`,
    description: String(product.lead || product.tagline || product.name).replace(/\s+/g, ' ').slice(0, 200),
    url: `${origin}${pathname}`,
    image: image ? new URL(image, origin).href : '',
  };
}

export function mountPages(app, dist) {
  const index = path.join(dist, 'index.html');
  // Đọc lại mỗi lần để build giao diện mới không cần khởi động lại server
  const send = (res, meta) => {
    if (!meta) return res.sendFile(index);
    res.type('html').send(renderPage(fs.readFileSync(index, 'utf8'), meta));
  };
  const query = (req) => req.originalUrl.slice(req.path.length);

  app.use(express.static(dist, { index: false }));

  app.get('/', async (req, res) => {
    const [first] = await listProducts({ publishedOnly: true });
    send(res, first && seo(req, first, '/'));
  });

  // Link kiểu cũ /san-pham/<slug>
  app.get('/san-pham/:slug', (req, res) => res.redirect(301, `/${encodeURIComponent(req.params.slug)}${query(req)}`));

  app.get('/:slug', async (req, res) => {
    const { slug } = req.params;
    const product = slug === 'admin' || slug === 'xem-truoc' ? null : await findProduct(slug);
    if (!product?.published) return send(res);
    if (product.slug !== slug) return res.redirect(301, `/${product.slug}${query(req)}`);
    send(res, seo(req, product, `/${product.slug}`));
  });

  app.use((req, res) => res.sendFile(index));
}
