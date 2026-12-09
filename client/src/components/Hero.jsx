import Slider from './Slider.jsx';
import AutoVideo from './AutoVideo.jsx';
import { mediaType } from '../../../shared/media.js';
import { money, number, scrollToOrder } from '../utils.js';

export default function Hero({ product }) {
  const rating = [
    product.rating && `${product.rating}/5`,
    product.reviewCount > 0 && `${number(product.reviewCount)} đánh giá`,
    product.soldCount > 0 && `${number(product.soldCount)} đã bán`,
  ].filter(Boolean).join(' · ');

  const slides = product.slides ?? [];
  const pictures = slides.filter((s) => mediaType(s.src) === 'image');
  const videos = slides.filter((s) => mediaType(s.src) !== 'image');

  return (
    <section className="hero">
      {pictures.length > 0 && <Slider key={product.slug} slides={pictures} />}
      {videos.length > 0 && (
        <div className="avideos">
          {videos.map((v, i) => <AutoVideo key={`${v.src}-${i}`} src={v.src} alt={v.title} />)}
        </div>
      )}

      <div className="tags">
        {product.discountPercent > 0 && <span className="tag red">GIẢM {product.discountPercent}%</span>}
        {product.tags?.map((tag, i) => <span key={i} className="tag">{tag}</span>)}
      </div>
      <h1>
        {product.name} <em>{product.tagline}</em>
      </h1>

      <div className="price-row">
        <span className="price">{money(product.price)}</span>
        {product.originalPrice > product.price && <s>{money(product.originalPrice)}</s>}
        {product.discountPercent > 0 && <span className="off">-{product.discountPercent}%</span>}
      </div>
      <p className="rating">
        {rating && <><span className="stars">★★★★★</span> {rating}</>}
      </p>
      <button type="button" className="cta" onClick={scrollToOrder}>ĐẶT MUA NGAY</button>
      <p className="hint">Nhận hàng rồi mới thanh toán, không cần trả trước</p>
      <p className="lead">{product.lead}</p>
    </section>
  );
}
