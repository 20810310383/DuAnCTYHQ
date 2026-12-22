import { useEffect, useRef, useState } from 'react';
import { money } from '../utils.js';
import { getTracking } from '../tracking.js';
import { trackAdsConversion } from '../adsConversion.js';
import { coverImage } from '../../../shared/media.js';
import OrderSuccess from './OrderSuccess.jsx';
import { Heading } from './Sections.jsx';
import { pic } from './pic.js';

// Đặt true để hiện lại phần chọn tỉnh/thành, quận/huyện, phường/xã (và bắt buộc nhập)
const SHOW_AREA = false;
const empty = { name: '', phone: '', state: '', district: '', ward: '', address: '', note: '' };

export default function OrderForm({ product, color, setColor, size, setSize, quantity, setQuantity, modal = false, onClose }) {
  const p = modal ? 'm-' : ''; // tiền tố id để form trong modal không trùng id với form cuối trang
  const dialogRef = useRef(null);
  useEffect(() => {
    if (modal) dialogRef.current?.showModal();
  }, [modal]);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [celebrate, setCelebrate] = useState(false); // modal chúc mừng
  const [areas, setAreas] = useState(null); // { tỉnh: { huyện: [xã] } }

  useEffect(() => {
    if (!SHOW_AREA) return;
    fetch('/dia-gioi.json')
      .then((res) => res.json())
      .then(setAreas)
      .catch(() => {}); // không tải được thì khách ghi đủ vào ô địa chỉ
  }, []);

  const districts = areas?.[form.state] ?? {};
  const wards = districts[form.district] ?? [];

  const area = (key, label, options, reset) => (
    <select
      id={p + key}
      name={key}
      aria-label={label}
      aria-invalid={Boolean(errors[key])}
      value={form[key]}
      disabled={!options.length}
      onChange={(e) => {
        setForm((f) => ({ ...f, ...reset, [key]: e.target.value }));
        setErrors((er) => ({ ...er, [key]: undefined }));
      }}
    >
      <option value="">{label}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  const tier = product.tiers.find((t) => t.qty === quantity) ?? product.tiers[0];
  const selectedColor = product.colors.find((c) => c.id === color) ?? product.colors[0];
  const previewImage = selectedColor?.image || coverImage(product);
  const [picked, setPicked] = useState([]); // id sản phẩm mua kèm đã chọn
  const offers = (product.addons ?? []).filter((a) => a.enabled);
  const chosen = offers.filter((a) => picked.includes(a.id));
  const addonTotal = chosen.reduce((sum, a) => sum + a.price, 0);
  const toggleAddon = (id) => {
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
    setErrors((er) => ({ ...er, addons: undefined }));
  };

  const field = (key) => ({
    id: p + key,
    name: key,
    value: form[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((er) => ({ ...er, [key]: undefined }));
    },
  });

  const showErrors = (found) => {
    setErrors(found);
    const first = document.getElementById(p + Object.keys(found)[0]);
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Vui lòng nhập họ và tên';
    const phone = form.phone.trim().replace(/[ .-]/g, '').replace(/^\+84/, '0');
    if (!/^0\d{9}$/.test(phone)) found.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (SHOW_AREA) {
      if (areas && !form.state) found.state = 'Vui lòng chọn tỉnh/thành';
      else if (areas && !form.district) found.district = 'Vui lòng chọn quận/huyện';
      else if (wards.length && !form.ward) found.ward = 'Vui lòng chọn phường/xã';
    }
    if (form.address.trim().length < 5) found.address = 'Vui lòng nhập số nhà, đường, thôn/xóm';
    if (Object.keys(found).length) {
      showErrors(found);
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          productSlug: product.slug,
          color,
          size,
          quantity: tier.qty,
          addons: chosen.map((a) => a.id),
          tracking: getTracking(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setDone({
          ...data,
          name: form.name,
          phone: form.phone,
          item: `${product.name} × ${tier.qty} ${product.unit ?? ''}`.trim(),
          options: [
            product.colors.length > 0 && selectedColor.name,
            product.sizes.length > 0 && size && `Size ${size}`,
          ].filter(Boolean).join(' · '),
          addons: chosen.map((a) => a.label),
        });
        // Meta Pixel: ghi nhận lượt chuyển đổi khi server đã nhận đơn
        if (typeof window.fbq === 'function') {
          const order = { value: Number(data.total) || 0, currency: 'VND', content_name: product.name, content_ids: [product.slug], content_type: 'product', num_items: tier.qty };
          window.fbq('track', 'Purchase', order);
          // "Hoàn tất đăng ký": sự kiện quảng cáo đang chọn để tối ưu
          window.fbq('track', 'CompleteRegistration', order);
        }
        // Google Ads: mã chuyển đổi nhập trong admin của từng sản phẩm
        trackAdsConversion(product.contact?.adsConversion, { value: data.total, transactionId: data.code });
        setCelebrate(true);
        setForm(empty);
        setPicked([]);
      } else {
        if (data.errors) showErrors(data.errors);
        setMessage(data.message);
      }
    } catch {
      setMessage(`Không gửi được đơn. Vui lòng kiểm tra mạng hoặc gọi ${product.contact?.phone || 'shop'}.`);
    } finally {
      setSending(false);
    }
  };

  const error = (key) => errors[key] && <span className="error">{errors[key]}</span>;

  const content = (
    <section className={`block order${modal ? ' in-modal' : ''}`} id={p + 'dat-hang'}>
      <div className="order-brand">
        <strong>{product.contact?.shopName || 'KALAMITA'}</strong>
        <b>Chính hãng - Uy tín tạo nên thương hiệu</b>
        <em>Đúng như quảng cáo mới cần thanh toán</em>
      </div>
      <Heading heading={product.orderHeading} />
      {/* Chỉ hiện trên máy tính: xem trước màu đang chọn cạnh form */}
      <aside className="preview">
        {previewImage && <img {...pic(previewImage)} alt={product.name} loading="lazy" />}
        <b>{product.name}{selectedColor && ` · ${selectedColor.name}`}</b>
        <ul>
          {product.orderPoints?.map((p, i) => <li key={i}>✔ {p.text}</li>)}
        </ul>
      </aside>

      {done ? (
        <div className="card success" role="status">
          <i aria-hidden="true">✅</i>
          <b>Đặt hàng thành công!</b>
          <p>Cảm ơn {done.name}. Mã đơn <strong>#{done.code}</strong>, tổng tiền <strong>{money(done.total)}</strong>.</p>
          <p>Shop sẽ liên hệ số {done.phone} để xác nhận. Bạn thanh toán khi nhận hàng.</p>
          <button type="button" className="pill-btn" onClick={() => setDone(null)}>Đặt thêm đơn khác</button>
        </div>
      ) : (
        <form className="card" onSubmit={submit} noValidate>
          <div className="row2">
            <div>
              <label htmlFor={p + 'name'}>Họ và tên <b className="req">*</b></label>
              <input {...field('name')} placeholder="Nguyễn Văn A" autoComplete="name" maxLength={80} required />
              {error('name')}
            </div>
            <div>
              <label htmlFor={p + 'phone'}>Số điện thoại <b className="req">*</b></label>
              <input {...field('phone')} type="tel" inputMode="tel" placeholder="09xx xxx xxx" autoComplete="tel" maxLength={15} required />
              {error('phone')}
            </div>
          </div>

          {SHOW_AREA && (
            <>
              <label htmlFor={p + 'state'}>Khu vực nhận hàng <b className="req">*</b></label>
              <div className="areas">
                {area('state', 'Tỉnh/thành', Object.keys(areas ?? {}), { district: '', ward: '' })}
                {area('district', 'Quận/huyện', Object.keys(districts), { ward: '' })}
                {area('ward', 'Phường/xã', wards)}
              </div>
              {error('state')}
              {error('district')}
              {error('ward')}
            </>
          )}

          <label htmlFor={p + 'address'}>Địa chỉ nhận hàng (chưa sáp nhập) <b className="req">*</b></label>
          <input {...field('address')} placeholder="Số nhà, đường, thôn/xóm" autoComplete="street-address" maxLength={300} required />
          {error('address')}

          {product.colors.length > 0 && (
          <fieldset id={p + 'color'} tabIndex={-1}>
            <legend>Màu sắc: <b>{selectedColor.name}</b></legend>
            <div className="colors">
              {product.colors.map((c) => (
                <button type="button" key={c.id} className={`chip${c.id === color ? ' on' : ''}`} aria-pressed={c.id === color} onClick={() => setColor(c.id)}>
                  <img {...pic(c.image, '46px')} alt="" loading="lazy" />
                  <span><i style={{ background: c.hex }} />{c.name}</span>
                </button>
              ))}
            </div>
          </fieldset>
          )}
          {error('color')}

          {product.sizes.length > 0 && (
          <fieldset id={p + 'size'} tabIndex={-1}>
            <legend>Size</legend>
            <div className="sizes">
              {product.sizes.map((s) => (
                <button type="button" key={s} className={`chip${s === size ? ' on' : ''}`} aria-pressed={s === size} onClick={() => setSize(s)}>{s}</button>
              ))}
            </div>
          </fieldset>
          )}
          {error('size')}

          <fieldset id={p + 'quantity'} tabIndex={-1}>
            <legend>Số lượng</legend>
            <div className="qty">
              {product.tiers.map((t) => (
                <button type="button" key={t.qty} className={`chip${t.qty === quantity ? ' on' : ''}${t.best ? ' best' : ''}`} aria-pressed={t.qty === quantity} onClick={() => setQuantity(t.qty)}>
                  {t.best && <em className="hot">🔥 Bán chạy</em>}
                  <b>{t.qty} {product.unit} · {money(t.total)}</b>
                  <small>{t.note}</small>
                </button>
              ))}
            </div>
          </fieldset>
          {error('quantity')}

          {message && <p className="form-error" role="alert">{message}</p>}
          <button type="submit" className="cta" disabled={sending}>
            {sending ? 'ĐANG GỬI...' : <>ĐẶT HÀNG · {money(tier.total + tier.shipping + addonTotal)}</>}
          </button>
          <p className="hint">Trả tiền khi nhận hàng</p>

          <div className="extra">
          {offers.length > 0 && (
            <div className="addons" id={p + 'addons'} role="group" aria-label={product.addonTitle || 'Sản phẩm mua kèm'} tabIndex={-1}>
              {product.addonTitle && <h3>{product.addonTitle}</h3>}
              {offers.map((a) => (
                <label key={a.id} className={`addon${picked.includes(a.id) ? ' on' : ''}`}>
                  <input type="checkbox" checked={picked.includes(a.id)} onChange={() => toggleAddon(a.id)} />
                  {a.image && <img {...pic(a.image, '40px')} alt="" loading="lazy" />}
                  <span>{a.label}</span>
                </label>
              ))}
              {error('addons')}
            </div>
          )}

          <label htmlFor={p + 'note'}>Ghi chú (không bắt buộc)</label>
          <input {...field('note')} placeholder="Giờ nhận hàng, yêu cầu thêm..." maxLength={500} />
          {tier.qty > 1 && (product.colors.length > 0 || product.sizes.length > 0) && (
            <span className="tip">Muốn mỗi {product.unit} một màu hoặc size khác nhau? Ghi rõ vào ô trên.</span>
          )}
          {error('note')}

          <dl className="summary">
            <div><dt>Tạm tính</dt><dd>{money(tier.total)}</dd></div>
            <div><dt>Phí vận chuyển</dt><dd>{tier.shipping ? money(tier.shipping) : 'Miễn phí'}</dd></div>
            {chosen.map((a) => (
              <div key={a.id}><dt>Mua kèm: {a.label}</dt><dd>{money(a.price)}</dd></div>
            ))}
            <div className="total"><dt>Tổng</dt><dd>{money(tier.total + tier.shipping + addonTotal)}</dd></div>
          </dl>

          </div>
        </form>
      )}

    </section>
  );

  const success = done && celebrate && (
    <OrderSuccess
      order={done}
      contactPhone={product.contact?.phone}
      onClose={() => {
        setCelebrate(false);
        if (modal) {
          onClose?.(); // đóng luôn modal form
          return;
        }
        // Form đã thu lại thành thẻ xác nhận, đưa khách về đúng chỗ đó
        document.getElementById('dat-hang')?.scrollIntoView({ block: 'start' });
      }}
    />
  );

  if (!modal) return <>{content}{success}</>;
  return (
    <>
      <dialog
        ref={dialogRef}
        className="order-modal form-modal"
        aria-label="Đặt hàng"
        onClose={onClose}
        onClick={(e) => { if (e.target === dialogRef.current) dialogRef.current.close(); }}
      >
        <button type="button" className="om-x" aria-label="Đóng" onClick={() => dialogRef.current?.close()}>×</button>
        {content}
      </dialog>
      {success}
    </>
  );
}
