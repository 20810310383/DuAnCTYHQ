import { useEffect, useRef, useState } from 'react';
import { mediaType, youtubeId } from '../../../shared/media.js';

// Video tải lên: không cho trình duyệt tự mở toàn màn hình (vuốt trên mobile hay kích hoạt nhầm);
// chỉ nút toàn màn hình riêng ở góc mới mở.
const Video = ({ videoRef, src, alt, ...rest }) => {
  const local = useRef(null);
  const ref = videoRef || local;
  const full = () => {
    const v = ref.current;
    if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  };
  return (
    <div className="video vbox">
      <video
        ref={ref}
        src={src}
        controls
        controlsList="nofullscreen noremoteplayback"
        disablePictureInPicture
        playsInline
        preload="metadata"
        aria-label={alt || 'Video sản phẩm'}
        {...rest}
      />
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
      if (show) el.play().catch(() => {});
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
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${visible ? `&autoplay=1&mute=1&loop=1&playlist=${id}` : ''}`}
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
