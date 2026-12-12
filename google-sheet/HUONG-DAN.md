# Đổ đơn hàng về Google Sheet

Mỗi đơn khách đặt được lưu vào MongoDB, sau đó tự thêm một dòng vào tab tổng `Tất cả đơn` và tab riêng của mã SKU.
Không cần Google Cloud, không cần thẻ thanh toán.

## 1. Tạo Sheet và dán script
1. Mở https://sheets.new, đặt tên, ví dụ "Đơn hàng K255".
2. Trên menu chọn **Tiện ích mở rộng > Apps Script** (Extensions > Apps Script).
3. Xóa code mẫu, dán toàn bộ nội dung file `Code.gs` (cùng thư mục này), bấm **Lưu**.

## 2. Tạo mã bí mật (GOOGLE_SHEET_SECRET)
1. Chạy lệnh này trên máy để sinh một chuỗi ngẫu nhiên:

       node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"

2. Trong Apps Script: **Cài đặt dự án** (biểu tượng bánh răng) > **Thuộc tính tập lệnh** (Script properties) > **Thêm thuộc tính**.
3. Thuộc tính: `SECRET`, giá trị: chuỗi vừa sinh. Bấm **Lưu**.

## 3. Triển khai để lấy URL (GOOGLE_SHEET_WEBHOOK_URL)
1. Bấm **Triển khai > Tùy chọn triển khai mới** (Deploy > New deployment).
2. Bấm bánh răng cạnh "Chọn loại", chọn **Ứng dụng web** (Web app).
3. Thực thi với tư cách (Execute as): **Tôi** (Me).
4. Người có quyền truy cập (Who has access): **Bất kỳ ai** (Anyone).
5. Bấm **Triển khai**, rồi **Cấp quyền truy cập**. Nếu hiện cảnh báo "Google chưa xác minh ứng dụng này",
   chọn **Nâng cao > Đi tới ... (không an toàn)** — đây là script của chính bạn.
6. Sao chép **URL ứng dụng web**, dạng `https://script.google.com/macros/s/.../exec`.

"Bất kỳ ai" để server gọi được; chỉ yêu cầu có đúng mã bí mật mới ghi được vào Sheet.
Không chia sẻ URL và mã bí mật cho người khác.

## 4. Điền vào file .env (nằm ở thư mục WebsiteCTY)

    GOOGLE_SHEET_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
    GOOGLE_SHEET_SECRET=chuỗi-ở-bước-2

## 5. Kiểm tra
Trong thư mục `WebsiteCTY`:

    npm run test:sheet

Thấy "Thành công" và có dòng TEST trong Sheet là được (xóa dòng đó đi).
Sau đó **tắt và chạy lại server** (`npm start`) để nhận cấu hình mới, rồi đặt thử một đơn trên web.

## Khi có lỗi
| Thông báo | Cách sửa |
|---|---|
| Sai mã bí mật | `SECRET` trong Apps Script phải giống hệt `GOOGLE_SHEET_SECRET` |
| Google không trả về JSON | Dùng đúng URL kết thúc bằng `/exec`, quyền truy cập là "Bất kỳ ai" |

- Sửa `Code.gs` xong phải vào **Triển khai > Quản lý các bản triển khai > Sửa > Phiên bản mới**, URL giữ nguyên.
- Đơn nào chưa lên được Sheet: `npm run sync:sheet` (không bị ghi trùng).
  Lệnh này gửi cả các đơn đặt trước khi bạn cấu hình.

## Tab theo mã SKU
- Đơn có mã SKU được ghi vào tab `Tất cả đơn` và tab `SKU <mã>` (tự tạo khi có đơn đầu tiên). Đơn không có SKU chỉ nằm ở `Tất cả đơn`. Tab `Đơn` cũ tự đổi tên thành `Tất cả đơn`.
- Đổi mã SKU của sản phẩm thì đơn mới vào tab mới, tab cũ giữ nguyên.
- Sửa tay ở một tab (ví dụ thêm ghi chú) không tự cập nhật sang tab kia.
- Chia các đơn đã có trong tab `Tất cả đơn`: trong Apps Script chọn hàm `chiaTheoSku` rồi bấm **Chạy**.

## Cập nhật script cho Sheet đã cài từ trước
1. Mở Sheet > **Tiện ích mở rộng > Apps Script**.
2. Xoá code cũ, dán toàn bộ nội dung `Code.gs` mới. Mã `SECRET` nằm trong Thuộc tính tập lệnh nên không bị mất.
3. Bấm Lưu, rồi vào **Triển khai > Quản lý các bản triển khai > Sửa > Phiên bản mới > Triển khai**. URL giữ nguyên, không phải sửa `.env`.
