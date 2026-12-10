import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { linkTo, productPath } from '../router.js';
import { money } from '../utils.js';

// Cuộn tới mục: ngăn kéo đang khoá cuộn trang và ảnh tải muộn làm lệch vị trí,
// nên cuộn xong thì kiểm tra lại và chỉnh cho đúng ngay lần bấm đầu
function goToSection(e, href, afterClose) {
  e.preventDefault();
  afterClose?.();
  const el = document.querySelector(href);
  if (!el) return;
  const off = () => parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const fix = (behavior) => {
    if (Math.abs(el.getBoundingClientRect().top - off()) > 3) el.scrollIntoView({ behavior, block: 'start' });
  };
  // đợi ngăn kéo gỡ khoá cuộn (body overflow) rồi mới cuộn
  setTimeout(() => {
    fix('smooth');
    [500, 900, 1400].forEach((t) => setTimeout(() => fix('instant'), t));
  }, 60);
}

// Menu trên header: máy tính có "Sản phẩm" xổ xuống, điện thoại có nút ☰ mở ngăn kéo
export default function SiteMenu({ product, products }) {
  const [drop, setDrop] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const dropRef = useRef(null);

  const sections = [
    ['#uu-dai', 'Ưu đãi'],
    ['#chi-tiet', 'Chi tiết'],
    product.sizeImage && ['#chon-size', 'Chọn size'],
    product.policyImage && ['#bao-hanh', 'Bảo hành'],
    product.warrantyCard && ['#the-bao-hanh', 'Thẻ bảo hành'],
    ['#danh-gia', 'Đánh giá'],
  ].filter(Boolean);

  useEffect(() => {
    if (!drop && !drawer) return undefined;
    const close = () => {
      setDrop(false);
      setDrawer(false);
    };
    const onKey = (e) => e.key === 'Escape' && close();
    const onDown = (e) => drop && !dropRef.current?.contains(e.target) && setDrop(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      document.body.style.overflow = '';
    };
  }, [drop, drawer]);

  const items = products.map((p) => {
    const link = linkTo(productPath(p.slug));
    return (
      <a
        key={p.slug}
        className={`menu-product${p.slug === product.slug ? ' on' : ''}`}
        href={link.href}
        onClick={(e) => {
          setDrop(false);
          setDrawer(false);
          link.onClick(e);
        }}
      >
        {p.image && <img src={p.image} alt="" loading="lazy" />}
        <span>
          <b>{p.name}</b>
          <small>{money(p.price)}</small>
        </span>
      </a>
    );
  });

  return (
    <>
      <button type="button" className="burger" aria-label="Mở menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
        <span /><span /><span />
      </button>

      <nav className="nav">
        {items.length > 0 && (
          <div className="drop" ref={dropRef}>
            <button type="button" aria-expanded={drop} onClick={() => setDrop(!drop)}>Sản phẩm ▾</button>
            {drop && <div className="drop-list">{items}</div>}
          </div>
        )}
        {sections.map(([href, label]) => <a key={href} href={href} onClick={(e) => goToSection(e, href)}>{label}</a>)}
      </nav>

      {/* Gắn thẳng vào body để ngăn kéo nằm trên thanh mua ở đáy màn hình */}
      {drawer && createPortal(
        <div className="drawer-back" onClick={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="drawer-head">
              <b className="logo">KALAMITA</b>
              <button type="button" aria-label="Đóng menu" onClick={() => setDrawer(false)}>✕</button>
            </div>
            {items.length > 0 && (
              <details open>
                <summary>Sản phẩm</summary>
                {items}
              </details>
            )}
            {sections.map(([href, label]) => <a key={href} className="drawer-link" href={href} onClick={(e) => goToSection(e, href, () => setDrawer(false))}>{label}</a>)}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
