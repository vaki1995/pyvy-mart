/**
 * Nạp cài đặt riêng của tiệm từ một file JSON để trong máy, không nằm trong kho mã: tài khoản ngân hàng, dòng ưu đãi trên hóa đơn.
 *   npm run nhap-cai-dat -- du-lieu/cai-dat.json
 * Chỉ điền chỗ còn trống, không ghi đè những gì đã chỉnh trong phần mềm.
 */
import { readFile } from 'node:fs/promises';
import { getDb } from '../lib/db';
import { MAU_GOC } from '../lib/hoa-don';
import { docTaiKhoan, ghiCaiDat, luuTaiKhoan } from '../lib/nghiep-vu';

async function main() {
  const d = JSON.parse(await readFile(process.argv[2] ?? 'du-lieu/cai-dat.json', 'utf8')) as { taiKhoan?: { bin: string; so: string; ten: string }; dongUuDai?: string }, db = await getDb();
  if (d.taiKhoan && !(await docTaiKhoan(db))) { await luuTaiKhoan(db, d.taiKhoan); console.log('Đã điền tài khoản ngân hàng.'); }
  if (d.dongUuDai && !(await db.q(`select 1 from settings where key='mau_in'`)).length) { await ghiCaiDat(db, 'mau_in', { ...MAU_GOC, khoi: MAU_GOC.khoi.map((k) => (k.loai === 'chu' && k.id === 'uu-dai' ? { ...k, hien: true, noiDung: d.dongUuDai! } : k)) }); console.log('Đã điền dòng ưu đãi trên hóa đơn.'); }
  await db.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
