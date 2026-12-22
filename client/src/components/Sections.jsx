import { Fragment, useState } from 'react';
import { mediaType } from '../../../shared/media.js';
import { VideoRow } from './AutoVideo.jsx';
import Lightbox from './Lightbox.jsx';
import { Photo } from './Media.jsx';
import PhotoCarousel from './PhotoCarousel.jsx';
import { money, scrollToOrder, telHref } from '../utils.js';
import { pic } from './pic.js';

// Mọi nội dung lấy từ dữ liệu sản phẩm (sửa ở /admin); mục nào để trống thì không hiện.
export function Heading({ heading }) {
  if (!heading?.kicker && !heading?.title) return null;
  return (
    <div className="heading">
      {heading.kicker && <span>{heading.kicker}</span>}
      {heading.title && <h2>{heading.title}</h2>}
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
        <img {...pic(image)} loading="lazy" alt={title || text || ''} draggable="false" onLoad={(e) => setRatio(e.target.naturalWidth / e.target.naturalHeight || 2)} />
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
              {image ? <img {...pic(image, '80px')} alt={title || ''} loading="lazy" /> : <i aria-hidden="true">{icon}</i>}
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

// Ảnh/video trải nghiệm thực tế (đặt trước phần so sánh thật/giả)
export function Experience({ product }) {
  const { detailPhotos = [], workshopPhotos = [], name } = product;
  if (!detailPhotos.length && !workshopPhotos.length) return null;
  return (
    <section className="block light" id="trai-nghiem">
      {(
        <Heading heading={(product.galleryHeading?.kicker || product.galleryHeading?.title) ? product.galleryHeading : { kicker: 'TRẢI NGHIỆM THỰC TẾ', title: 'Người dùng thật, chia sẻ thật' }} />
      )}
      {[[detailPhotos, false], [workshopPhotos, true]].map(([list, pair], k) => {
        const pics = list.filter((p) => mediaType(p.src) === 'image');
        const clips = list.filter((p) => mediaType(p.src) !== 'image');
        return (
          <Fragment key={k}>
            {pics.length > 0 && <PhotoCarousel items={pics} name={name} pair={pair} />}
            {clips.length > 0 && (
              <VideoRow clips={clips} name={name} />
            )}
          </Fragment>
        );
      })}
    </section>
  );
}

export function Description({ product }) {
  const { detailImage, specs = [], blocks = [], name } = product;
  if (!detailImage && !specs.length && !blocks.length) return null;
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

const CHECK_ICON = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6';

export function Warranty({ product }) {
  if (product.policyImage) {
    return (
      <section className="block light warranty" id="bao-hanh">
        <Heading heading={product.policyHeading} />
        <Photo src={product.policyImage} alt={`Chính sách đổi trả, bảo hành ${product.name}`} />
      </section>
    );
  }
  return null;
}

// Ảnh thẻ bảo hành ở cuối trang, chạm vào để xem lớn
export function WarrantyCard({ product }) {
  const [index, setIndex] = useState(null);
  const src = product.warrantyCard;
  if (!src) return null;
  const alt = `Thẻ bảo hành ${product.name}`;
  return (
    <section className="block warranty-card" id="the-bao-hanh">
      <Heading heading={{ kicker: 'CAM KẾT TỪ SHOP', title: 'THẺ BẢO HÀNH' }} />
      <button type="button" className="wc-frame" aria-label="Xem lớn thẻ bảo hành" onClick={() => setIndex(0)}>
        <img {...pic(src, '(min-width: 960px) 280px, 50vw')} alt={alt} loading="lazy" />
      </button>
      <p className="wc-hint">Chạm vào thẻ để xem lớn</p>
      <Lightbox images={[{ src, alt }]} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />
    </section>
  );
}

const FOOTER_LINKS = [
  ['danh-gia', 'Đánh giá'],
  ['uu-dai', 'Ưu đãi mua nhiều'],
  ['chi-tiet', 'Chi tiết sản phẩm'],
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
      <div className="footer-inner footer-cols">
        <div className="footer-brand">
          <div className="logo">{contact.shopName || 'KALAMITA'}</div>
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
            <li><a href="#dat-hang">Đặt hàng</a></li>
            <li><a href="https://www.kalamita.vn/chinhsachbaomat" target="_blank" rel="noreferrer">Chính sách bảo mật</a></li>
            <li><a href="#chon-size">Hướng dẫn chọn size</a></li>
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
        <span>© {new Date().getFullYear()} {contact.shopName || 'KALAMITA'}. Bảo lưu mọi quyền.</span>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Về đầu trang ↑</a>
      </div>
    </footer>
  );
}
