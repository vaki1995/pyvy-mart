/**
 * Nhập một file danh mục (JSON hoặc CSV) cùng thư mục ảnh vào hệ thống. Chạy lại nhiều lần được.
 *   npm run nhap-hang-hoa -- <file> [nguồn] [thư mục ảnh]
 * Tắt hệ thống trước khi chạy nếu đang dùng Postgres nhúng (.data/pg).
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '../lib/db';
import { docBang } from '../lib/doc-bang';
import { ghiAnh, tenAnhHopLe } from '../lib/kho-anh';
import { nhapDanhMuc } from '../lib/nghiep-vu';

async function main() {
  const [file, nguon = 'kingfoodmart', anh] = process.argv.slice(2);
  if (!file) throw new Error('Cách dùng: npm run nhap-hang-hoa -- <file> [nguồn] [thư mục ảnh]');
  const ds = docBang(path.basename(file), await readFile(file, 'utf8'));
  if (anh) {
    const ten = (await readdir(anh)).filter(tenAnhHopLe);
    for (let i = 0; i < ten.length; i += 8) await Promise.all(ten.slice(i, i + 8).map(async (t) => ghiAnh(t, await readFile(path.join(anh, t)))));
  }
  const db = await getDb();
  const r = await nhapDanhMuc(db, nguon, ds, null);
  console.log(`Thêm ${r.them} món, cập nhật ${r.capNhat} món, bỏ qua ${r.boQua.length} dòng.`);
  await db.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
