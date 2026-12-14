import { useEffect, useRef, useState } from 'react';
import { Heading } from './Sections.jsx';
import Lightbox from './Lightbox.jsx';
import { scrollToOrder } from '../utils.js';
import { pic } from './pic.js';

const Yes = () => (
  <i className="cmp-mark yes" aria-label="Ưu điểm" role="img">
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </i>
);
const No = () => (
  <i className="cmp-mark no" aria-label="Nhược điểm" role="img">
    <svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" /></svg>
  </i>
);

// Ảnh minh họa trong bảng, chạm để xem lớn
const Shot = ({ src, alt, onOpen }) => (
  <button type="button" className="cmp-shot" aria-label={`Xem lớn: ${alt}`} onClick={() => onOpen(src)}>
    <img {...pic(src, '(min-width: 960px) 280px, 50vw')} alt={alt} loading="lazy" />
  </button>
);

// Bảng so sánh hàng thật với hàng giả: mỗi tiêu chí một hàng, hiện dần khi cuộn tới
export default function Compare({ product }) {
  const table = useRef(null);
  const rows = product.comparisons ?? [];
  const [zoom, setZoom] = useState(null);

  const { compareUs: us, compareThem: them, compareUsImage: usImage, compareThemImage: themImage } = product;
  // Mọi ảnh trong bảng, theo đúng thứ tự hiển thị, để lướt qua lại khi xem lớn
  const shots = [
    { src: usImage, alt: us },
    { src: themImage, alt: them },
    ...rows.flatMap((row) => [
      { src: row.usImage, alt: `${row.title} – ${us}` },
      { src: row.themImage, alt: `${row.title} – ${them}` },
    ]),
  ].filter((shot) => shot.src);
  const open = (src) => setZoom(shots.findIndex((shot) => shot.src === src));

  useEffect(() => {
    if (!table.current) return undefined;
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        seen.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    table.current.querySelectorAll('.cmp-row:not(.in)').forEach((row) => seen.observe(row));
    return () => seen.disconnect();
  }, [rows.length]);

  if (!rows.length) return null;

  return (
    <section className="block compare">
      <Heading heading={product.compareHeading} />
      <div className="cmp-table" role="table" ref={table}>
        <div className="cmp-head" role="row">
          <span className="cmp-corner" role="columnheader">Tiêu chí</span>
          <b className="cmp-us" role="columnheader">
            {usImage && <Shot src={usImage} alt={us} onOpen={open} />}
            {/* <small>Hàng thật</small> */}
            {product.compareUs}
          </b>
          <b className="cmp-them" role="columnheader">
            {themImage && <Shot src={themImage} alt={them} onOpen={open} />}
            {/* <small>Cần tránh</small> */}
            {product.compareThem}
          </b>
        </div>
        {rows.map((row, i) => (
          <div className="cmp-row" role="row" key={i}>
            <h3 role="rowheader">{row.title}</h3>
            <div className="cmp-cell cmp-us" role="cell">
              {row.usImage && <Shot src={row.usImage} alt={`${row.title} – ${us}`} onOpen={open} />}
              <Yes />
              {row.us && <p>{row.us}</p>}
            </div>
            <div className="cmp-cell cmp-them" role="cell">
              {row.themImage && <Shot src={row.themImage} alt={`${row.title} – ${them}`} onOpen={open} />}
              <No />
              {row.them && <p>{row.them}</p>}
            </div>
          </div>
        ))}
      </div>
      {product.compareNote && <p className="cmp-note">{product.compareNote}</p>}
      <button type="button" className="cmp-cta" onClick={scrollToOrder}>Đặt hàng, kiểm tra khi nhận</button>
      <Lightbox images={shots} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} />
    </section>
  );
}
