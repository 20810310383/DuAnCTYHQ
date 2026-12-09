import { Fragment, useState } from 'react';
import { mediaType } from '../../../shared/media.js';
import AutoVideo from './AutoVideo.jsx';
import { Photo } from './Media.jsx';
import PhotoCarousel from './PhotoCarousel.jsx';
import { money, scrollToOrder, telHref } from '../utils.js';

// Mọi nội dung lấy từ dữ liệu sản phẩm (sửa ở /admin); mục nào để trống thì không hiện.
export function Heading({ heading }) {
  if (!heading?.kicker && !heading?.title) return null;
  return (
    <div className="heading">
      <span>{heading.kicker}</span>
      <h2>{heading.title}</h2>
    </div>
  );
}

// 4 ô một hàng; trong hàng, mỗi ô rộng theo tỉ lệ ảnh nên cao bằng nhau mà không cắt ảnh.
// Điện thoại tách mỗi hàng thành 2 cặp.
const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

function TrustItem({ icon, image, title, text }) {
  const [ratio, setRatio] = useState(2);
  // Chạm trên điện thoại: thẻ nhún xuống và có vệt sáng quét qua (máy tính dùng hover)
  const [tapped, setTapped] = useState(false);
  return (
    <div
      className={`trust-item${tapped ? ' tapped' : ''}`}
      style={{ '--r': ratio }}
      onPointerDown={() => setTapped(true)}
      onAnimationEnd={() => setTapped(false)}
    >
      {image ? (
        // Có ảnh thì chỉ hiện ảnh; tiêu đề dùng làm mô tả ảnh
        <img src={image} alt={title || text || ''} draggable="false" onLoad={(e) => setRatio(e.target.naturalWidth / e.target.naturalHeight || 2)} />
      ) : (
        <div className="trust-text">
          <i aria-hidden="true">{icon}</i>
          <b>{title}</b>
          <span>{text}</span>
        </div>
      )}
    </div>
  );
}

export function TrustGrid({ product }) {
  if (!product.trust?.length) return null;
  return (
    <section className="trust">
      {chunk(product.trust, 4).map((row, r) => (
        <div key={r} className="trust-row">
          {chunk(row, 2).map((pair, p) => (
            <div key={p} className="trust-pair">
              {pair.map((item, i) => <TrustItem key={`${item.image}-${i}`} {...item} />)}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

export function Pricing({ product, onPick }) {
  // Số tiền tiết kiệm tính so với mua lẻ từng đôi (gói 1), không tính phí ship
  const single = product.tiers.find((t) => t.qty === 1)?.total ?? 0;
  return (
    <section className="block deals" id="uu-dai">
      <Heading heading={product.priceHeading} />
      <div className="tiers">
        {product.tiers.map((t) => {
          const saving = single * t.qty - t.total;
          return (
            <button type="button" key={t.qty} className={`tier${t.best ? ' best' : ''}`} onClick={() => onPick(t.qty)}>
              {t.best && <span className="badge">★ BÁN CHẠY NHẤT</span>}
              <span className="tier-info">
                <b>{t.qty} {product.unit}</b>
                <small>{t.note}</small>
              </span>
              <span className="tier-price">
                <strong>{money(t.total)}</strong>
                {saving > 0 && <em>Tiết kiệm {money(saving)}</em>}
              </span>
              <span className="tier-pick" aria-hidden="true">Chọn gói này</span>
            </button>
          );
        })}
      </div>
      <p className="hint">Chọn gói muốn mua để đặt hàng</p>
    </section>
  );
}

export function Features({ product }) {
  if (!product.features?.length) return null;
  return (
    <section className="block features">
      <Heading heading={product.featuresHeading} />
      <div className="feature-grid">
        {product.features.map(({ icon, image, title, text }, i) => (
          <article key={i} className="feature">
            <div className="feature-media">
              {image ? <img src={image} alt={title || ''} loading="lazy" /> : <i aria-hidden="true">{icon}</i>}
              <em aria-hidden="true">{String(i + 1).padStart(2, '0')}</em>
            </div>
            <div className="feature-body">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Description({ product }) {
  const { detailImage, specs = [], detailPhotos = [], workshopPhotos = [], blocks = [], name } = product;
  if (!detailImage && !specs.length && !detailPhotos.length && !workshopPhotos.length && !blocks.length) return null;
  return (
    <section className="block light" id="chi-tiet">
      <Heading heading={product.detailHeading} />
      {(detailImage || specs.length > 0) && (
        <div className={detailImage && specs.length ? 'detail-top' : 'narrow'}>
          {detailImage && <Photo src={detailImage} alt={`Chi tiết ${name}`} />}
          {specs.length > 0 && (
            <ul className="specs">
              {specs.map((s, i) => (
                <li key={i}>
                  <i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i>
                  <div>
                    {s.title && <b>{s.title}</b>}
                    {s.text && <p>{s.text}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {[[detailPhotos, false], [workshopPhotos, true]].map(([list, pair], k) => {
        const pics = list.filter((p) => mediaType(p.src) === 'image');
        const clips = list.filter((p) => mediaType(p.src) !== 'image');
        return (
          <Fragment key={k}>
            {pics.length > 0 && <PhotoCarousel items={pics} name={name} pair={pair} />}
            {clips.length > 0 && (
              <div className="avideos">
                {clips.map((v, i) => <AutoVideo key={`${v.src}-${i}`} src={v.src} alt={v.caption || name} />)}
              </div>
            )}
          </Fragment>
        );
      })}
      {blocks.map((b, i) => (
        <article key={i} className="story">
          {b.title && <h3>{b.title}</h3>}
          {b.text && <p>{b.text}</p>}
          {b.src && <Photo src={b.src} alt={b.caption || b.title || name} caption={b.caption} />}
        </article>
      ))}
      <button type="button" className="cta" onClick={scrollToOrder}>MUA NGAY GIÁ ƯU ĐÃI</button>
    </section>
  );
}

export function SizeGuide({ product }) {
  if (!product.sizeImage) return null;
  return (
    <section className="block size-guide" id="chon-size">
      <Heading heading={product.sizeHeading} />
      <Photo src={product.sizeImage} alt={`Bảng chọn size ${product.name}`} />
    </section>
  );
}

// Biểu tượng nét mảnh, chọn theo chữ trong tiêu đề chính sách; không khớp thì dùng dấu tích
const POLICY_ICONS = [
  [/bảo hành/i, 'M12 3l7 3v5c0 4.600-3 8.200-7 10-4-1.800-7-5.400-7-10V6l7-3zM9 12l2 2 4-4'],
  [/đổi|trả|hoàn/i, 'M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5'],
  [/kiểm/i, 'M3 8l9-5 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8'],
  [/giao|ship|vận chuyển/i, 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
];
const CHECK_ICON = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6';

export function Warranty({ product }) {
  if (!product.policies?.length) return null;
  return (
    <section className="block light warranty" id="bao-hanh">
      <Heading heading={product.policyHeading} />
      <ul className="policies">
        {product.policies.map(({ title, text }, i) => (
          <li key={i} className="policy">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={POLICY_ICONS.find(([re]) => re.test(title || ''))?.[1] ?? CHECK_ICON} />
            </svg>
            <div>
              <h3>{title}</h3>
              {text && <p>{text}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FOOTER_LINKS = [
  ['uu-dai', 'Ưu đãi mua nhiều'],
  ['chi-tiet', 'Chi tiết sản phẩm'],
  ['chon-size', 'Hướng dẫn chọn size'],
  ['danh-gia', 'Đánh giá'],
  ['dat-hang', 'Đặt hàng'],
];

const ICONS = {
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  pin: 'M12 21s7-6.1 7-11a7 7 0 0 0-14 0c0 4.9 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
};

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function Footer({ product }) {
  const contact = product.contact ?? {};
  const rows = [
    ['phone', 'Hotline', contact.phone, contact.phone && telHref(contact.phone)],
    ['mail', 'Email', contact.email, contact.email && `mailto:${contact.email}`],
    ['pin', 'Địa chỉ', contact.address],
    ['clock', 'Giờ làm việc', contact.hours],
  ].filter(([, , value]) => value);

  return (
    <footer className="footer">
      <div className="footer-inner footer-help">
        <div>
          <b>Cần tư vấn chọn size, chọn màu?</b>
          {contact.hours && <span>Hỗ trợ {contact.hours}</span>}
        </div>
        <div className="footer-actions">
          {contact.phone && (
            <a className="footer-btn" href={telHref(contact.phone)}>
              <Icon d={ICONS.phone} />
              {contact.phone}
            </a>
          )}
          <button type="button" className="footer-btn primary" onClick={scrollToOrder}>Đặt hàng ngay</button>
        </div>
      </div>

      <div className="footer-inner footer-cols">
        <div className="footer-brand">
          <div className="logo">KALAMITA</div>
          {contact.slogan && <p className="footer-slogan">{contact.slogan}</p>}
          <ul className="footer-points">
            {product.orderPoints?.map((point, i) => (
              <li key={i}>
                <Icon d={CHECK_ICON} />
                {point.text}
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Khám phá">
          <h3>Khám phá</h3>
          <ul className="footer-links">
            {FOOTER_LINKS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
          </ul>
        </nav>

        <nav aria-label="Chính sách">
          <h3>Chính sách</h3>
          <ul className="footer-links">
            {product.policies?.map((p, i) => <li key={i}><a href="#bao-hanh">{p.title}</a></li>)}
            <li><a href="https://www.kalamita.vn/chinhsachbaomat" target="_blank" rel="noreferrer">Chính sách bảo mật</a></li>
          </ul>
        </nav>

        <div className="footer-contact">
          <h3>Liên hệ</h3>
          <ul>
            {rows.map(([icon, label, value, href]) => (
              <li key={icon}>
                <Icon d={ICONS[icon]} />
                <div>
                  <small>{label}</small>
                  {href ? <a href={href}>{value}</a> : <span>{value}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="footer-inner footer-bottom">
        <span>© {new Date().getFullYear()} KALAMITA. Bảo lưu mọi quyền.</span>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Về đầu trang ↑</a>
      </div>
    </footer>
  );
}
