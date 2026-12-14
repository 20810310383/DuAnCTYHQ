import { useEffect, useRef, useState } from 'react';
import { mediaType, youtubeId } from '../../../shared/media.js';

// Video hiển thị riêng, không nằm trong slider: tự phát (tắt tiếng, lặp lại), không có
// thanh điều khiển và không có toàn màn hình. Khách chỉ bấm loa để bật/tắt tiếng.
import { inlineAttrs, noAutoplay, poster, posterImage } from './inApp.js';

function Clip({ src, alt }) {
  const ref = useRef(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    el.muted = true;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.4) el.pause();
      else if (!noAutoplay) el.play().catch(() => {});
    }, { threshold: [0, 0.4] });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [src]);

  const toggle = () => {
    const el = ref.current;
    el.muted = !el.muted;
    setMuted(el.muted);
  };

  return (
    <div className="avideo">
      <video ref={ref} src={poster(src)}
      poster={posterImage(src)} muted loop {...inlineAttrs} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} disablePictureInPicture disableRemotePlayback preload="none" aria-label={alt || 'Video sản phẩm'} />
      {noAutoplay && (
        <button type="button" className={`tap-play${playing ? ' on' : ''}`} aria-label="Phát / dừng video"
          onClick={() => { const el = ref.current; if (el.paused) el.play().catch(() => {}); else el.pause(); }} />
      )}
      <button type="button" className="avideo-snd" onClick={toggle} aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4z" />
          {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.5a5 5 0 010 7M19.5 6a8.5 8.5 0 010 12" />}
        </svg>
      </button>
    </div>
  );
}

export default function AutoVideo({ src, alt }) {
  if (mediaType(src) === 'youtube') {
    const id = youtubeId(src);
    return (
      <div className="avideo">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&loop=1&playlist=${id}&fs=0&modestbranding=1${noAutoplay ? '' : '&autoplay=1&mute=1&controls=0&disablekb=1'}`}
          title={alt || 'Video sản phẩm'}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
        {!noAutoplay && <span className="avideo-shield" aria-hidden="true" />}
      </div>
    );
  }
  return <Clip src={src} alt={alt} />;
}

// Hàng video dọc: slider vuốt ngang, thấy 2 video, tự chuyển mỗi lần 1 video rồi quay về đầu.
// Tạm dừng khi khách đang chạm/rê chuột, hoặc đang nghe tiếng một video.
export function VideoRow({ clips, name }) {
  const row = useRef(null);
  const hold = useRef(false);
  const n = clips.length;

  useEffect(() => {
    const el = row.current;
    if (!el || n <= 2 || noAutoplay) return undefined;
    const id = setInterval(() => {
      if (hold.current || document.hidden) return;
      if ([...el.querySelectorAll('video')].some((v) => !v.paused && !v.muted)) return;
      const first = el.children[0];
      const step = first.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
      const cur = Math.round(el.scrollLeft / step);
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      el.scrollTo({ left: atEnd ? 0 : (cur + 1) * step, behavior: 'smooth' });
    }, 4000);
    return () => clearInterval(id);
  }, [n]);

  const stop = () => { hold.current = true; };
  const resume = () => { setTimeout(() => { hold.current = false; }, 2500); };

  return (
    <div
      className="avideos"
      ref={row}
      onTouchStart={stop}
      onTouchEnd={resume}
      onTouchCancel={resume}
      onPointerEnter={(e) => e.pointerType === 'mouse' && stop()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && resume()}
    >
      {clips.map((v, i) => <AutoVideo key={`${v.src}-${i}`} src={v.src} alt={v.caption || name} />)}
    </div>
  );
}
