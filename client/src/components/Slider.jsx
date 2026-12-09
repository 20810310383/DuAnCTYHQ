import { useEffect, useRef, useState } from 'react';
import Media from './Media.jsx';
import Lightbox from './Lightbox.jsx';
import { mediaType } from '../../../shared/media.js';

// Ảnh xếp chồng lên nhau và mờ dần sang nhau; chuyển bằng mũi tên, vuốt ngang hoặc tự chạy.
export default function Slider({ slides }) {
  const track = useRef(null);
  const touchX = useRef(null);
  const [paused, setPaused] = useState(false);
  const [current, setIndex] = useState(0);
  const index = current < slides.length ? current : 0;
  const [zoom, setZoom] = useState(null);
  // Chỉ phóng to được ảnh; slide video dùng nút toàn màn hình của trình phát
  const photos = slides.filter((s) => mediaType(s.src) === 'image');
  const playing = slides.length > 0 && mediaType(slides[index]?.src) !== 'image';

  const go = (i) => {
    track.current.querySelectorAll('video').forEach((v) => v.pause());
    setIndex((i + slides.length) % slides.length);
  };

  // Tự chuyển sau 3,5 giây; tạm dừng khi khách đang chạm, rê chuột vào ảnh hoặc đang ở slide video
  useEffect(() => {
    if (paused || playing || zoom !== null || slides.length < 2) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) go(index + 1);
    }, 3500);
    return () => clearInterval(id);
  }, [index, paused, playing, zoom, slides.length]);

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchX.current;
    setPaused(false);
    if (slides.length > 1 && Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  };

  const enlarge = (slide) => {
    setPaused(false);
    setZoom(photos.indexOf(slide));
  };
  // Đóng khung xem thì slider đứng đúng ở ảnh vừa xem
  const closeZoom = () => {
    if (zoom !== null && photos[zoom]) setIndex(slides.indexOf(photos[zoom]));
    setZoom(null);
  };

  return (
    <div className="slider">
      <div
        className="track"
        ref={track}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => setPaused(false)}
      >
        {slides.map((s, i) => (
          <figure
            key={`${s.src}-${i}`}
            className={`slide${i === index ? ' active' : ''}${mediaType(s.src) === 'image' ? ' zoomable' : ''}`}
            aria-hidden={i !== index}
            onClick={mediaType(s.src) === 'image' ? () => enlarge(s) : undefined}
          >
            <Media src={s.src} alt={s.title} className={s.fit} eager={i < 2} />
            {mediaType(s.src) === 'image' && (s.title || s.text) && (
              <figcaption>
                <b>{s.title}</b>
                <span>{s.text}</span>
              </figcaption>
            )}
            {mediaType(s.src) === 'image' && (
              <button type="button" className="slide-zoom" aria-label="Phóng to ảnh">
                <svg viewBox="0 0 24 24"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4M11 8v6M8 11h6" /></svg>
              </button>
            )}
          </figure>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" className="arrow prev" aria-label="Ảnh trước" onClick={() => go(index - 1)}>‹</button>
          <button type="button" className="arrow next" aria-label="Ảnh sau" onClick={() => go(index + 1)}>›</button>
          <span className="counter">{index + 1}/{slides.length}</span>
        </>
      )}
      <Lightbox images={photos.map((s) => ({ src: s.src, alt: s.title }))} index={zoom} onIndex={setZoom} onClose={closeZoom} />
    </div>
  );
}
