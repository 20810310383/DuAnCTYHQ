import { useEffect, useRef, useState } from 'react';
import { mediaType, youtubeId } from '../../../shared/media.js';
import { inlineAttrs, noAutoplay, poster } from './inApp.js';

// Video tải lên: không cho trình duyệt tự mở toàn màn hình (vuốt trên mobile hay kích hoạt nhầm);
// chỉ nút toàn màn hình riêng ở góc mới mở.
const Video = ({ videoRef, src, alt, ...rest }) => {
  const local = useRef(null);
  const ref = videoRef || local;
  const allowed = useRef(false); // chỉ true khi khách bấm nút toàn màn hình
  const [off, setOff] = useState(true); // đang tắt tiếng
  const [playing, setPlaying] = useState(false);
  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setOff(v.muted);
    if (v.paused) v.play().catch(() => {});
  };
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  };
  const full = () => {
    const v = ref.current;
    if (!v) return;
    allowed.current = true;
    if (v.requestFullscreen) v.requestFullscreen().catch(() => { allowed.current = false; });
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  };

  // Trình duyệt tự mở toàn màn hình (vuốt, xoay ngang, iOS khi phát...) thì đóng ngay.
  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    v.setAttribute('webkit-playsinline', '');
    const leave = () => {
      if (allowed.current) return;
      if (document.fullscreenElement === v) document.exitFullscreen?.().catch(() => {});
      else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
    };
    const closed = () => {
      if (!document.fullscreenElement && !v.webkitDisplayingFullscreen) allowed.current = false;
    };
    v.addEventListener('webkitbeginfullscreen', leave);
    v.addEventListener('webkitendfullscreen', closed);
    document.addEventListener('fullscreenchange', leave);
    document.addEventListener('fullscreenchange', closed);
    return () => {
      v.removeEventListener('webkitbeginfullscreen', leave);
      v.removeEventListener('webkitendfullscreen', closed);
      document.removeEventListener('fullscreenchange', leave);
      document.removeEventListener('fullscreenchange', closed);
    };
  }, [ref]);
  return (
    <div className="video vbox">
      <video
        ref={ref}
        src={poster(src)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        disablePictureInPicture
        disableRemotePlayback
        {...inlineAttrs}
        preload="metadata"
        aria-label={alt || 'Video sản phẩm'}
        {...rest}
      />
      <button type="button" className={`vplay${noAutoplay ? ' tap-play' : ''}${playing ? ' on' : ''}`} onClick={toggle} aria-label="Phát / dừng video" />
      <button type="button" className="vsnd" onClick={toggleSound} aria-label={off ? 'Bật tiếng' : 'Tắt tiếng'}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" />{off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.5a5 5 0 010 7M19.5 6a8.5 8.5 0 010 12" />}</svg>
      </button>
      <button type="button" className="vfs" onClick={full} aria-label="Xem toàn màn hình">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
      </button>
    </div>
  );
};

// Video tự phát khi lọt vào khung nhìn, ra khỏi khung thì dừng.
// Trình duyệt chỉ cho tự phát khi tắt tiếng, khách bấm loa để nghe.
function AutoMedia({ src, alt }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const youtube = mediaType(src) === 'youtube';

  useEffect(() => {
    const el = ref.current;
    if (!youtube) el.muted = true;
    const watcher = new IntersectionObserver(([entry]) => {
      const show = entry.intersectionRatio >= 0.5;
      setVisible(show);
      if (youtube) return;
      if (show) { if (!noAutoplay && el.paused && !document.fullscreenElement && !el.webkitDisplayingFullscreen) el.play().catch(() => {}); }
      else el.pause();
    }, { threshold: [0, 0.5] });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [src, youtube]);

  if (!youtube) {
    return <Video videoRef={ref} src={src} alt={alt} muted loop />;
  }
  const id = youtubeId(src);
  return (
    <iframe
      ref={ref}
      className="embed"
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${visible && !noAutoplay ? `&autoplay=1&mute=1&loop=1&playlist=${id}` : ''}`}
      title={alt || 'Video sản phẩm'}
      allow="autoplay; accelerometer; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}

// Ảnh, video tải lên hoặc video YouTube, chọn theo đường dẫn
export default function Media({ src, alt = '', className, eager, autoPlay }) {
  const type = mediaType(src);
  if (autoPlay && type !== 'image') return <AutoMedia src={src} alt={alt} />;
  if (type === 'youtube') {
    return (
      <iframe
        className="embed"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId(src)}?rel=0&playsinline=1`}
        title={alt || 'Video sản phẩm'}
        loading="lazy"
        allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }
  if (type === 'video') {
    return <Video src={src} alt={alt} />;
  }
  return <img src={src} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'} draggable="false" />;
}

export const Photo = ({ src, alt, caption, autoPlay }) => (
  <figure className="photo">
    <Media src={src} alt={alt || caption} autoPlay={autoPlay} />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
