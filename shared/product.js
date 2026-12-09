// Dữ liệu của sản phẩm đầu tiên. Server chỉ nạp vào MongoDB (collection "products") khi chưa có sản phẩm nào;
// sau đó thêm SKU, sửa giá / nội dung ở trang quản trị /admin (mục "Sản phẩm") là web tự cập nhật.
export const defaultProduct = {
  slug: 'dep-da-bo-k255',
  sku: 'K255',
  published: true,
  sortOrder: 0,
  unit: 'đôi',
  name: 'Dép da bò K255',
  tagline: 'êm chân từng bước',
  price: 169000,
  originalPrice: 379000,
  discountPercent: 45,
  rating: '4.9',
  reviewCount: 6258,
  soldCount: 128226,
  // null = đồng hồ đếm đến hết ngày (giờ Việt Nam). Hoặc đặt mốc cụ thể, vd "2026-12-31T23:59:59+07:00"
  promoEndsAt: null,
  priceHeading: { kicker: 'ƯU ĐÃI CHỈ HÔM NAY', title: 'Mua càng nhiều, càng tiết kiệm' },
  tiers: [
    { qty: 1, total: 169000, shipping: 30000, note: '+ 30.000đ phí ship' },
    { qty: 2, total: 318000, shipping: 0, note: 'Miễn phí vận chuyển', best: true },
    { qty: 3, total: 447000, shipping: 0, note: 'Chỉ 149.000đ / đôi' },
    { qty: 4, total: 556000, shipping: 0, note: 'Chỉ 139.000đ / đôi' },
  ],
  colors: [
    { id: 'den', name: 'Đen', hex: '#17130f', image: '/images/mau-den.webp' },
    { id: 'nau', name: 'Nâu', hex: '#5b3623', image: '/images/mau-nau.webp' },
    { id: 'xam', name: 'Xám', hex: '#6d6c6a', image: '/images/mau-xam.webp' },
  ],
  sizes: [38, 39, 40, 41, 42, 43],

  // Sản phẩm mua kèm (gửi sang Sandbox ở trường form_item100)
  addonTitle: 'CHỌN MUA THÊM THẮT LƯNG DA NAM KHÓA TỰ ĐỘNG',
  addons: [
    { id: 'that-lung-da', label: '1 DÂY THẮT LƯNG DA: 75K', price: 75000, image: '', enabled: true },
  ],

  tags: ['Đế khâu thủ công', 'Da bò thật'],
  slides: [
    { src: '/images/mau-nau.webp', title: 'Dép da bò K255 · Nâu', text: 'Da bò thật 100%', fit: 'contain' },
    { src: '/images/mau-den.webp', title: 'Dép da bò K255 · Đen', text: 'Đế khâu thủ công', fit: 'contain' },
    { src: '/images/mau-xam.webp', title: 'Dép da bò K255 · Xám', text: 'Dễ phối đồ', fit: 'contain' },
    { src: '/images/doi-song-1.webp', title: 'Sang trọng khi ở nhà', text: 'Êm chân từng bước', fit: 'cover' },
    { src: '/images/doi-song-4.webp', title: 'Tự tin xuống phố', text: 'Đế chống trơn trượt', fit: 'cover' },
    { src: '/images/khang-nuoc.webp', title: 'Không ngại mưa ướt', text: 'Chống thấm nước, không bong tróc', fit: 'contain dark' },
    { src: '/images/doi-song-3.webp', title: 'Đi cả ngày không mỏi', text: 'Đế cao su nguyên khối', fit: 'cover' },
  ],
  lead: 'Da bò cao cấp, khâu tay 100%, đế cao su nguyên khối có rãnh chống trơn. Đẹp như ảnh, bền theo thời gian.',
  promoText: 'Freeship từ 2 đôi · Kết thúc sau',
  trust: [
    { icon: '🚚', title: 'Freeship', text: 'Từ 2 đôi, giao 3–5 ngày' },
    { icon: '👀', title: 'Xem hàng trước', text: 'Hài lòng mới trả tiền' },
    { icon: '🔁', title: 'Đổi trả 7 ngày', text: 'Đổi size, đổi màu' },
    { icon: '🛡️', title: 'Bảo hành 1 năm', text: 'Lỗi nhà sản xuất' },
  ],
  featuresHeading: { kicker: 'VÌ SAO NÊN CHỌN K255', title: 'Da bò thật, khâu tay từng đường chỉ' },
  features: [
    { icon: '🐂', title: 'Da bò cao cấp', text: 'Chống nhăn, chống thấm nước, không bong tróc.' },
    { icon: '🧵', title: 'Khâu tay 100%', text: 'Đế khâu thủ công, quai chắc chắn, không lo bung keo.' },
    { icon: '☁️', title: 'Đế êm, chống trơn', text: 'Đế cao su nguyên khối có rãnh, đi cả ngày không mỏi chân.' },
    { icon: '👨‍👦', title: 'Hợp mọi lứa tuổi', text: 'Size 38–43, ba màu đen, nâu, xám dễ phối đồ.' },
  ],
  detailHeading: { kicker: 'CHI TIẾT SẢN PHẨM', title: 'Cấu tạo từng lớp của K255' },
  detailImage: '/images/cau-tao.webp',
  specs: [
    { title: 'Quai', text: 'da bò, chống nước, chống nhăn, không bong tróc.' },
    { title: 'Lót trong', text: 'mềm, không cọ xát gây đau chân, khô nhanh.' },
    { title: 'Mặt đế', text: 'lớp da êm chân.' },
    { title: 'Viền', text: 'khâu tay thủ công quanh đế, bền chắc.' },
    { title: 'Đế ngoài', text: 'cao su đúc nguyên khối, rãnh chống trơn, chịu mài mòn.' },
  ],
  detailPhotos: [
    { src: '/images/can-canh-nau.webp', caption: 'Vân da rõ nét, đường chỉ đều tay' },
    { src: '/images/can-canh-den.webp', caption: 'Quai ôm chân, form chắc chắn' },
    { src: '/images/doi-song-2.webp', caption: 'Đi nhà, đi chơi, đi làm đều hợp' },
  ],
  workshopPhotos: [
    { src: '/images/xuong-1.webp', caption: '' },
    { src: '/images/xuong-2.webp', caption: '' },
  ],
  // Khối mô tả thêm: { title, text, src (ảnh / video), caption }
  blocks: [],
  sizeHeading: { kicker: 'HƯỚNG DẪN CHỌN SIZE', title: 'Đo chiều dài bàn chân để chọn đúng size' },
  sizeImage: '/images/chon-size.webp',
  policyHeading: { kicker: 'BẢO HÀNH & ĐỔI TRẢ', title: 'Yên tâm mua, có Kalamita lo' },
  policies: [
    { title: 'Bảo hành 1 năm', text: 'Bảo hành 12 tháng cho các lỗi do nhà sản xuất.' },
    { title: 'Đổi trả 7 ngày', text: 'Đổi 1 lần trong 7 ngày kể từ khi nhận hàng: đổi size, đổi màu.' },
    { title: 'Kiểm tra hàng khi nhận', text: 'Được mở xem hàng trước khi thanh toán cho bưu tá.' },
    { title: 'Giao hàng toàn quốc', text: 'Nhận hàng sau 3–5 ngày. Miễn phí vận chuyển khi mua từ 2 đôi.' },
  ],
  reviewHeading: { kicker: 'KHÁCH HÀNG NÓI GÌ', title: '4.9/5 từ hơn 6.000 đánh giá' },
  reviewImages: [1, 2, 3, 4, 5, 6].map((n) => ({ src: `/images/khach-${n}.webp` })),
  reviews: [
    { text: 'Dép đẹp y như quảng cáo, đi êm chân, vừa vặn. Đóng gói cẩn thận.' },
    { text: 'Shop uy tín, giao đúng hẹn, được xem hàng rồi mới trả tiền nên rất yên tâm.' },
    { text: 'Da mềm, quai chắc, đế chống trơn đi trời mưa vẫn tự tin.' },
  ],
  orderHeading: { kicker: 'ĐẶT HÀNG NHANH', title: 'Điền thông tin, nhận hàng rồi mới trả tiền' },
  orderPoints: [
    { text: 'Được xem hàng trước khi thanh toán' },
    { text: 'Đổi size, đổi màu trong 7 ngày' },
    { text: 'Bảo hành 1 năm lỗi nhà sản xuất' },
  ],
  contact: {
    slogan: 'Dép da bò khâu tay, êm chân, bền đẹp.',
    phone: '0845.637.386',
    email: 'astrakamira@gmail.com',
    address: 'Khu đô thị HUB, Sơn Tây, Hà Nội',
    hours: '8h00–22h00 thứ Hai đến Chủ Nhật',
  },
};
