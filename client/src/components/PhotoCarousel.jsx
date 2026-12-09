import { useEffect, useRef, useState } from 'react';
import { Photo } from './Media.jsx';
import Lightbox from './Lightbox.jsx';
import { mediaType } from '../../../shared/media.js';

// Dải ảnh/video chạy vòng tròn, mỗi lần trượt đúng 1 ô.
// Mặc định: máy tính thấy 3 ảnh, điện thoại 1 ảnh. `pair`: luôn thấy 2 ô, nhiều hơn 2 mới trượt.
// Chỉ vẽ các ô quanh khung nhìn, đánh số liên tục (pos, pos+1, ...) nên lặp mãi không bị giật.
export default function PhotoCarousel({ items, name, pair }) {
  const box = useRef(null);
  const usedFrame = useRef(null); // khung YouTube khách vừa bấm vào
  const touchX = useRef(null);
  const [pos, setPos] = useState(0);
  const [move, setMove] = useState(0); // -1 | 0 | 1: đang trượt về hướng nào
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(null);
  const total = items.length;
  const loop = total > (pair ? 2 : 1);
  const photos = items.filter((p) => mediaType(p.src) === 'image');
  const at = (v) => items[((v % total) + total) % total];

  const go = (step) => {
    if (!loop || move) return;
    // Hàng tự phát: tắt tiếng video đang nghe rồi trượt tiếp; hàng thường: dừng video
    box.current.querySelectorAll('video').forEach((v) => (pair ? (v.muted = true) : v.pause()));
    if (usedFrame.current) {
      usedFrame.current.src += ''; // tải lại để YouTube ngừng phát
      usedFrame.current = null;
      setPlaying(false);
    }
    setMove(step);
  };

  useEffect(() => {
    if (!loop || paused || playing || zoom !== null) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) go(1);
    }, 3500);
    return () => clearInterval(id);
  }, [pos, move, loop, paused, playing, zoom]);

  // Bấm vào khung YouTube thì trang mất focus: coi như đang xem, dừng trượt cho tới khi khách tự chuyển
  useEffect(() => {
    const onBlur = () => {
      const el = document.activeElement;
      if (el?.tagName !== 'IFRAME' || !box.current.contains(el)) return;
      usedFrame.current = el;
      setPlaying(true);
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, []);

  // Chỉ video đang phát CÓ tiếng mới tính là khách đang xem (video tự phát tắt tiếng không chặn trượt)
  const checkPlaying = () => setPlaying([...box.current.querySelectorAll('video')].some((v) => !v.paused && !v.muted));

  const settle = (e) => {
    if (e.target !== e.currentTarget || !move) return;
    setPos(pos + move);
    setMove(0);
  };

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchX.current;
    setPaused(false);
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  const slots = loop ? Array.from({ length: pair ? 5 : 6 }, (_, i) => pos - 1 + i) : items.map((_, i) => i);

  return (
    <div
      className={`carousel${pair ? ' pair' : ''}${total === 1 ? ' single' : ''}${loop ? '' : ' still'}`}
      ref={box}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      onPlayCapture={checkPlaying}
      onPauseCapture={checkPlaying}
      onVolumeChangeCapture={checkPlaying}
    >
      <div className="carousel-view" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => setPaused(false)}>
        <div className={`carousel-track${move ? ' moving' : ''}`} style={{ '--shift': loop ? 1 + move : 0 }} onTransitionEnd={settle}>
          {slots.map((v) => {
            const p = at(v);
            const image = mediaType(p.src) === 'image';
            return (
              <div
                key={v}
                className={`carousel-item${image ? ' zoomable' : ''}`}
                onClick={image ? () => { setPaused(false); setZoom(photos.indexOf(p)); } : undefined}
              >
                <Photo src={p.src} alt={p.caption || name} caption={p.caption} autoPlay={pair} />
              </div>
            );
          })}
        </div>
      </div>
      {loop && (
        <>
          <button type="button" className="arrow prev" aria-label="Ảnh trước" onClick={() => go(-1)}>‹</button>
          <button type="button" className="arrow next" aria-label="Ảnh sau" onClick={() => go(1)}>›</button>
        </>
      )}
      <Lightbox images={photos.map((p) => ({ src: p.src, alt: p.caption || name }))} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} />
    </div>
  );
}
