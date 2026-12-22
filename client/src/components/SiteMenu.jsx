import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { linkTo, productPath } from '../router.js';
import { money } from '../utils.js';
import { pic } from './pic.js';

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

// Ngăn kéo chỉ hiện chừng này sản phẩm, còn lại bấm "Xem tất cả"; nhiều hơn thì thêm ô tìm kiếm
const PREVIEW = 4;
const SEARCH_FROM = 6;

// Bỏ dấu để gõ "dep da" vẫn tìm ra "Dép da"
const plain = (v) => String(v ?? '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '');

const ICONS = {
  '#uu-dai': 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 110-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 100-5C13 2 12 7 12 7z',
  '#chi-tiet': 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8',
  '#chon-size': 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2',
  '#bao-hanh': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  '#the-bao-hanh': 'M3 5h18v14H3zM3 10h18M7 15h4',
  '#danh-gia': 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
};

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

// Menu trên header: máy tính có "Sản phẩm" xổ xuống, điện thoại có nút ☰ mở ngăn kéo
export default function SiteMenu({ product, products, onOrder }) {
  const [drop, setDrop] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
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

  const productLink = (p) => {
    const link = linkTo(productPath(p.slug));
    const on = p.slug === product.slug;
    const off = p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
    return (
      <a
        key={p.slug}
        className={`menu-product${on ? ' on' : ''}`}
        href={link.href}
        aria-current={on ? 'page' : undefined}
        onClick={(e) => {
          setDrop(false);
          setDrawer(false);
          link.onClick(e);
          if (!on) window.scrollTo(0, 0);
        }}
      >
        {p.image && <img {...pic(p.image, '64px')} alt="" loading="lazy" />}
        <span>
          <b>{p.name}</b>
          <small>
            {money(p.price)}
            {off > 0 && <><s>{money(p.originalPrice)}</s><em>-{off}%</em></>}
          </small>
        </span>
      </a>
    );
  };

  // Trong ngăn kéo: sản phẩm đang xem luôn đứng đầu
  const ordered = [...products].sort((a, b) => (b.slug === product.slug) - (a.slug === product.slug));
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = words.length
    ? ordered.filter((p) => words.every((w) => plain(`${p.name} ${p.sku}`).includes(w)))
    : ordered;
  const shown = words.length || showAll ? found : found.slice(0, PREVIEW);

  const openDrawer = () => {
    setQuery('');
    setShowAll(false);
    setDrawer(true);
  };

  return (
    <>
      <button type="button" className="burger" aria-label="Mở menu" aria-expanded={drawer} onClick={openDrawer}>
        <span /><span /><span />
      </button>

      <nav className="nav">
        {products.length > 0 && (
          <div className="drop" ref={dropRef}>
            <button type="button" aria-expanded={drop} onClick={() => setDrop(!drop)}>Sản phẩm ▾</button>
            {drop && <div className="drop-list">{products.map(productLink)}</div>}
          </div>
        )}
        {sections.map(([href, label]) => <a key={href} href={href} onClick={(e) => goToSection(e, href)}>{label}</a>)}
      </nav>

      {/* Gắn thẳng vào body để ngăn kéo nằm trên thanh mua ở đáy màn hình */}
      {drawer && createPortal(
        <div className="drawer-back" onClick={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="drawer-head">
              <div>
                <b className="logo">{product.contact?.shopName || 'KALAMITA'}</b>
                <small>Chính hãng <svg className="verified" viewBox="0 0 24 24" role="img" aria-label="Đã xác thực"><path d="M12 1l2.7 2.1 3.4-.2 1 3.3 2.8 1.900-1.100 3.200 1.100 3.200-2.800 1.900-1 3.300-3.400-.2L12 23l-2.700-2.100-3.400.2-1-3.300-2.800-1.900 1.100-3.200-1.100-3.200 2.800-1.900 1-3.300 3.400.2z"/><path d="M7.500 12.300l3 3 6-6.300"/></svg></small>
              </div>
              <button type="button" aria-label="Đóng menu" onClick={() => setDrawer(false)}>✕</button>
            </div>

            <div className="drawer-body">
              {products.length > 0 && (
                <section>
                  <h3>Sản phẩm <i>{products.length}</i></h3>
                  {products.length >= SEARCH_FROM && (
                    <label className="drawer-search">
                      <Icon name="search" />
                      <input type="search" value={query} placeholder="Tìm sản phẩm..." aria-label="Tìm sản phẩm" onChange={(e) => setQuery(e.target.value)} />
                    </label>
                  )}
                  {shown.map(productLink)}
                  {shown.length === 0 && <p className="drawer-empty">Không tìm thấy sản phẩm phù hợp.</p>}
                  {!words.length && found.length > PREVIEW && (
                    <button type="button" className="drawer-more" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                      {showAll ? 'Thu gọn ▴' : `Xem tất cả ${found.length} sản phẩm ▾`}
                    </button>
                  )}
                </section>
              )}

              <section>
                <h3>Khám phá</h3>
                <div className="drawer-grid">
                  {sections.map(([href, label]) => (
                    <a key={href} href={href} onClick={(e) => goToSection(e, href, () => setDrawer(false))}>
                      <Icon name={href} />
                      {label}
                    </a>
                  ))}
                </div>
              </section>
            </div>

            <div className="drawer-foot">
              <button type="button" onClick={() => { setDrawer(false); onOrder(); }}>Đặt hàng ngay</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
