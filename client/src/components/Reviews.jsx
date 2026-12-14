import { useEffect, useRef, useState } from 'react';
import Media from './Media.jsx';
import Lightbox from './Lightbox.jsx';
import { mediaType } from '../../../shared/media.js';
import { Heading } from './Sections.jsx';
import { pic } from './pic.js';

// Khối đánh giá: điểm tổng, phân bố sao, danh sách phân trang.
// Chỉ hiện đúng dữ liệu shop nhập ở /admin; phân bố sao đếm từ các nhận xét đang đăng.
const PER_PAGE = 5;
// Ảnh khách chỉ hiện đúng 1 hàng (điện thoại 3 ô, máy tính 6 ô); ô cuối là "+N" gom phần còn lại
const WIDE = '(min-width: 960px)';
const number = (n) => Number(n).toLocaleString('vi-VN');
// Số sao của từng đánh giá (nhập trong trang quản trị), bỏ trống thì tính 5 sao.
const starsOf = (r) => Math.min(5, Math.max(1, Math.round(Number(r.stars) || 5)));
const photosOf = (r) => [r.photo1, r.photo2, r.photo3, r.photo4, r.photo5, r.photo6].filter(Boolean);
// Ảnh / video kèm nhận xét xếp 1 hàng 3 ô; nhiều hơn thì 2 ô đầu + ô "+N"
const PER_ROW = 3;
const dayOf = (date) => (/^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date.split('-').reverse().join('/') : '');
// Chữ cái đầu của tên gọi (từ cuối cùng trong họ tên tiếng Việt)
const initial = (name) => name.trim().split(/\s+/).pop().charAt(0).toUpperCase();

function Stars({ value }) {
  return (
    <span className="rv-stars" role="img" aria-label={`${value} trên 5 sao`}>
      <i style={{ width: `${(value / 5) * 100}%` }} />
    </span>
  );
}

// Danh sách số trang, rút gọn bằng dấu … khi nhiều trang
function pageList(page, total) {
  const keep = [...new Set([1, total, page - 1, page, page + 1])].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  return keep.flatMap((p, i) => (i && p - keep[i - 1] > 1 ? [`gap${p}`, p] : [p]));
}

function ReviewItem({ review, onZoom }) {
  const name = (review.name || '').trim();
  const meta = [dayOf(review.date), review.variant && `Phân loại: ${review.variant}`].filter(Boolean);
  const files = photosOf(review);
  const photos = files.filter((src) => mediaType(src) === 'image'); // chỉ ảnh mới phóng to được
  const [all, setAll] = useState(false);
  const ordered = [...files.filter((src) => !photos.includes(src)), ...photos]; // video đứng trước
  const visible = all || ordered.length <= PER_ROW ? ordered : ordered.slice(0, PER_ROW - 1);
  const hidden = ordered.slice(visible.length);
  return (
    <li className="rv-item">
      <span className="rv-avatar" aria-hidden="true">
        {review.avatar ? <img {...pic(review.avatar, '48px')} alt="" loading="lazy" /> : name ? initial(name) : <svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.600-6 8-6s8 2 8 6" /></svg>}
      </span>
      <div className="rv-body">
        <b>{name || 'Khách hàng đã mua'}</b>
        <Stars value={starsOf(review)} />
        {meta.length > 0 && <small>{meta.join('  ·  ')}</small>}
        <p>{review.text}</p>
        {files.length > 0 && (
          <div className="rv-photos">
            {visible.map((src) =>
              photos.includes(src) ? (
                <button type="button" key={src} onClick={() => onZoom(photos, photos.indexOf(src))} aria-label="Phóng to ảnh">
                  <img {...pic(src, '(min-width: 960px) 140px, 25vw')} alt={`Ảnh kèm nhận xét ${photos.indexOf(src) + 1}`} loading="lazy" />
                </button>
              ) : (
                <Media key={src} src={src} alt="Video kèm nhận xét" autoPlay />
              ),
            )}
            {hidden.length > 0 && (
              <button type="button" className="rv-more" onClick={() => setAll(true)} aria-label={`Xem thêm ${hidden.length} ảnh / video`}>
                {photos.includes(hidden[0]) && <img {...pic(hidden[0], '(min-width: 960px) 140px, 25vw')} alt="" loading="lazy" />}
                <span>+{hidden.length}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function Reviews({ product }) {
  const { reviewImages = [], reviews = [] } = product;
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState({ list: [], index: null });
  const [allPhotos, setAllPhotos] = useState(false);
  const top = useRef(null);
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  if (!reviewImages.length && !reviews.length) return null;

  const counts = [5, 4, 3, 2, 1].map((star) => [star, reviews.filter((r) => starsOf(r) === star).length]);
  const average = reviews.length ? reviews.reduce((sum, r) => sum + starsOf(r), 0) / reviews.length : 0;
  // Điểm tổng lấy theo số admin nhập, chưa nhập thì lấy trung bình các đánh giá
  const score = Number(String(product.rating || '').replace(',', '.')) || average;
  const hasDates = reviews.some((r) => dayOf(r.date));

  const shown = sort === 'newest' ? [...reviews].sort((a, b) => (b.date || '').localeCompare(a.date || '')) : reviews;
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const current = Math.min(page, pages);

  const go = (next) => {
    setPage(next);
    top.current?.scrollIntoView({ block: 'start' });
  };
  const open = (list, index) => setZoom({ list: list.map((src) => ({ src, alt: 'Ảnh khách hàng gửi' })), index });
  const customerPhotos = reviewImages.map((r) => r.src).filter((src) => mediaType(src) === 'image');

  const perRow = wide ? 6 : 3;
  const visible = allPhotos ? reviewImages : reviewImages.length <= perRow ? reviewImages : reviewImages.slice(0, perRow - 1);
  const hidden = reviewImages.slice(visible.length);
  const showMore = () => {
    // Trình phóng to chỉ xem được ảnh; nếu phần còn lại có video thì mở rộng lưới
    const first = hidden.findIndex((r) => mediaType(r.src) !== 'image');
    if (first >= 0) setAllPhotos(true);
    else open(customerPhotos, Math.max(0, customerPhotos.indexOf(hidden[0].src)));
  };

  return (
    <section className="block reviews" id="danh-gia">
      <Heading heading={product.reviewHeading} />

      {score > 0 && (
        <div className="rv-summary">
          <div className="rv-score">
            <strong>{score.toFixed(1)}<small>/5.0</small></strong>
            <Stars value={score} />
            <p>
              {product.reviewCount > 0 && <span><b>{number(product.reviewCount)}</b> đánh giá</span>}
              {product.soldCount > 0 && <span><b>{number(product.soldCount)}</b> đã bán</span>}
            </p>
          </div>
          {reviews.length > 0 && (
            <div className="rv-bars">
              {counts.map(([star, n]) => (
                <div key={star} className={n ? '' : 'none'}>
                  <span>{star} ★</span>
                  <i><i style={{ width: `${(n / reviews.length) * 100}%` }} /></i>

                  {/* <em>{number(n)}</em> */}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {reviewImages.length > 0 && (
          /* Bấm vào ảnh nào thì phóng to ảnh đó */
          <div className="gallery" onClick={(e) => e.target.tagName === 'IMG' && open(customerPhotos, Math.max(0, customerPhotos.indexOf(e.target.getAttribute('src'))))}>
            {visible.map((r, i) => <Media key={i} src={r.src} alt={`Ảnh khách hàng gửi ${i + 1}`} sizes="(min-width: 960px) 200px, 34vw" />)}
            {hidden.length > 0 && (
              <button type="button" className="gallery-more" onClick={showMore} aria-label={`Xem thêm ${hidden.length} ảnh`}>
                {mediaType(hidden[0].src) === 'image' && <img {...pic(hidden[0].src, '(min-width: 960px) 200px, 34vw')} alt="" loading="lazy" />}
                <span>+{hidden.length}</span>
              </button>
            )}
          </div>
      )}

      {reviews.length > 0 && (
        <div className="rv-panel" ref={top}>
          {hasDates && (
            <div className="rv-toolbar">
              <label className="rv-sort">
                Sắp xếp
                <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                  <option value="default">Nổi bật</option>
                  <option value="newest">Mới nhất</option>
                </select>
              </label>
            </div>
          )}

          <ul className="rv-list">
            {shown.slice((current - 1) * PER_PAGE, current * PER_PAGE).map((r, i) => (
              <ReviewItem key={`${sort}-${current}-${i}`} review={r} onZoom={open} />
            ))}
          </ul>

          {pages > 1 && (
            <nav className="rv-pages" aria-label="Phân trang đánh giá">
              <button type="button" disabled={current === 1} onClick={() => go(current - 1)} aria-label="Trang trước">‹</button>
              {pageList(current, pages).map((p) =>
                typeof p === 'number' ? (
                  <button type="button" key={p} className={p === current ? 'on' : ''} aria-current={p === current ? 'page' : undefined} onClick={() => go(p)}>{p}</button>
                ) : (
                  <span key={p}>…</span>
                ),
              )}
              <button type="button" disabled={current === pages} onClick={() => go(current + 1)} aria-label="Trang sau">›</button>
            </nav>
          )}
        </div>
      )}

      <Lightbox
        images={zoom.list}
        index={zoom.index}
        onIndex={(index) => setZoom((z) => ({ ...z, index }))}
        onClose={() => setZoom((z) => ({ ...z, index: null }))}
      />
    </section>
  );
}
