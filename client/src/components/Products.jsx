import { linkTo, productPath } from '../router.js';
import { money } from '../utils.js';

// Dải chọn nhanh SKU ở đầu trang, chỉ hiện khi có từ 2 sản phẩm
export function ProductStrip({ products, current }) {
  if (products.length < 2) return null;
  return (
    <nav className="strip" aria-label="Chọn sản phẩm">
      {products.map((p) => (
        <a key={p.slug} {...linkTo(productPath(p.slug))} className={p.slug === current ? 'on' : ''} aria-current={p.slug === current ? 'page' : undefined}>
          {p.image && <img src={p.image} alt="" />}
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
  const others = products.filter((p) => p.slug !== current);
  if (!others.length) return null;
  return (
    <section className="block others">
      <div className="heading">
        <span>XEM THÊM</span>
        <h2>Sản phẩm khác</h2>
      </div>
      <div className="product-grid">
        {others.map((p) => (
          <a key={p.slug} {...linkTo(productPath(p.slug))} className="card product-card">
            {p.image && <img src={p.image} alt={p.name} loading="lazy" />}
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
