// Menu bên trái của trang sửa sản phẩm. Tên đặt theo đúng thứ khách nhìn thấy trên web, xếp từ trên xuống.
// pv, pvLabel: phần tương ứng trên khung xem trước; keywords: từ khóa thêm cho ô tìm.
export const MENU = [
  {
    group: 'Thông tin bán hàng',
    items: [
      { id: 'main', name: 'Tên, giá, khuyến mãi', hint: 'Giới thiệu, đã bán, thanh khuyến mãi', pv: '.hero', pvLabel: 'Đầu trang: tên, giá, giới thiệu', keywords: 'ẩn hiện sản phẩm sku đơn vị giảm giá giá gốc sao nhãn đếm ngược' },
      { id: 'options', name: 'Màu, size, gói giá', hint: 'Khách chọn trong form đặt hàng', pv: '#dat-hang', pvLabel: 'Lựa chọn trong form đặt hàng', keywords: 'số lượng combo phí ship vận chuyển màu sắc kích cỡ' },
      { id: 'addons', name: 'Sản phẩm mua kèm', hint: 'Bán thêm khi khách đặt', pv: '#addons', pvLabel: 'Mua kèm trong form đặt hàng', keywords: 'thắt lưng phụ kiện bán thêm' },
    ],
  },
  {
    group: 'Nội dung trang (từ trên xuống)',
    items: [
      { id: 'slides', name: 'Ảnh đầu trang', hint: 'Ảnh, video lướt ở trên cùng', pv: '.hero', pvLabel: 'Ảnh / video đầu trang', keywords: 'slide banner hình đại diện video' },
      { id: 'trust', name: 'Ô cam kết', hint: 'Các ô ngay dưới giá', pv: '.trust', pvLabel: 'Các ô cam kết dưới giá', keywords: 'biểu tượng icon đổi trả kiểm tra hàng' },
      { id: 'gallery', name: 'Ảnh thật, xưởng', hint: 'Ảnh cận cảnh và xưởng sản xuất', pv: '#trai-nghiem', pvLabel: 'Ảnh cận cảnh và xưởng', keywords: 'video thực tế trải nghiệm' },
      { id: 'compare', name: 'So sánh thật – giả', hint: 'Bảng so với hàng nhái', pv: '.compare', pvLabel: 'So sánh thật – giả', keywords: 'hàng giả tiêu chí đối chiếu' },
      { id: 'offers', name: 'Quảng cáo, ưu đãi', hint: 'Banner, quà tặng, khuyến mãi', pv: '.offers', pvLabel: 'Khu quảng cáo và mua kèm', keywords: 'video giảm giá quà' },
      { id: 'detail', name: 'Mô tả, thông số', hint: 'Bài viết và bảng thông số', pv: '#chi-tiet', pvLabel: 'Mô tả chi tiết', keywords: 'chi tiết chất liệu bài viết' },
      { id: 'features', name: 'Điểm nổi bật', hint: 'Các điểm mạnh của sản phẩm', pv: '.features', pvLabel: 'Điểm nổi bật', keywords: 'ưu điểm tính năng' },
      { id: 'size', name: 'Bảng chọn size', hint: 'Ảnh hướng dẫn đo size', pv: '#chon-size', pvLabel: 'Hướng dẫn chọn size', keywords: 'kích cỡ đo chân' },
      { id: 'policy', name: 'Chính sách bảo hành', hint: 'Ảnh đổi trả, bảo hành', pv: '#bao-hanh', pvLabel: 'Chính sách đổi trả, bảo hành', keywords: 'đổi hàng trả hàng' },
      { id: 'order', name: 'Form đặt hàng', hint: 'Cam kết, khung ưu đãi góc trái', pv: '#dat-hang', pvLabel: 'Phần đặt hàng', keywords: 'mua hàng thông báo popup toast' },
      { id: 'reviews', name: 'Đánh giá của khách', hint: 'Ảnh và lời nhận xét', pv: '#danh-gia', pvLabel: 'Đánh giá của khách', keywords: 'review feedback bình luận sao video' },
      { id: 'card', name: 'Thẻ bảo hành', hint: 'Ảnh thẻ ở cuối trang', pv: '#the-bao-hanh', pvLabel: 'Thẻ bảo hành cuối trang', keywords: '' },
      { id: 'contact', name: 'Liên hệ, chân trang', hint: 'Điện thoại, fanpage, địa chỉ', pv: '.footer', pvLabel: 'Liên hệ ở chân trang', keywords: 'số điện thoại sđt hotline logo shop email facebook zalo giờ làm việc khẩu hiệu footer' },
    ],
  },
];

export const SECTIONS = Object.fromEntries(MENU.flatMap((g) => g.items).map((s) => [s.id, s]));
