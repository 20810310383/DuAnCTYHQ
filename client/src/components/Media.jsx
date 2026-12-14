import { useEffect, useRef, useState } from 'react';
import { mediaType, youtubeId } from '../../../shared/media.js';
import { inlineAttrs, noAutoplay, poster, posterImage } from './inApp.js';
import { pic } from './pic.js';

// Video tải lên: luôn phát ngay trong trang, không có nút phóng to và không cho tự mở toàn màn hình
// (vuốt trên mobile hay kích hoạt nhầm).
const Video = ({ videoRef, src, alt, ...rest }) => {
  const local = useRef(null);
  const ref = videoRef || local;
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
  // Trình duyệt tự mở toàn màn hình (vuốt, xoay ngang, iOS khi phát...) thì đóng ngay.
  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    v.setAttribute('webkit-playsinline', '');
    const leave = () => {
      if (document.fullscreenElement === v) document.exitFullscreen?.().catch(() => {});
      else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
    };
    v.addEventListener('webkitbeginfullscreen', leave);
    document.addEventListener('fullscreenchange', leave);
    return () => {
      v.removeEventListener('webkitbeginfullscreen', leave);
      document.removeEventListener('fullscreenchange', leave);
    };
  }, [ref]);
  return (
    <div className="video vbox">
      <video
        ref={ref}
        src={poster(src)}
        poster={posterImage(src)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        disablePictureInPicture
        disableRemotePlayback
        {...inlineAttrs}
        preload="none"
        aria-label={alt || 'Video sản phẩm'}
        {...rest}
      />
      <button type="button" className={`vplay${noAutoplay ? ' tap-play' : ''}${playing ? ' on' : ''}`} onClick={toggle} aria-label="Phát / dừng video" />
      <button type="button" className="vsnd" onClick={toggleSound} aria-label={off ? 'Bật tiếng' : 'Tắt tiếng'}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" />{off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.5a5 5 0 010 7M19.5 6a8.5 8.5 0 010 12" />}</svg>
      </button>
    </div>
  );
};

// Video tự phát khi lọt vào khung nhìn, ra khỏi khung thì dừng.
// Trình duyệt chỉ cho tự phát khi tắt tiếng, khách bấm loa để nghe.
function AutoMedia({ src, alt, onEnded }) {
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
    // Có onEnded (trong slider): phát hết 1 lần rồi báo để slider chuyển tiếp, không thì lặp lại
    return <Video videoRef={ref} src={src} alt={alt} muted loop={!onEnded} onEnded={onEnded} />;
  }
  const id = youtubeId(src);
  return (
    <iframe
      ref={ref}
      className="embed"
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&fs=0${visible && !noAutoplay ? `&autoplay=1&mute=1&loop=1&playlist=${id}` : ''}`}
      title={alt || 'Video sản phẩm'}
      allow="autoplay; accelerometer; encrypted-media"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

// Ảnh, video tải lên hoặc video YouTube, chọn theo đường dẫn
export default function Media({ src, alt = '', className, eager, priority, sizes, autoPlay, onEnded }) {
  const type = mediaType(src);
  if (autoPlay && type !== 'image') return <AutoMedia src={src} alt={alt} onEnded={onEnded} />;
  if (type === 'youtube') {
    return (
      <iframe
        className="embed"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId(src)}?rel=0&playsinline=1&fs=0`}
        title={alt || 'Video sản phẩm'}
        loading="lazy"
        allow="accelerometer; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  if (type === 'video') {
    return <Video src={src} alt={alt} />;
  }
  return <img {...pic(src, sizes)} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'} fetchPriority={priority} draggable="false" />;
}

export const Photo = ({ src, alt, caption, autoPlay, sizes }) => (
  <figure className="photo">
    <Media src={src} alt={alt || caption} autoPlay={autoPlay} sizes={sizes} />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
