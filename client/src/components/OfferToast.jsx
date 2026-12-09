import { useEffect, useState } from 'react';
import { money } from '../utils.js';

// Nội dung lấy từ ô nhập trong trang quản trị; để trống thì ghép từ gói giá và chính sách của sản phẩm
function offers(product) {
  const rows = (list) => list ?? [];
  const own = rows(product.toasts).map((t) => t.text?.trim()).filter(Boolean);
  if (own.length) return own;
  const tiers = rows(product.tiers)
    .filter((t) => t.qty > 1 && t.total > 0)
    .map((t) => `Mua ${t.qty} ${product.unit || 'sản phẩm'} chỉ ${money(t.total)}${Number(t.shipping) === 0 ? ', miễn phí vận chuyển' : ''}`);
  const titles = [...rows(product.policies), ...rows(product.trust)].map((i) => i.title?.trim()).filter(Boolean);
  return [...new Set([...tiers, ...titles])];
}

// Khung ưu đãi góc dưới trái: 15 giây một lượt, mỗi lượt hiện 6 giây
export default function OfferToast({ product }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const messages = product.toastsHidden ? [] : offers(product);
  const active = messages.length > 0 && !closed;

  useEffect(() => {
    if (!active) return undefined;
    let timer;
    const show = () => {
      setOpen(true);
      timer = setTimeout(() => {
        setOpen(false);
        timer = setTimeout(() => {
          setIndex((i) => i + 1);
          show();
        }, 9000);
      }, 6000);
    };
    timer = setTimeout(show, 3000);
    return () => clearTimeout(timer);
  }, [active]);

  // Không che form khi khách đang đặt hàng
  useEffect(() => {
    const form = document.getElementById('dat-hang');
    if (!form) return undefined;
    const observer = new IntersectionObserver(([e]) => setOrdering(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  if (!active) return null;
  const shown = open && !ordering;
  const image = product.colors?.[0]?.image;

  return (
    <aside className={`offer-toast${shown ? ' show' : ''}`} aria-hidden={!shown}>
      {image ? <img src={image} alt="" /> : <i>🎁</i>}
      <div>
        <b>Ưu đãi cho bạn</b>
        <p>{messages[index % messages.length]}</p>
      </div>
      <button type="button" aria-label="Tắt thông báo ưu đãi" onClick={() => setClosed(true)}>×</button>
    </aside>
  );
}
