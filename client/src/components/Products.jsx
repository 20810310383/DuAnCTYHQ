import { linkTo, productPath } from '../router.js';
import { money } from '../utils.js';
import { pic } from './pic.js';

// Dải chọn nhanh SKU ở đầu trang, chỉ hiện khi có từ 2 sản phẩm
export function ProductStrip({ products, current }) {
  if (products.length < 2) return null;
  return (
    <nav className="strip" aria-label="Chọn sản phẩm">
      {products.map((p) => (
        <a key={p.slug} {...linkTo(productPath(p.slug))} className={p.slug === current ? 'on' : ''} aria-current={p.slug === current ? 'page' : undefined}>
          {p.image && <img {...pic(p.image, '46px')} alt="" loading="lazy" />}
          <span>
            <b>{p.name}</b>
            <small>{money(p.price)}</small>
          </span>
        </a>
      ))}
    </nav>
  );
}

export function OtherProducts({ products, current }) {
  // Sản phẩm đang xem đứng đầu, rồi tới các sản phẩm khác
  const all = [...products.filter((p) => p.slug === current), ...products.filter((p) => p.slug !== current)];
  if (all.length < 2) return null;
  return (
    <section className="block others">
      <div className="heading">
        <span>XEM THÊM</span>
        <h2>Sản phẩm của shop</h2>
      </div>
      <div className="product-grid">
        {all.map((p) => (
          <a key={p.slug} {...linkTo(productPath(p.slug))} className={`card product-card${p.slug === current ? ' current' : ''}`} aria-current={p.slug === current ? 'page' : undefined}>
            {p.slug === current && <em className="pc-now">Đang xem</em>}
            {p.originalPrice > p.price && <em className="pc-off">-{Math.round((1 - p.price / p.originalPrice) * 100)}%</em>}
            {p.image && <img {...pic(p.image, '(min-width: 960px) 240px, 50vw')} alt={p.name} loading="lazy" />}
            <b>{p.name}</b>
            <span className="product-price">
              <strong>{money(p.price)}</strong>
              {p.originalPrice > p.price && <s>{money(p.originalPrice)}</s>}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
