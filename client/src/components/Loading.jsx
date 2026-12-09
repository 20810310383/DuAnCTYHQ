import { useEffect, useRef } from 'react';

// Màn hình chờ: hoạt hình Lottie từ public/loading.json (thư viện tải riêng, trang chính không nặng thêm).
export default function Loading({ text = 'Đang tải...' }) {
  const box = useRef(null);

  useEffect(() => {
    let player;
    let cancelled = false;
    import('lottie-web/build/player/lottie_light')
      .then(({ default: lottie }) => {
        if (cancelled || !box.current) return;
        player = lottie.loadAnimation({
          container: box.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          path: '/loading.json',
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, []);

  return (
    <div className="page-loading" role="status" aria-live="polite">
      <div className="page-loading-anim" ref={box} />
      <p>{text}</p>
    </div>
  );
}
