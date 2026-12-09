import { lazy, Suspense } from 'react';
import Store from './Store.jsx';
import { usePath } from './router.js';

// Trang quản trị tải riêng, khách mua hàng không phải tải phần này
const Admin = lazy(() => import('./admin/Admin.jsx'));
const PreviewPage = lazy(() => import('./PreviewPage.jsx'));

export default function App() {
  const path = usePath();
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense fallback={<p className="page-note">Đang tải...</p>}>
        <Admin />
      </Suspense>
    );
  }
  if (path === '/xem-truoc') {
    return (
      <Suspense fallback={<p className="page-note">Đang tải...</p>}>
        <PreviewPage />
      </Suspense>
    );
  }
  return <Store path={path} />;
}
