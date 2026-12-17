import { useEffect, useRef, useState } from 'react';
import { mediaType } from '../../../shared/media.js';
import AutoVideo from './AutoVideo.jsx';
import { Photo } from './Media.jsx';
import { Heading } from './Sections.jsx';
import { money } from '../utils.js';
import { pic } from './pic.js';

const Visual = ({ src, alt }) =>
  mediaType(src) === 'image' ? <Photo src={src} alt={alt} /> : <div className="avideos"><AutoVideo src={src} alt={alt} /></div>;

function goAddons() {
  const el = document.getElementById('addons') ?? document.getElementById('dat-hang');
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Giây còn lại: tới giờ kết thúc đã đặt, không đặt (hoặc đã qua) thì tới nửa đêm hôm nay
function secondsLeft(end) {
  const now = Date.now();
  let t = end ? new Date(end).getTime() : NaN;
  if (!(t > now)) { const d = new Date(); d.setHours(24, 0, 0, 0); t = d.getTime(); }
  return Math.max(0, Math.floor((t - now) / 1000));
}

// Khung FLASH SALE kiểu Shopee: nhãn + đếm ngược, giá, đã bán, tên sản phẩm
function FlashBar({ product }) {
  const [left, setLeft] = useState(() => secondsLeft(product.flashEnd));
  useEffect(() => {
    const id = setInterval(() => setLeft(secondsLeft(product.flashEnd)), 1000);
    return () => clearInterval(id);
  }, [product.flashEnd]);
  const two = (n) => String(n).padStart(2, '0');
  const parts = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];
  return (
    <div className="flash-bar">
      <div className="flash-head">
        <b className="flash-label">⚡ {product.flashLabel || 'FLASH SALE'}</b>
        <span className="flash-timer">
          <small>KẾT THÚC TRONG</small>
          {parts.map((p, i) => <i key={i}>{two(p)}</i>)}
        </span>
      </div>
      <div className="flash-body">
        <div className="flash-price">
          {product.flashPrice > 0 && <strong>{money(product.flashPrice)}</strong>}
          {product.flashOldPrice > 0 && <s>{money(product.flashOldPrice)}</s>}
          {product.flashSold && <span className="flash-sold">Đã bán {product.flashSold}</span>}
        </div>
        {product.flashTitle && <p className="flash-title">{product.flashTitle}</p>}
      </div>
    </div>
  );
}

// Slider ngang: vuốt/cuộn có snap, nút trước-sau
function OfferSlider({ items, name, variant = '' }) {
  const ref = useRef(null);
  const [cur, setCur] = useState(0);
  const many = items.length > 1;

  const go = (i) => {
    const el = ref.current;
    const card = el?.children[Math.max(0, Math.min(items.length - 1, i))];
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: 'smooth' });
  };

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, dist = Infinity;
    [...el.children].forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - el.offsetLeft + c.clientWidth / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    setCur(best);
  };

  return (
    <div className={`offer-slider ${variant}`}>
      <div className="offer-track" ref={ref} onScroll={onScroll}>
        {items.map((o, i) => (
          <article key={i} className="offer-card">
            {o.src && <div className="offer-media"><Visual src={o.src} alt={o.title || name} /></div>}
            <div className="offer-body">
              {o.tag && <span className="offer-tag">{o.tag}</span>}
              {o.title && <h3>{o.title}</h3>}
              {o.text && <p>{o.text}</p>}
            </div>
          </article>
        ))}
      </div>
      {many && (
        <>
          <button type="button" className="offer-nav prev" aria-label="Trước" disabled={cur === 0} onClick={() => go(cur - 1)}>‹</button>
          <button type="button" className="offer-nav next" aria-label="Sau" disabled={cur === items.length - 1} onClick={() => go(cur + 1)}>›</button>
        </>
      )}
    </div>
  );
}

// Khu quảng cáo / ưu đãi: banner, các thẻ khuyến mãi (ảnh hoặc video) và sản phẩm mua kèm
export default function Offers({ product }) {
  if (product.offerShow === false) return null;
  const items = product.offerItems ?? [];
  const isVideo = (o) => o.src && mediaType(o.src) !== 'image';
  const slides = items.filter((o) => !isVideo(o));
  const videos = items.filter(isVideo);
  const addons = product.offerAddons === false ? [] : (product.addons ?? []).filter((a) => a.enabled);
  const { offerHeading: heading, offerLead: lead, offerBanner: banner } = product;
  const flash = product.flashShow === true;
  if (!flash && !items.length && !addons.length && !banner && !lead && !heading?.title && !heading?.kicker) return null;

  return (
    <section className="block offers">
      <Heading heading={heading} />
      {lead && <p className="offers-lead">{lead}</p>}
      {banner && <div className="offers-banner"><Visual src={banner} alt={heading?.title || product.name} /></div>}

      {slides.length > 0 && <OfferSlider items={slides} name={product.name} />}
      {flash && <FlashBar product={product} />}
      {videos.length > 0 && (
        <div className="offers-videos">
          <h3>Video thực tế sản phẩm</h3>
          <OfferSlider items={videos} name={product.name} variant="vid" />
        </div>
      )}

      {addons.length > 0 && (
        <div className="offers-addons">
          <h3>{product.addonTitle || 'Mua kèm giá ưu đãi'}</h3>
          <div className="offers-addon-list">
            {addons.map((a) => (
              <button key={a.id} type="button" className="offers-addon" onClick={goAddons}>
                {a.image && (
                  <span className="oa-pic">
                    <img {...pic(a.image, '360px')} alt={a.label} loading="lazy" />
                    <i className="oa-ribbon">Mua kèm</i>
                  </span>
                )}
                <span className="oa-info">
                  <span className="oa-name">{a.label}</span>
                  <span className="oa-price">+{money(a.price)}</span>
                </span>
                <span className="oa-go">Chọn mua kèm</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
