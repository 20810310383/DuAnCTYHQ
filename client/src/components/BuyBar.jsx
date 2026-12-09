import { useEffect, useState } from 'react';
import { money, scrollToOrder, telHref } from '../utils.js';

// Thanh mua hàng dính đáy màn hình, tự ẩn khi khách đang ở form đặt hàng
export default function BuyBar({ product }) {
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      setHidden(visible.size > 0);
    }, { rootMargin: '0px 0px -25% 0px' });
    observer.observe(document.getElementById('dat-hang'));
    observer.observe(document.querySelector('.footer'));
    // Trên máy tính, ẩn thêm khi nút mua ở phần đầu còn trên màn hình (xem .at-top trong CSS)
    const heroObserver = new IntersectionObserver(([e]) => setAtTop(e.isIntersecting));
    heroObserver.observe(document.querySelector('.hero .cta'));
    return () => {
      observer.disconnect();
      heroObserver.disconnect();
    };
  }, []);

  return (
    <div className={`buybar${hidden ? ' hidden' : ''}${atTop ? ' at-top' : ''}`} aria-hidden={hidden}>
      <a href={telHref(product.contact?.phone)} className="call" aria-label="Gọi đặt hàng">📞</a>
      <div className="buy-price">
        <b>{money(product.price)}</b>
        {product.originalPrice > product.price && <s>{money(product.originalPrice)}</s>}
      </div>
      <button type="button" className="cta" onClick={scrollToOrder}>MUA NGAY</button>
    </div>
  );
}
