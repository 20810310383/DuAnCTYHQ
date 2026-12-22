import { Fragment, useEffect, useState } from 'react';
import { linkTo } from '../router.js';
import SiteMenu from './SiteMenu.jsx';

const DAY = 86400000;
const VN_OFFSET = 7 * 3600000;

function timeLeft(endsAt) {
  const now = Date.now();
  const end = endsAt ? Date.parse(endsAt) : Math.ceil((now + VN_OFFSET + 1) / DAY) * DAY - VN_OFFSET;
  return Math.max(0, Math.floor((end - now) / 1000));
}

const pad = (n) => String(n).padStart(2, '0');

// Tách theo từ (không tách chữ cái để giữ nguyên dấu tiếng Việt), mỗi từ trễ một nhịp
const wave = (text, from = 0) =>
  String(text || '').split(' ').filter(Boolean).map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <i className="promo-word" style={{ '--i': from + i }}>{word}</i>
    </Fragment>
  ));

export default function PromoBar({ product, products = [], onOrder }) {
  const [left, setLeft] = useState(() => timeLeft(product.promoEndsAt));

  useEffect(() => {
    const tick = () => setLeft(timeLeft(product.promoEndsAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [product.promoEndsAt]);

  const days = Math.floor(left / 86400);
  const units = [
    ...(days > 0 ? [[days, 'Ngày']] : []),
    [Math.floor(left / 3600) % 24, 'Giờ'],
    [Math.floor(left / 60) % 60, 'Phút'],
    [left % 60, 'Giây'],
  ];
  const ended = left === 0;

  return (
    <header className="topbar">
      <div className="promo">
        <div className="promo-text">
          <strong>
            <i className="promo-bolt" aria-hidden="true">⚡</i>
            {product.discountPercent > 0
              ? <>{wave('GIẢM')} <em className="promo-percent">{product.discountPercent}%</em> {!product.promoEndsAt && wave('HÔM NAY', 2)}</>
              : wave('ƯU ĐÃI')}
          </strong>
          <span>{wave(ended ? 'Ưu đãi đã kết thúc' : product.promoText, 4)}</span>
        </div>
        {!ended && (
          <div className="countdown" role="timer" aria-label="Thời gian ưu đãi còn lại">
            {units.map(([value, label]) => (
              <div key={label} className="unit">
                <b key={value}>{pad(value)}</b>
                <small>{label}</small>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="brandbar">
        <a className="logo" {...linkTo('/')} onClick={(e) => { linkTo('/').onClick(e); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{product.contact?.shopName || 'KALAMITA'}</a>
        <SiteMenu product={product} products={products} onOrder={onOrder} />
        <button type="button" className="pill-btn" onClick={onOrder}>Đặt hàng</button>
      </div>
    </header>
  );
}
