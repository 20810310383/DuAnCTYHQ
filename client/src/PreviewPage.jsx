import { Component, useEffect, useState } from 'react';
import ProductPage from './ProductPage.jsx';
import { youtubeId, mediaType } from '../../shared/media.js';
import './preview.css';

// Trang /xem-truoc: hiển thị bản nháp đang nhập trong trang quản trị (nằm trong iframe)

const text = (v) => String(v ?? '').trim();
const rows = (list) => (Array.isArray(list) ? list : []);

const image = (v) => (/^\/(images|api\/images)\/[\w-]+(\.\w+)?$/.test(text(v)) ? text(v) : '');
const media = (v) => {
  const url = text(v);
  const id = youtubeId(url);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  if (mediaType(url) === 'video') return url;
  return image(url);
};
const withMedia = (list) => rows(list).map((r) => ({ ...r, src: media(r.src) })).filter((r) => r.src);
const titled = (list) => rows(list).filter((r) => text(r.title) || text(r.text));
const withId = (list) => rows(list).map((r, i) => ({ ...r, id: r.id || `nhap-${i}` }));

// Làm sạch bản nháp giống cách server lưu, để xem trước đúng như sau khi lưu
function toProduct(d) {
  const sizes = [...new Set(text(d.sizesText).split(',').map((s) => s.trim()).filter(Boolean))]
    .map((s) => (/^[1-9]\d{0,3}$/.test(s) ? Number(s) : s));
  if (sizes.every((s) => typeof s === 'number')) sizes.sort((a, b) => a - b);

  const tiers = rows(d.tiers)
    .map((t) => ({ ...t, qty: Number(t.qty) || 0, total: Number(t.total) || 0, shipping: Number(t.shipping) || 0 }))
    .filter((t) => t.qty > 0)
    .filter((t, i, all) => all.findIndex((x) => x.qty === t.qty) === i)
    .sort((a, b) => a.qty - b.qty);

  return {
    ...d,
    unit: text(d.unit) || 'sản phẩm',
    price: Number(d.price) || 0,
    originalPrice: Number(d.originalPrice) || 0,
    discountPercent: Number(d.discountPercent) || 0,
    promoEndsAt: Number.isNaN(Date.parse(d.promoEndsAt)) ? null : d.promoEndsAt,
    tags: text(d.tagsText).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6),
    sizes,
    tiers: tiers.length ? tiers : [{ qty: 1, total: 0, shipping: 0 }],
    colors: withId(d.colors).filter((c) => text(c.name)),
    addons: withId(d.addons).map((a) => ({ ...a, price: Number(a.price) || 0, image: media(a.image) })),
    slides: withMedia(d.slides).map((s) => ({ ...s, fit: ['contain', 'cover', 'contain dark'].includes(s.fit) ? s.fit : 'contain' })),
    detailPhotos: withMedia(d.detailPhotos),
    workshopPhotos: withMedia(d.workshopPhotos),
    reviewImages: withMedia(d.reviewImages),
    detailImage: media(d.detailImage),
    sizeImage: media(d.sizeImage),
    trust: rows(d.trust).map((r) => ({ ...r, image: image(r.image) })).filter((r) => r.image || text(r.title) || text(r.text)),
    features: rows(d.features).map((r) => ({ ...r, image: image(r.image) })).filter((r) => r.image || text(r.title) || text(r.text)),
    specs: titled(d.specs),
    policyImage: media(d.policyImage),
    warrantyCard: media(d.warrantyCard),
    policies: titled(d.policies),
    reviews: rows(d.reviews).filter((r) => text(r.text)),
    orderPoints: rows(d.orderPoints).filter((r) => text(r.text)),
    toasts: rows(d.toasts).filter((r) => text(r.text)),
    blocks: rows(d.blocks).map((b) => ({ ...b, src: media(b.src) })).filter((b) => text(b.title) || text(b.text) || b.src),
    contact: d.contact ?? {},
  };
}

// Dữ liệu đang gõ dở có thể gây lỗi hiển thị: không để trắng cả khung xem trước
class Guard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.draft !== this.props.draft) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? <p className="page-note">Chưa xem trước được, hãy nhập tiếp thông tin.</p> : this.props.children;
  }
}

export default function PreviewPage() {
  const [draft, setDraft] = useState(null);
  const [focus, setFocus] = useState(null);
  const [missing, setMissing] = useState('');

  useEffect(() => {
    const receive = (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === 'preview-draft') setDraft(e.data.product);
      if (e.data?.type === 'preview-focus') setFocus({ selector: e.data.selector, label: e.data.label });
    };
    // Chỉ để xem: không cho gửi đơn hàng hay chuyển trang
    const block = (e) => {
      if (e.type === 'submit' || e.target.closest?.('a')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('message', receive);
    document.addEventListener('submit', block, true);
    document.addEventListener('click', block, true);
    window.parent.postMessage({ type: 'preview-ready' }, window.location.origin);
    return () => {
      window.removeEventListener('message', receive);
      document.removeEventListener('submit', block, true);
      document.removeEventListener('click', block, true);
    };
  }, []);

  // Khung viền đánh dấu phần đang sửa
  const loaded = Boolean(draft);
  useEffect(() => {
    if (!loaded || !focus) return undefined;
    const element = document.querySelector(focus.selector);
    setMissing(element ? '' : focus.label);
    if (!element) return undefined;
    element.classList.add('pv-focus');
    element.dataset.pvLabel = focus.label;
    const sticky = element.matches('.topbar') ? 0 : (document.querySelector('.topbar')?.offsetHeight ?? 0);
    const top = element.getBoundingClientRect().top + window.scrollY - sticky - 34;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    return () => element.classList.remove('pv-focus');
  }, [focus, loaded]);

  // Phần vừa được nhập dữ liệu thì mới xuất hiện: đánh dấu lại
  useEffect(() => {
    if (missing && focus && document.querySelector(focus.selector)) setFocus({ ...focus });
  }, [draft, missing, focus]);

  if (!draft) return <p className="page-note">Đang tải bản xem trước...</p>;

  return (
    <>
      <Guard draft={draft}>
        <ProductPage product={toProduct(draft)} products={[]} />
      </Guard>
      {missing && <p className="pv-missing">Phần “{missing}” đang trống nên chưa hiện trên web. Nhập thông tin để xem.</p>}
    </>
  );
}
