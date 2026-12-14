// Thẻ giới thiệu shop, bấm "Xem trang" mở fanpage
export default function ShopCard({ contact }) {
  if (!contact?.fanpage) return null;
  const name = contact.shopName || 'KALAMITA';
  return (
    <section className="block shop-wrap">
      <div className="shop-card">
        <img className="shop-logo" src={contact.shopLogo || '/images/kalamita-logo.png'} alt={name} loading="lazy" decoding="async" />
        <div className="shop-info">
          <b>{name}</b>
          <span className="shop-online"><i aria-hidden="true" />Online</span>
          {contact.shopCity && (
            <span className="shop-city">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
              {contact.shopCity}
            </span>
          )}
        </div>
        <a className="shop-btn" href={contact.fanpage} target="_blank" rel="noopener noreferrer">XEM TRANG</a>
      </div>
    </section>
  );
}
