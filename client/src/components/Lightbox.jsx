import { useEffect, useRef, useState } from 'react';
import { sized } from '../../../shared/media.js';

// Xem ảnh toàn màn hình: ‹ ›, phím mũi tên hoặc vuốt để chuyển; chạm vào ảnh để phóng to đúng chỗ đó.
// images: [{ src, alt }]; index = null là đang đóng.
export default function Lightbox({ images, index, onIndex, onClose }) {
  const dialog = useRef(null);
  const stage = useRef(null);
  const touchX = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const open = index !== null && Boolean(images[index]);
  const many = images.length > 1;

  useEffect(() => {
    const el = dialog.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const go = (step) => {
    setZoomed(false);
    onIndex((index + step + images.length) % images.length);
  };
  const close = () => {
    setZoomed(false);
    onClose();
  };

  // Đưa điểm đang chạm hoặc đang rê chuột vào giữa khung
  const pan = (x, y) => {
    const box = stage.current;
    const rect = box.getBoundingClientRect();
    box.scrollLeft = ((x - rect.left) / rect.width) * (box.scrollWidth - box.clientWidth);
    box.scrollTop = ((y - rect.top) / rect.height) * (box.scrollHeight - box.clientHeight);
  };
  const toggle = (e) => {
    const { clientX, clientY } = e;
    setZoomed(!zoomed);
    if (!zoomed) requestAnimationFrame(() => pan(clientX, clientY));
  };

  const onKeyDown = (e) => {
    if (!many) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };
  const onTouchStart = (e) => {
    touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null;
  };
  const onTouchEnd = (e) => {
    if (zoomed || !many || touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <dialog ref={dialog} className="lightbox" aria-label="Xem ảnh phóng to" onClose={close} onKeyDown={onKeyDown}>
      {open && (
        <>
          <div
            ref={stage}
            className={`lb-stage${zoomed ? ' zoomed' : ''}`}
            onClick={(e) => e.target === e.currentTarget && close()}
            onPointerMove={(e) => zoomed && e.pointerType === 'mouse' && pan(e.clientX, e.clientY)}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <img key={images[index].src} src={sized(images[index].src, 1080)} alt={images[index].alt || ''} onClick={toggle} draggable="false" />
          </div>
          <button type="button" className="lb-close" aria-label="Đóng" onClick={close}>×</button>
          {many && (
            <>
              <button type="button" className="lb-nav prev" aria-label="Ảnh trước" onClick={() => go(-1)}>‹</button>
              <button type="button" className="lb-nav next" aria-label="Ảnh sau" onClick={() => go(1)}>›</button>
            </>
          )}
          <p className="lb-info">
            {many && <b>{index + 1}/{images.length}</b>}
            {zoomed ? 'Chạm để thu nhỏ' : 'Chạm vào ảnh để phóng to'}
          </p>
        </>
      )}
    </dialog>
  );
}
