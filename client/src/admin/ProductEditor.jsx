import { useEffect, useRef, useState } from 'react';
import { api, unsaved } from './api.js';
import { Text, Num, Check, MediaInput, List } from './fields.jsx';
import { productPath } from '../router.js';
import LivePreview from './LivePreview.jsx';
import ProductNav from './ProductNav.jsx';
import { SECTIONS } from './sections.js';

// Giờ trên ô nhập là giờ máy đang dùng; lưu xuống dạng ISO
const toLocal = (iso) => (iso ? new Date(new Date(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

// Mục không được chọn chỉ ẩn đi (không gỡ), để ảnh đang tải lên không bị mất
const Group = ({ id, tab, children }) => (
  <section className="panel group" data-section={id} hidden={tab !== id} data-pv={SECTIONS[id].pv} data-pv-label={SECTIONS[id].pvLabel}>
    <h2>{SECTIONS[id].name}</h2>
    {children}
  </section>
);

const OFFER_KEYS = ['offerShow', 'offerHeading', 'offerLead', 'offerBanner', 'offerItems', 'offerAddons', 'flashShow', 'flashLabel', 'flashTitle', 'flashPrice', 'flashOldPrice', 'flashSold', 'flashEnd'];
const REVIEW_KEYS = ['reviewHeading', 'reviewImages', 'reviews'];
const readClip = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export default function ProductEditor({ slug, go }) {
  const [p, setP] = useState(null);
  const [message, setMessage] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/products/${slug}`)
      .then((data) => setP({ ...data, sizesText: (data.sizes ?? []).join(', '), tagsText: (data.tags ?? []).join(', ') }))
      .catch((e) => setMessage({ error: e.message }));
    return () => { unsaved.value = false; };
  }, [slug]);

  const [part, setPart] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [tab, setTab] = useState('main');
  const bodyRef = useRef(null);
  const openTab = (id, toTop) => {
    setTab(id);
    setPart({ selector: SECTIONS[id].pv, label: SECTIONS[id].pvLabel });
    if (toTop) window.scrollTo({ top: 0 });
  };
  // Tìm phần trang web ứng với chỗ đang bấm / đang gõ
  const point = (e) => {
    const area = e.target.closest('[data-pv]');
    if (!area) return;
    const { pv: selector, pvLabel: label } = area.dataset;
    setPart((old) => (old?.selector === selector && old.label === label ? old : { selector, label }));
  };
  if (!p) return <p className={message.error ? 'bad' : 'muted'}>{message.error ?? 'Đang tải...'}</p>;

  const set = (changes) => {
    unsaved.value = true;
    setMessage({});
    setP((old) => ({ ...old, ...changes }));
  };
  const clips = { offerClipboard: readClip('offerClipboard'), reviewClipboard: readClip('reviewClipboard') };
  const copyBox = (key, keys, label) => {
    const clip = clips[key];
    const copy = () => { localStorage.setItem(key, JSON.stringify({ from: p.name || p.slug, data: Object.fromEntries(keys.map((k) => [k, p[k]])) })); setMessage({}); };
    const paste = () => {
      if (!clip || !window.confirm('Dán nội dung mục ' + label + ' từ "' + clip.from + '" vào sản phẩm này? Nội dung hiện có của mục này sẽ bị thay thế.')) return;
      set(JSON.parse(JSON.stringify(clip.data)));
    };
    return (
      <div className="row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button type="button" className="btn" onClick={copy}>📋 Sao chép toàn bộ mục này</button>
        <button type="button" className="btn" disabled={!clip} onClick={paste}>{clip ? 'Dán từ: ' + clip.from : 'Dán (chưa sao chép gì)'}</button>
      </div>
    );
  };
  const bind = (key) => ({ value: p[key], onChange: (v) => set({ [key]: v }) });
  const sub = (key, field) => ({ value: p[key]?.[field], onChange: (v) => set({ [key]: { ...p[key], [field]: v } }) });
  const list = (key) => ({
    items: p[key] ?? [],
    onChange: (next) => {
      unsaved.value = true;
      setMessage({});
      setP((old) => ({ ...old, [key]: typeof next === 'function' ? next(old[key] ?? []) : next }));
    },
  });
  const split = (value) => value.split(',').map((s) => s.trim()).filter(Boolean);

  const heading = (key) => (
    <details className="more">
      <summary>Đổi tiêu đề mục</summary>
      <div className="fields">
        <Text label="Dòng chữ nhỏ phía trên" {...sub(key, 'kicker')} maxLength={80} />
        <Text label="Tiêu đề mục" {...sub(key, 'title')} maxLength={160} />
      </div>
    </details>
  );
  const titled = (key, title, withIcon, imageLabel) => (
    <List title={title} {...list(key)} blank={{ icon: withIcon ? '✔' : undefined, title: '', text: '' }}>
      {(item, change) => (
        <>
          {imageLabel && <MediaInput label={imageLabel} imageOnly value={item.image} onChange={(image) => change({ image })} />}
          {withIcon && <Text label="Biểu tượng (emoji)" value={item.icon} onChange={(icon) => change({ icon })} />}
          <Text label="Tiêu đề" value={item.title} onChange={(v) => change({ title: v })} maxLength={120} />
          <Text label="Nội dung" area value={item.text} onChange={(v) => change({ text: v })} maxLength={500} />
        </>
      )}
    </List>
  );
  const lines = (key, title) => (
    <List title={title} {...list(key)} blank={{ text: '' }}>
      {(item, change) => <Text label="Nội dung" area value={item.text} onChange={(v) => change({ text: v })} maxLength={500} />}
    </List>
  );
  const pictures = (key, title, withCaption = true) => (
    <List title={title} {...list(key)} bulk="src" blank={{ src: '', caption: '' }} addLabel="Thêm ảnh/video">
      {(item, change) => (
        <>
          <MediaInput label="Ảnh / video" value={item.src} onChange={(src) => change({ src })} />
          {withCaption && <Text label="Chú thích" value={item.caption} onChange={(caption) => change({ caption })} maxLength={160} />}
        </>
      )}
    </List>
  );

  const save = async () => {
    setBusy(true);
    setMessage({});
    const { sizesText, tagsText, ...body } = p;
    try {
      const saved = await api(`/products/${slug}`, {
        method: 'PUT',
        body: { ...body, sizes: split(sizesText).map((s) => (/^\d+$/.test(s) ? Number(s) : s)), tags: split(tagsText) },
      });
      unsaved.value = false;
      setP({ ...saved, sizesText: (saved.sizes ?? []).join(', '), tagsText: (saved.tags ?? []).join(', ') });
      if (saved.slug !== slug) go(`/admin/san-pham/${saved.slug}`);
      setMessage({ ok: saved.published ? 'Đã lưu, web đã cập nhật.' : 'Đã lưu. Sản phẩm đang ẩn, chưa hiện trên web.' });
    } catch (error) {
      setMessage({ error: error.message });
    }
    setBusy(false);
  };

  return (
    <>
      <div className="toolbar editor-head">
        <button type="button" className="btn" onClick={() => go('/admin/san-pham')}>‹ Danh sách</button>
        <h2>
          {p.name}
          <small className="url">Đường dẫn: {productPath(p.slug)} · đổi đường dẫn thì link cũ vẫn tự chuyển sang link mới</small>
        </h2>
        {p.published && <a className="btn" href={productPath(p.slug)} target="_blank" rel="noreferrer">Xem trên web</a>}
      </div>

      <button type="button" className="btn live-toggle" onClick={() => setShowPreview(!showPreview)}>
        {showPreview ? 'Ẩn xem trước' : 'Xem trước'}
      </button>
      <div className={`live-layout${showPreview ? ' show' : ''}`}>
      <div className="live-form editor" onFocusCapture={point} onClickCapture={point}>
      <ProductNav tab={tab} onOpen={openTab} bodyRef={bodyRef} />
      <div className="tab-body" ref={bodyRef}>
      <Group id="main" tab={tab}>
        <Check label="Hiển thị trên web" {...bind('published')} />
        <div className="fields">
          <Text label="Tên sản phẩm *" {...bind('name')} />
          <Text label="SKU" {...bind('sku')} />
          <Text label="Đường dẫn trang (sau tên miền, vd dkt1depk255fb)" {...bind('slug')} />
          <Text label="Link Sandbox riêng của sản phẩm (trống = dùng link chung trong .env)" {...bind('sandboxUrl')} />
          <Text label="Dòng mô tả ngắn cạnh tên" {...bind('tagline')} />
          <Text label="Đơn vị (đôi, chiếc, bộ...)" {...bind('unit')} />
          <Num label="Giá bán hiển thị (đ)" {...bind('price')} />
          <Num label="Giá gốc gạch ngang (đ)" {...bind('originalPrice')} />
          <Num label="Giảm (%)" {...bind('discountPercent')} />
          <Text label="Điểm đánh giá (vd 4.9)" {...bind('rating')} maxLength={5} />
          <Num label="Số đánh giá" {...bind('reviewCount')} />
          <Num label="Số đã bán" {...bind('soldCount')} />
          <div className="pv-part" data-pv=".topbar" data-pv-label="Thanh khuyến mãi trên cùng">
            <Text label="Khuyến mãi kết thúc (trống = cuối mỗi ngày)" type="datetime-local" value={toLocal(p.promoEndsAt)} onChange={(v) => set({ promoEndsAt: v ? new Date(v).toISOString() : null })} />
            <Text label="Chữ trên thanh khuyến mãi" {...bind('promoText')} />
          </div>
          <Text label="Nhãn nổi bật (cách nhau dấu phẩy, tối đa 6)" {...bind('tagsText')} />
        </div>
        <Text label="Đoạn giới thiệu" area {...bind('lead')} />
      </Group>

      <Group id="options" tab={tab}>
        <List title="Gói giá theo số lượng *" {...list('tiers')} max={10} blank={{ qty: '', total: '', shipping: 0, note: '', best: false }} addLabel="Thêm gói">
          {(t, change) => (
            <>
              <Num label="Số lượng" value={t.qty} onChange={(qty) => change({ qty })} />
              <Num label="Tổng tiền (đ)" value={t.total} onChange={(total) => change({ total })} />
              <Num label="Phí ship (đ)" value={t.shipping} onChange={(shipping) => change({ shipping })} />
              <Text label="Ghi chú" value={t.note} onChange={(note) => change({ note })} maxLength={80} />
              <Check label="Gắn nhãn bán chạy" value={t.best} onChange={(best) => change({ best })} />
            </>
          )}
        </List>
        <div data-pv="#color" data-pv-label="Chọn màu trong form đặt hàng">
          <List title="Màu sắc (để trống nếu không có)" {...list('colors')} max={12} blank={{ name: '', hex: '#000000', image: '' }} addLabel="Thêm màu">
            {(c, change) => (
              <>
                <Text label="Tên màu" value={c.name} onChange={(name) => change({ name })} maxLength={40} />
                <Text label="Mã màu" type="color" value={c.hex} onChange={(hex) => change({ hex })} />
                <MediaInput label="Ảnh theo màu *" imageOnly value={c.image} onChange={(image) => change({ image })} />
              </>
            )}
          </List>
        </div>
        <div data-pv="#size" data-pv-label="Chọn size trong form đặt hàng">
          <Text label="Size (cách nhau dấu phẩy, vd 38, 39, 40; trống nếu không có)" {...bind('sizesText')} />
        </div>
      </Group>

      <Group id="addons" tab={tab}>
        <Text label="Tiêu đề phần mua kèm" {...bind('addonTitle')} />
        <List {...list('addons')} max={10} blank={{ label: '', price: '', image: '', enabled: true }} addLabel="Thêm sản phẩm mua kèm">
          {(a, change) => (
            <>
              <Text label="Tên hiển thị (vd 1 DÂY THẮT LƯNG DA: 75K)" value={a.label} onChange={(label) => change({ label })} maxLength={120} />
              <Num label="Giá cộng thêm (đ)" value={a.price} onChange={(price) => change({ price })} />
              <MediaInput label="Ảnh (không bắt buộc)" imageOnly value={a.image} onChange={(image) => change({ image })} />
              <Check label="Đang bán" value={a.enabled} onChange={(enabled) => change({ enabled })} />
            </>
          )}
        </List>
      </Group>

      <Group id="slides" tab={tab}>
        <List {...list('slides')} max={100} bulk="src" blank={{ src: '', title: '', text: '', fit: 'contain' }} addLabel="Thêm ảnh/video">
          {(s, change) => (
            <>
              <MediaInput label="Ảnh / video" value={s.src} onChange={(src) => change({ src })} />
              <Text label="Tiêu đề trên ảnh" value={s.title} onChange={(title) => change({ title })} maxLength={120} />
              <Text label="Chữ nhỏ" value={s.text} onChange={(text) => change({ text })} maxLength={160} />
              <label className="f">
                Kiểu hiển thị ảnh
                <select value={s.fit || 'contain'} onChange={(e) => change({ fit: e.target.value })}>
                  <option value="contain">Thấy trọn ảnh (nền sáng)</option>
                  <option value="contain dark">Thấy trọn ảnh (nền tối)</option>
                  <option value="cover">Phủ kín khung (cắt mép)</option>
                </select>
              </label>
            </>
          )}
        </List>
      </Group>

      <Group id="trust" tab={tab}>
        <p className="muted">Muốn dùng 4 ảnh: tải mỗi ảnh vào một ô. Nên để 4 ảnh cùng kích thước để thẳng hàng.</p>
        {titled('trust', 'Ô cam kết dưới giá', true, 'Ảnh (có ảnh thì web chỉ hiện ảnh, thay cho biểu tượng và chữ)')}
      </Group>

      <Group id="gallery" tab={tab}>
        {heading('galleryHeading')}
        {pictures('detailPhotos', 'Ảnh / video cận cảnh')}
        {pictures('workshopPhotos', 'Ảnh / video xưởng sản xuất')}
      </Group>

      <Group id="compare" tab={tab}>
        <p className="muted">Chỉ ghi điều đúng với sản phẩm của bạn, không nêu tên thương hiệu khác. Xóa hết các dòng thì web ẩn mục này.</p>
        {heading('compareHeading')}
        <div className="fields">
          <Text label="Tên cột sản phẩm của bạn" {...bind('compareUs')} maxLength={60} />
          <Text label="Tên cột hàng so sánh" {...bind('compareThem')} maxLength={60} />
        </div>
        <p className="muted">Ảnh không bắt buộc. Nên tải ảnh theo cặp, cùng góc chụp, tỉ lệ ngang 4:3 để dễ đối chiếu.</p>
        <div className="fields">
          <MediaInput label="Ảnh sản phẩm của bạn" imageOnly value={p.compareUsImage} onChange={(v) => set({ compareUsImage: v })} />
          <MediaInput label="Ảnh hàng so sánh" imageOnly value={p.compareThemImage} onChange={(v) => set({ compareThemImage: v })} />
        </div>
        <List title="Các tiêu chí so sánh" {...list('comparisons')} max={12} blank={{ title: '', us: '', them: '', usImage: '', themImage: '' }} addLabel="Thêm tiêu chí">
          {(row, change) => (
            <>
              <Text label="Tiêu chí (vd Chất liệu)" value={row.title} onChange={(title) => change({ title })} maxLength={80} />
              <Text label="Sản phẩm của bạn (ưu điểm)" area value={row.us} onChange={(us) => change({ us })} maxLength={200} />
              <Text label="Hàng giả, hàng nhái (nhược điểm)" area value={row.them} onChange={(them) => change({ them })} maxLength={200} />
              <div className="fields">
                <MediaInput label="Ảnh bên bạn (không bắt buộc)" imageOnly value={row.usImage} onChange={(usImage) => change({ usImage })} />
                <MediaInput label="Ảnh bên hàng giả (không bắt buộc)" imageOnly value={row.themImage} onChange={(themImage) => change({ themImage })} />
              </div>
            </>
          )}
        </List>
        <Text label="Ghi chú cuối mục" {...bind('compareNote')} maxLength={300} />
      </Group>

      <Group id="offers" tab={tab}>
        {copyBox('offerClipboard', OFFER_KEYS, 'quảng cáo, ưu đãi')}
        <Check label="Hiển thị section này trên web (bỏ tick để ẩn, nội dung vẫn được giữ)" {...bind('offerShow')} />
        {heading('offerHeading')}
        <Text label="Lời giới thiệu ngắn (không bắt buộc)" area rows={3} {...bind('offerLead')} maxLength={300} />
        <Check label="Hiện khung FLASH SALE dưới slider ảnh" {...bind('flashShow')} />
        <Text label="Nhãn khung (vd FLASH SALE)" {...bind('flashLabel')} maxLength={30} />
        <Text label="Tên hiển thị sản phẩm" area rows={2} {...bind('flashTitle')} maxLength={200} />
        <Num label="Giá flash sale (đ)" {...bind('flashPrice')} />
        <Num label="Giá cũ gạch ngang (đ)" {...bind('flashOldPrice')} />
        <Text label="Đã bán (vd 89k+)" {...bind('flashSold')} maxLength={30} />
        <Text label="Kết thúc lúc (YYYY-MM-DDTHH:MM, để trống = đếm ngược tới nửa đêm mỗi ngày)" {...bind('flashEnd')} maxLength={16} />
        <MediaInput label="Banner quảng cáo (ảnh hoặc video, không bắt buộc)" {...bind('offerBanner')} />
        <List title="Các ưu đãi / quảng cáo (nhãn, tiêu đề, nội dung, ảnh hoặc video)" {...list('offerItems')} bulk="src" max={12} blank={{ tag: '', title: '', text: '', src: '' }} addLabel="Thêm ưu đãi">
          {(o, change) => (
            <>
              <Text label="Nhãn nhỏ (vd QUÀ TẶNG, GIẢM 20%)" value={o.tag} onChange={(tag) => change({ tag })} maxLength={30} />
              <Text label="Tiêu đề" value={o.title} onChange={(title) => change({ title })} maxLength={120} />
              <Text label="Nội dung" area rows={3} value={o.text} onChange={(text) => change({ text })} maxLength={600} />
              <MediaInput label="Ảnh / video" value={o.src} onChange={(src) => change({ src })} />
            </>
          )}
        </List>
        <Check label="Hiện các sản phẩm mua kèm (lấy từ mục Sản phẩm mua kèm) trong khu này" {...bind('offerAddons')} />
      </Group>

      <Group id="detail" tab={tab}>
        {heading('detailHeading')}
        <MediaInput label="Ảnh chi tiết chính" value={p.detailImage} onChange={(v) => set({ detailImage: v })} />
        {titled('specs', 'Thông số')}
        <List title="Đoạn mô tả thêm (tiêu đề, bài viết, ảnh/video)" {...list('blocks')} bulk="src" blank={{ title: '', text: '', src: '', caption: '' }} addLabel="Thêm đoạn">
          {(b, change) => (
            <>
              <Text label="Tiêu đề" value={b.title} onChange={(title) => change({ title })} />
              <Text label="Nội dung" area rows={6} value={b.text} onChange={(text) => change({ text })} maxLength={3000} />
              <MediaInput label="Ảnh / video" value={b.src} onChange={(src) => change({ src })} />
              <Text label="Chú thích ảnh" value={b.caption} onChange={(caption) => change({ caption })} maxLength={160} />
            </>
          )}
        </List>
      </Group>

      <Group id="features" tab={tab}>
        {heading('featuresHeading')}
        {titled('features', 'Điểm nổi bật', true, 'Ảnh (thay cho biểu tượng, đẹp nhất là ảnh ngang tỉ lệ 4:3)')}
      </Group>

      <Group id="size" tab={tab}>
        {heading('sizeHeading')}
        <MediaInput label="Bảng chọn size" value={p.sizeImage} onChange={(v) => set({ sizeImage: v })} />
      </Group>

      <Group id="policy" tab={tab}>
        {heading('policyHeading')}
        <MediaInput label="Ảnh chính sách đổi trả, bảo hành" value={p.policyImage} onChange={(v) => set({ policyImage: v })} />
      </Group>

      <Group id="order" tab={tab}>
        {heading('orderHeading')}
        {lines('orderPoints', 'Cam kết cạnh form đặt hàng (hiện trên máy tính)')}
        <Check label="Tắt khung ưu đãi góc dưới trái" {...bind('toastsHidden')} />
        {lines('toasts', 'Nội dung khung ưu đãi (để trống sẽ lấy từ gói giá và chính sách)')}
      </Group>

      <Group id="reviews" tab={tab}>
        {copyBox('reviewClipboard', REVIEW_KEYS, 'đánh giá khách hàng')}
        {heading('reviewHeading')}
        {pictures('reviewImages', 'Ảnh / video khách gửi', false)}
        <List title="Lời đánh giá (bấm vào từng dòng để sửa; trang hiện 5 nhận xét mỗi trang)" {...list('reviews')} blank={{ name: '', avatar: '', text: '', stars: 5, variant: '', date: '' }} max={200} addLabel="Thêm đánh giá">
          {(item, change) => (
            <>
              <Text label="Tên khách (để trống sẽ hiện: Khách hàng đã mua)" value={item.name} onChange={(name) => change({ name })} maxLength={60} />
              <MediaInput imageOnly label="Ảnh đại diện (để trống sẽ hiện chữ cái đầu của tên)" value={item.avatar} onChange={(avatar) => change({ avatar })} />
              <Text label="Nội dung đánh giá (bắt buộc)" area value={item.text} onChange={(text) => change({ text })} maxLength={500} />
              {/* Hiện 3 ô, điền gần hết thì mở thêm, tối đa 6 */}
              {[1, 2, 3, 4, 5, 6].filter((n) => n <= 3 || item[`photo${n}`] || item[`photo${n - 1}`]).map((n) => (
                <MediaInput key={n} label={`Ảnh / video kèm theo ${n}`} value={item[`photo${n}`]} onChange={(src) => change({ [`photo${n}`]: src })} />
              ))}
              <Num label="Số sao (1–5)" value={item.stars ?? 5} onChange={(stars) => change({ stars })} />
              <Text label="Phân loại đã mua (vd Nâu, size 41)" value={item.variant} onChange={(variant) => change({ variant })} maxLength={60} />
              <Text label="Ngày đánh giá" type="date" value={item.date} onChange={(date) => change({ date })} />
            </>
          )}
        </List>
      </Group>

      <Group id="card" tab={tab}>
        <MediaInput label="Ảnh thẻ bảo hành (hiện ở cuối trang; để trống thì ẩn)" imageOnly value={p.warrantyCard} onChange={(v) => set({ warrantyCard: v })} />
      </Group>

      <Group id="contact" tab={tab}>
        <div className="fields">
          <Text label="Tên shop (chữ logo ở đầu trang, chân trang, thẻ fanpage)" {...sub('contact', 'shopName')} />
          <Text label="Mã GTM của riêng sản phẩm này (vd GTM-ABC1234). Để trống thì dùng mã chung ở tab Tài khoản" {...sub('contact', 'gtmId')} />
          <Text label="Mã chuyển đổi Google Ads (send_to, vd AW-18537289740/9inlCO-xutIdEIywoodF). Để trống nếu không chạy" {...sub('contact', 'adsConversion')} />
          <MediaInput label="Logo shop (ảnh tròn)" imageOnly {...sub('contact', 'shopLogo')} />
          <Text label="Tỉnh / thành của shop" {...sub('contact', 'shopCity')} />
          <Text label="Link fanpage (https://…; để trống thì ẩn thẻ shop)" {...sub('contact', 'fanpage')} />
          <Text label="Khẩu hiệu cuối trang" {...sub('contact', 'slogan')} />
          <Text label="Số điện thoại" {...sub('contact', 'phone')} />
          <Text label="Email" {...sub('contact', 'email')} />
          <Text label="Địa chỉ" {...sub('contact', 'address')} />
          <Text label="Giờ làm việc" {...sub('contact', 'hours')} />
        </div>
      </Group>
      </div>

      </div>
      <LivePreview product={p} part={part} />
      </div>

      <div className="savebar">
        {message.error && <span className="bad" role="alert">{message.error}</span>}
        {message.ok && <span className="good" role="status">{message.ok}</span>}
        <button type="button" className="btn primary" disabled={busy} onClick={save}>{busy ? 'Đang lưu...' : 'Lưu sản phẩm'}</button>
      </div>
    </>
  );
}
