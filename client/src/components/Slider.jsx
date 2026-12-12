import { useEffect, useRef, useState } from 'react';
import Media from './Media.jsx';
import Lightbox from './Lightbox.jsx';
import { mediaType } from '../../../shared/media.js';

// Điện thoại: vuốt dọc dùng cuộn gốc của trình duyệt (có quán tính, tự khớp vào từng ảnh) nên mượt, không giật;
// hết ảnh đầu / cuối thì vuốt tiếp sẽ cuộn trang. Vuốt ngang cũng chuyển ảnh. Máy dùng chuột bấm chấm bên phải.
export default function Slider({ slides }) {
  const track = useRef(null);
  const touch = useRef(null);
  const strip = useRef(null);
  const [paused, setPaused] = useState(false);
  const [current, setIndex] = useState(0);
  const index = current < slides.length ? current : 0;
  const [zoom, setZoom] = useState(null);
  // Chỉ phóng to được ảnh; slide video dùng nút toàn màn hình của trình phát
  const photos = slides.filter((s) => mediaType(s.src) === 'image');
  const playing = slides.length > 0 && mediaType(slides[index]?.src) !== 'image';

  // Chỉ cuộn khung ảnh, không đụng tới vị trí cuộn của trang
  const go = (i) => {
    const box = track.current;
    const next = (i + slides.length) % slides.length;
    // Nhảy xa (vd từ ảnh cuối về ảnh đầu) thì mờ dần, tránh cuộn vù qua cả loạt ảnh
    const far = Math.abs(next - index) > 1;
    box.scrollTo({ top: next * box.clientHeight, behavior: far ? 'instant' : 'smooth' });
    if (far) box.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 600, easing: 'ease' });
  };

  const onScroll = () => {
    const box = track.current;
    if (box.clientHeight) setIndex(Math.round(box.scrollTop / box.clientHeight));
  };

  // Ảnh nhỏ đang chọn luôn nằm giữa dải (chỉ cuộn dải, không cuộn trang)
  useEffect(() => {
    const box = strip.current;
    const el = box?.children[index];
    if (el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [index]);

  // Rời slide video thì dừng video đó
  useEffect(() => {
    track.current.querySelectorAll('.slide:not(.active) video').forEach((v) => v.pause());
  }, [index]);

  // Tự chuyển sau 4 giây; tạm dừng khi khách đang chạm, rê chuột vào ảnh hoặc đang ở slide video
  useEffect(() => {
    if (paused || playing || zoom !== null || slides.length < 2) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) go(index + 1);
    }, 4000);
    return () => clearInterval(id);
  }, [index, paused, playing, zoom, slides.length]);

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    setPaused(false);
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    // Vuốt dọc đã có trình duyệt lo; ở đây chỉ bắt vuốt ngang
    if (slides.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(index + (dx < 0 ? 1 : -1));
  };

  const enlarge = (slide) => {
    setPaused(false);
    setZoom(photos.indexOf(slide));
  };
  // Đóng khung xem thì slider đứng đúng ở ảnh vừa xem
  const closeZoom = () => {
    if (zoom !== null && photos[zoom]) {
      const box = track.current;
      box.scrollTo({ top: slides.indexOf(photos[zoom]) * box.clientHeight, behavior: 'instant' });
    }
    setZoom(null);
  };

  return (
    <div className="slider">
      <div
        className="frame"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      >
        <div
          className="track"
          ref={track}
          onScroll={onScroll}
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
              {/* Tải sẵn ảnh liền kề để vuốt tới không bị trắng */}
              <Media src={s.src} alt={s.title} className={s.fit} autoPlay onEnded={slides.length > 1 ? () => i === index && go(index + 1) : undefined} eager={i < 2 || Math.abs(i - index) <= 1} />
              {mediaType(s.src) === 'image' && (s.title || s.text) && (
                <figcaption>
                  <b>{s.title}</b>
                  <span>{s.text}</span>
                </figcaption>
              )}
            </figure>
          ))}
        </div>
        {slides.length > 1 && (
          <>
            <div className="dots">
              {slides.map((s, i) => (
                <button
                  type="button"
                  key={`${s.src}-${i}`}
                  className={i === index ? 'on' : ''}
                  aria-label={`Xem ảnh ${i + 1}`}
                  aria-current={i === index}
                  onClick={() => go(i)}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {slides.length > 1 && (
        <div className="thumbs" ref={strip}>
          {slides.map((s, i) => (
            <button
              type="button"
              key={`${s.src}-${i}`}
              className={i === index ? 'on' : ''}
              aria-label={`Xem ảnh ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
            >
              {mediaType(s.src) === 'image' ? <img src={s.src} alt="" loading="lazy" draggable="false" /> : <span>▶</span>}
            </button>
          ))}
        </div>
      )}
      <Lightbox images={photos.map((s) => ({ src: s.src, alt: s.title }))} index={zoom} onIndex={setZoom} onClose={closeZoom} />
    </div>
  );
}
