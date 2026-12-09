
import { useEffect, useState } from 'react';
import './OfferToast.css';
// 50 dữ liệu thông báo mẫu
const ORDERS = [
  { name: 'Nguyễn Cẩm Tú', phone: '0986532xxx', qty: 2, left: 53 },
  { name: 'Trần Minh Anh', phone: '0918273xxx', qty: 1, left: 52 },
  { name: 'Lê Thị Hồng', phone: '0974561xxx', qty: 3, left: 51 },
  { name: 'Phạm Ngọc Lan', phone: '0869234xxx', qty: 2, left: 50 },
  { name: 'Hoàng Thu Hà', phone: '0983125xxx', qty: 1, left: 49 },
  { name: 'Đỗ Thị Mai', phone: '0905678xxx', qty: 4, left: 48 },
  { name: 'Vũ Thanh Huyền', phone: '0938126xxx', qty: 2, left: 47 },
  { name: 'Bùi Phương Thảo', phone: '0967231xxx', qty: 1, left: 46 },
  { name: 'Ngô Quỳnh Trang', phone: '0856342xxx', qty: 3, left: 45 },
  { name: 'Đặng Thu Phương', phone: '0987654xxx', qty: 2, left: 44 },

  { name: 'Nguyễn Thị Hương', phone: '0912345xxx', qty: 1, left: 43 },
  { name: 'Trần Ngọc Diệp', phone: '0978123xxx', qty: 2, left: 42 },
  { name: 'Phan Minh Châu', phone: '0908765xxx', qty: 3, left: 41 },
  { name: 'Lý Thanh Tâm', phone: '0865123xxx', qty: 1, left: 40 },
  { name: 'Đinh Thị Ngọc', phone: '0934567xxx', qty: 2, left: 39 },
  { name: 'Mai Phương Linh', phone: '0981234xxx', qty: 4, left: 38 },
  { name: 'Cao Thị Nhung', phone: '0915678xxx', qty: 1, left: 37 },
  { name: 'Võ Ngọc Ánh', phone: '0973456xxx', qty: 2, left: 36 },
  { name: 'Dương Thu Trang', phone: '0856789xxx', qty: 3, left: 35 },
  { name: 'Lương Thị Vân', phone: '0902345xxx', qty: 1, left: 34 },

  { name: 'Nguyễn Hà My', phone: '0968123xxx', qty: 2, left: 33 },
  { name: 'Trần Thị Yến', phone: '0984567xxx', qty: 1, left: 32 },
  { name: 'Phạm Thu Hiền', phone: '0916789xxx', qty: 3, left: 31 },
  { name: 'Hoàng Ngọc Mai', phone: '0863456xxx', qty: 2, left: 30 },
  { name: 'Bùi Thị Thanh', phone: '0971234xxx', qty: 1, left: 29 },
  { name: 'Đỗ Minh Nguyệt', phone: '0906789xxx', qty: 4, left: 28 },
  { name: 'Vũ Thị Hạnh', phone: '0935678xxx', qty: 2, left: 27 },
  { name: 'Ngô Minh Thư', phone: '0982345xxx', qty: 1, left: 26 },
  { name: 'Đặng Ngọc Hà', phone: '0851234xxx', qty: 3, left: 25 },
  { name: 'Phan Thị Oanh', phone: '0913456xxx', qty: 2, left: 24 },

  { name: 'Lê Minh Ngọc', phone: '0976789xxx', qty: 1, left: 23 },
  { name: 'Nguyễn Thùy Dung', phone: '0901234xxx', qty: 2, left: 22 },
  { name: 'Trần Khánh Linh', phone: '0867891xxx', qty: 3, left: 21 },
  { name: 'Phạm Ngọc Bích', phone: '0983456xxx', qty: 1, left: 20 },
  { name: 'Hoàng Thị Loan', phone: '0914567xxx', qty: 2, left: 19 },
  { name: 'Vũ Phương Uyên', phone: '0978901xxx', qty: 4, left: 18 },
  { name: 'Bùi Thu Trang', phone: '0854567xxx', qty: 1, left: 17 },
  { name: 'Đinh Minh Tâm', phone: '0936789xxx', qty: 2, left: 16 },
  { name: 'Lý Thị Hồng', phone: '0903456xxx', qty: 3, left: 15 },
  { name: 'Cao Ngọc Trâm', phone: '0985671xxx', qty: 1, left: 14 },

  { name: 'Mai Thị Hương', phone: '0917890xxx', qty: 2, left: 13 },
  { name: 'Dương Minh Anh', phone: '0972345xxx', qty: 1, left: 12 },
  { name: 'Nguyễn Bảo Châu', phone: '0861234xxx', qty: 3, left: 11 },
  { name: 'Trần Thu Thủy', phone: '0904567xxx', qty: 2, left: 10 },
  { name: 'Phạm Thanh Nga', phone: '0986789xxx', qty: 1, left: 9 },
  { name: 'Lê Thị Kim', phone: '0932345xxx', qty: 4, left: 8 },
  { name: 'Hoàng Minh Thư', phone: '0857891xxx', qty: 2, left: 7 },
  { name: 'Võ Thanh Mai', phone: '0918901xxx', qty: 1, left: 6 },
  { name: 'Đặng Thị Nhàn', phone: '0975678xxx', qty: 3, left: 5 },
  { name: 'Ngô Bảo Ngọc', phone: '0907891xxx', qty: 2, left: 4 },
];

const AVATARS = ['avt1.webp', 'avt2.webp', 'avt3.jpg', 'avt4.jpg', 'avt5.jpg', 'avt6.jpg', 'avt7.jpg', 'avt8.jpg', 'avt9.jpg', 'avt10.jpg'].map((f) => `/images/${f}`);
const rand = (n, not) => {
  let i;
  do i = Math.floor(Math.random() * n); while (n > 1 && i === not);
  return i;
};

export default function OfferToast({ product }) {
  const [index, setIndex] = useState(() => rand(ORDERS.length));
  const [avatar, setAvatar] = useState(() => rand(AVATARS.length));
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    if (closed) return;

    let timer;

    const show = () => {
      setOpen(true);

      timer = setTimeout(() => {
        setOpen(false);

        timer = setTimeout(() => {
          setIndex((i) => rand(ORDERS.length, i));
          setAvatar((a) => rand(AVATARS.length, a));
          show();
        }, 9000);
      }, 6000);
    };

    timer = setTimeout(show, 3000);

    return () => clearTimeout(timer);
  }, [closed]);

  // Không che form đặt hàng
  useEffect(() => {
    const form = document.getElementById('dat-hang');
    if (!form) return;

    const observer = new IntersectionObserver(
      ([e]) => setOrdering(e.isIntersecting),
      { rootMargin: '0px 0px -25% 0px' }
    );

    observer.observe(form);

    return () => observer.disconnect();
  }, []);

  if (closed) return null;

  const order = ORDERS[index];
  const shown = open && !ordering;

  const initials = order.name
    .split(' ')
    .slice(-2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <aside
      className={`offer-toast${shown ? ' show' : ''}`}
      aria-hidden={!shown}
    >
      <div className="offer-toast-avatar">
        <img src={AVATARS[avatar]} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <span>{initials}</span>
      </div>

      <div className="offer-toast-content">
        <div className="offer-toast-title">
          <span>🛒</span>{' '}
          <strong>{order.name}</strong>{' '}
          <span>{order.phone}</span>{' '}
          vừa đặt {order.qty} đôi
        </div>

        <p>
          Còn {order.left} đôi khuyến mại
        </p>
      </div>

      <button
        type="button"
        aria-label="Tắt thông báo"
        onClick={() => setClosed(true)}
      >
        ×
      </button>
    </aside>
  );
}
