import { useEffect, useRef, useState } from 'react';
import { money } from '../utils.js';

// Modal chúc mừng sau khi đặt đơn. Hoạt hình lấy từ public/Success.json (Lottie).
export default function OrderSuccess({ order, contactPhone, onClose }) {
  const dialog = useRef(null);
  const title = useRef(null);
  const anim = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    title.current.focus(); // không để trình duyệt tự nhảy xuống nút bấm cuối modal
  }, []);

  useEffect(() => {
    let player;
    let cancelled = false;
    // Chỉ tải thư viện khi có đơn, trang chính không nặng thêm
    import('lottie-web/build/player/lottie_light')
      .then(({ default: lottie }) => {
        if (cancelled) return;
        player = lottie.loadAnimation({
          container: anim.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          path: '/Success.json',
        });
      })
      .catch(() => {}); // không tải được thì còn dấu ✓ vẽ bằng CSS
    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, []);

  const copy = () => {
    navigator.clipboard?.writeText(order.code).then(() => setCopied(true)).catch(() => {});
  };

  return (
    <dialog
      ref={dialog}
      className="order-modal"
      aria-labelledby="om-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current.close()}
    >
      <div className="om-box">
        <button type="button" className="om-x" aria-label="Đóng" onClick={() => dialog.current.close()}>×</button>
        <div className="om-hero">
          <div className="om-anim" ref={anim} aria-hidden="true" />
        </div>

        <div className="om-body">
          <h2 id="om-title" ref={title} tabIndex={-1}>Đặt hàng thành công!</h2>
          <p className="om-lead">Cảm ơn <b>{order.name.trim()}</b> đã tin tưởng. Shop đã nhận được đơn của bạn.</p>

          <div className="om-ticket">
            <div className="om-code">
              <span>Mã đơn hàng</span>
              <b>#{order.code}</b>
              <button type="button" onClick={copy}>{copied ? 'Đã chép ✓' : 'Sao chép'}</button>
            </div>
            <dl>
              <div><dt>Sản phẩm</dt><dd>{order.item}</dd></div>
              {order.options && <div><dt>Phân loại</dt><dd>{order.options}</dd></div>}
              {order.addons.length > 0 && <div><dt>Mua kèm</dt><dd>{order.addons.join(', ')}</dd></div>}
              <div><dt>Thanh toán</dt><dd>Khi nhận hàng</dd></div>
              <div className="om-total"><dt>Tổng tiền</dt><dd>{money(order.total)}</dd></div>
            </dl>
          </div>

          <ol className="om-steps">
            <li className="done"><b>Đã nhận đơn</b></li>
            <li><b>Gọi xác nhận</b><span>{order.phone}</span></li>
            <li><b>Giao hàng</b><span>Nhận rồi trả tiền</span></li>
          </ol>

          <button type="button" className="om-ok" onClick={() => dialog.current.close()}>Hoàn tất</button>
          {contactPhone && (
            <p className="om-help">Cần đổi thông tin? Gọi <a href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}>{contactPhone}</a></p>
          )}
        </div>
      </div>
    </dialog>
  );
}
