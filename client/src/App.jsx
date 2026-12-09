import { lazy, Suspense } from 'react';
import Loading from './components/Loading.jsx';
import Store from './Store.jsx';
import { usePath } from './router.js';

// Trang quản trị tải riêng, khách mua hàng không phải tải phần này
const Admin = lazy(() => import('./admin/Admin.jsx'));
const PreviewPage = lazy(() => import('./PreviewPage.jsx'));

export default function App() {
  const path = usePath();
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense fallback={<Loading />}>
        <Admin />
      </Suspense>
    );
  }
  if (path === '/xem-truoc') {
    return (
      <Suspense fallback={<Loading />}>
        <PreviewPage />
      </Suspense>
    );
  }
  return <Store path={path} />;
}
