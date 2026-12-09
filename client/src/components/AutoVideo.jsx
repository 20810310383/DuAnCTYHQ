import { useEffect, useRef, useState } from 'react';
import { mediaType, youtubeId } from '../../../shared/media.js';

// Video hiển thị riêng, không nằm trong slider: tự phát (tắt tiếng, lặp lại), không có
// thanh điều khiển và không có toàn màn hình. Khách chỉ bấm loa để bật/tắt tiếng.
function Clip({ src, alt }) {
  const ref = useRef(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = ref.current;
    el.muted = true;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.4) el.play().catch(() => {});
      else el.pause();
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
      <video ref={ref} src={src} muted loop playsInline disablePictureInPicture disableRemotePlayback preload="metadata" aria-label={alt || 'Video sản phẩm'} />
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
          src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&fs=0&disablekb=1&modestbranding=1`}
          title={alt || 'Video sản phẩm'}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
        <span className="avideo-shield" aria-hidden="true" />
      </div>
    );
  }
  return <Clip src={src} alt={alt} />;
}
