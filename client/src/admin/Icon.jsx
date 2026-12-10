// Icon nét mảnh dùng cho header và menu mục (khung 24x24)
const PATHS = {
  // header
  home: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-6h4v6',
  orders: 'M7 4h10l2 4v12H5V8zM5 8h14M9 12h6',
  customers: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M17.5 14.500c2 .8 3.500 2.8 3.500 5.500',
  products: 'M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-3.5 3-6 7-6s7 2.500 7 6',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  // các mục của sản phẩm
  main: 'M3 12V4h8l9 9-8 8zM7.5 8.500h.01',
  options: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4.500v5M8 14.500v5',
  addons: 'M12 8v8M8 12h8M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  slides: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01',
  trust: 'M12 3 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6zM9 12l2 2 4-4',
  gallery: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  compare: 'M12 4v16M5 8h14M5 8l-3 7h6zM19 8l-3 7h6zM8 20h8',
  offers: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S9 3 7 5s5 2 5 2 7 0 5-2-5 2-5 2z',
  detail: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  features: 'm12 3 2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.9z',
  size: 'M3 15 15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2',
  policy: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.500 12l2.500 2.500 4.500-5',
  order: 'M3 4h2l2.500 11h10l2.500-8H6M9 20h.01M17 20h.01',
  reviews: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  card: 'M3 6h18v12H3zM3 10h18M7 14h4',
  contact: 'M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z',
};

export default function Icon({ name }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
