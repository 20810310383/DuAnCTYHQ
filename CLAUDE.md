# Ghi chú cho Claude

- `client/` (Vite + React), `server/` (Express + Mongoose). Server phục vụ `client/dist`: sửa client phải `npx vite build`, sửa server phải khởi động lại.
- Test: `npm test` trong `server/`.
- Tránh tràn ngữ cảnh (lỗi "Autocompact is thrashing"): KHÔNG đọc `node_modules/`, `client/dist/`, `uploads/`, `dia-gioi.json`; tìm bằng Grep rồi chỉ đọc đúng đoạn cần; cắt ngắn output của lệnh (`| tail -n 20`).
- Không `cat`/in nhiều file trong một lệnh; mỗi lần chỉ đọc một file, file dài thì đọc theo đoạn.
- CSS chia nhỏ trong `client/src/styles/` (`styles.css` chỉ là mục lục): chỉ đọc file liên quan.
- Không in nội dung `.env` ra màn hình.
- Ảnh chụp màn hình để kiểm tra: chỉ mở tối đa 2 ảnh mỗi lượt. Không gọi skill `update-config` (nội dung rất dài); cần sửa `settings.json` thì đọc và sửa trực tiếp.
