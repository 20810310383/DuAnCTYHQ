import { mediaType } from '../../../shared/media.js';
import AutoVideo from './AutoVideo.jsx';
import { Photo } from './Media.jsx';
import { Heading } from './Sections.jsx';
import { money } from '../utils.js';
import { pic } from './pic.js';

const Visual = ({ src, alt }) =>
  mediaType(src) === 'image' ? <Photo src={src} alt={alt} /> : <div className="avideos"><AutoVideo src={src} alt={alt} /></div>;

function goAddons() {
  const el = document.getElementById('addons') ?? document.getElementById('dat-hang');
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Khu quảng cáo / ưu đãi: banner, các thẻ khuyến mãi (ảnh hoặc video) và sản phẩm mua kèm
export default function Offers({ product }) {
  if (product.offerShow === false) return null;
  const items = product.offerItems ?? [];
  const addons = product.offerAddons === false ? [] : (product.addons ?? []).filter((a) => a.enabled);
  const { offerHeading: heading, offerLead: lead, offerBanner: banner } = product;
  if (!items.length && !addons.length && !banner && !lead && !heading?.title && !heading?.kicker) return null;

  return (
    <section className="block offers">
      <Heading heading={heading} />
      {lead && <p className="offers-lead">{lead}</p>}
      {banner && <div className="offers-banner"><Visual src={banner} alt={heading?.title || product.name} /></div>}

      {items.length > 0 && (
        <div className="offers-grid">
          {items.map((o, i) => (
            <article key={i} className="offer-card">
              {o.src && <div className="offer-media"><Visual src={o.src} alt={o.title || product.name} /></div>}
              <div className="offer-body">
                {o.tag && <span className="offer-tag">{o.tag}</span>}
                {o.title && <h3>{o.title}</h3>}
                {o.text && <p>{o.text}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {addons.length > 0 && (
        <div className="offers-addons">
          <h3>{product.addonTitle || 'Mua kèm giá ưu đãi'}</h3>
          <div className="offers-addon-list">
            {addons.map((a) => (
              <button key={a.id} type="button" className="offers-addon" onClick={goAddons}>
                {a.image && <img {...pic(a.image, '76px')} alt="" loading="lazy" />}
                <span className="oa-name">{a.label}</span>
                <span className="oa-price">+{money(a.price)}</span>
                <span className="oa-go">Chọn mua kèm</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
