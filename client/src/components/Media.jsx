import { mediaType, youtubeId } from '../../../shared/media.js';

// Ảnh, video tải lên hoặc video YouTube, chọn theo đường dẫn
export default function Media({ src, alt = '', className, eager }) {
  const type = mediaType(src);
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
    return <video className="video" src={src} controls playsInline preload="metadata" aria-label={alt || 'Video sản phẩm'} />;
  }
  return <img src={src} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'} draggable="false" />;
}

export const Photo = ({ src, alt, caption }) => (
  <figure className="photo">
    <Media src={src} alt={alt || caption} />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
