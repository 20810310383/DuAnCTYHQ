// Thêm 20 đánh giá MẪU (có ghi rõ là mẫu) để xem bố cục, phân trang.
//   node scripts/sample-reviews.js            thêm (chạy lại không bị trùng)
//   node scripts/sample-reviews.js --remove   gỡ sạch các dòng mẫu
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { defaultProduct } from '../../shared/product.js';
import { Product } from '../src/models.js';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.env'), quiet: true });

const notes = [
  'nội dung về chất liệu da.',
  'nội dung về đường khâu.',
  'nội dung về độ êm khi đi.',
  'nội dung về việc chọn size.',
  'nội dung về thời gian giao hàng.',
  'nội dung về đóng gói.',
  'nội dung về màu sắc thực tế.',
  'nội dung về độ bám của đế.',
  'nội dung dài để xem cách xuống dòng. Đoạn này viết thêm vài câu nữa để kiểm tra khoảng cách giữa tên, số sao, nội dung và ảnh kèm theo trên điện thoại cũng như máy tính.',
  'nội dung ngắn.',
];

// Tên đặt ra để xem bố cục; nội dung luôn mang nhãn [Mẫu]
const names = [
  'Nguyễn Văn Hùng', 'Trần Thị Mai', 'Lê Quang Dũng', 'Phạm Thu Hà', 'Hoàng Minh Tuấn',
  'Vũ Thị Lan', 'Đặng Quốc Bảo', 'Bùi Ngọc Anh', 'Đỗ Thành Nam', 'Ngô Thị Hương',
  'Dương Văn Phúc', 'Lý Thanh Thảo', 'Phan Đức Long', 'Võ Thị Yến', 'Trịnh Công Sơn Tùng',
  'Mai Phương Linh', 'Cao Xuân Trường', 'Đinh Thị Nhung', 'Hồ Anh Khoa', 'Tạ Bích Ngọc',
];

const samples = Array.from({ length: 20 }, (_, i) => {
  const no = String(i + 1).padStart(2, '0');
  return {
    text: `[Mẫu] Đánh giá số ${no}: ${notes[i % notes.length]}`,
    name: names[i],
    stars: i % 7 === 6 ? 3 : i % 4 === 3 ? 4 : 5,
    variant: `${i % 2 ? 'Đen' : 'Nâu'}, size ${38 + (i % 6)}`,
    date: new Date(Date.UTC(2026, 11, 8) - i * 3 * 86400000).toISOString().slice(0, 10),
  };
});

const isSample = (r) => r.text?.startsWith('[Mẫu]');
// Dòng mẫu được nhận ra theo số thứ tự trong nội dung, nên đổi tên không bị thêm trùng
const noOf = (r) => r.text.match(/số (\d+)/)?.[1];
const remove = process.argv.includes('--remove');

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
try {
  const slug = defaultProduct.slug;
  const product = await Product.findOne({ slug }).lean();
  if (!product) throw new Error(`Không thấy sản phẩm ${slug}`);
  const current = product.reviews ?? [];
  const real = current.filter((r) => !isSample(r));
  // Chạy lại thì giữ dòng mẫu đã có (kể cả ảnh đã upload), chỉ đổi tên tạm và bù dòng thiếu
  const renamed = current.map((r) =>
    isSample(r) && r.name?.startsWith('Khách mẫu ') && names[noOf(r) - 1] ? { ...r, name: names[noOf(r) - 1] } : r);
  const have = new Set(current.filter(isSample).map(noOf));
  const reviews = remove ? real : [...renamed, ...samples.filter((x) => !have.has(noOf(x)))].slice(0, 200);
  await Product.updateOne({ slug }, { $set: { reviews } });
  console.log(`${slug}: trước ${current.length} đánh giá, sau ${reviews.length} (không phải mẫu: ${real.length})`);
} finally {
  await mongoose.disconnect();
}
