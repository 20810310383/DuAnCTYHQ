import { useEffect, useRef, useState } from 'react';
import Loading from './components/Loading.jsx';
import { defaultProduct } from '../../shared/product.js';
import ProductPage from './ProductPage.jsx';
import { navigate, productPath } from './router.js';
import { registerSizes } from './components/pic.js';

// Dữ liệu server nhúng sẵn trong trang: hiện được ngay, không phải chờ gọi API
const boot = (() => {
  try {
    const data = JSON.parse(document.getElementById('product-data').textContent);
    registerSizes(data.product.imageSizes);
    return data;
  } catch {
    return null; // chạy dev (vite) không có dữ liệu nhúng
  }
})();

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
  return res.json();
};

export default function Store({ path }) {
  // "/<slug>"; vẫn nhận link cũ dạng "/san-pham/<slug>"
  const wanted = path.match(/^\/(?:san-pham\/)?([^/]+)\/?$/)?.[1] ?? '';
  const legacy = path.startsWith('/san-pham/');
  const [list, setList] = useState(boot?.products ?? null); // các SKU đang hiển thị
  const [loaded, setLoaded] = useState(boot && { slug: boot.slug, product: boot.product }); // { slug, product }
  const fresh = useRef(boot?.slug); // dữ liệu nhúng chỉ dùng cho lần mở đầu

  useEffect(() => {
    if (boot) return;
    getJson('/api/products').then(setList).catch(() => setList([]));
  }, []);

  const slug = wanted || (list ? list[0]?.slug || defaultProduct.slug : '');

  useEffect(() => {
    if (!slug) return undefined;
    if (fresh.current === slug) return undefined;
    fresh.current = null;
    let stale = false;
    getJson(`/api/products/${slug}`)
      .then((product) => {
        if (stale) return;
        registerSizes(product.imageSizes);
        // link cũ (sản phẩm đã đổi tên) thì đổi thanh địa chỉ sang đường dẫn mới
        const moved = wanted && (legacy || product.slug !== wanted);
        setLoaded({ slug: moved ? product.slug : slug, product });
        if (moved) navigate(productPath(product.slug), { replace: true });
      })
      .catch((error) => {
        if (stale) return;
        if (error.status === 404 && wanted) navigate('/', { replace: true });
        else setLoaded({ slug, product: defaultProduct }); // API chưa sẵn sàng thì giữ dữ liệu mặc định
      });
    return () => {
      stale = true;
    };
  }, [slug, wanted, legacy]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  const product = loaded && loaded.slug === slug ? loaded.product : null;

  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} | ${product.contact?.shopName || 'Kalamita'}`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', product.lead || product.name);
  }, [product]);

  if (!product) return <Loading text="Đang tải sản phẩm..." />;

  // key theo slug: đổi SKU thì màu, size, số lượng, mua kèm được đặt lại từ đầu
  return <ProductPage key={product.slug} product={product} products={list ?? []} />;
}
