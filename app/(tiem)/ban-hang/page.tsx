import { BanHang } from '@/components/ban-hang';
import { getDb } from '@/lib/db';
import { docCaiDat, docTaiKhoan } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Bán hàng' };
export default async function Page() {
  await canDangNhap();
  const db = await getDb(), [c, tk] = await Promise.all([docCaiDat(db), docTaiKhoan(db)]);
  return <><h1>Bán hàng</h1><BanHang doiTu={c.tichDiem.doiToiThieu} tk={tk} /></>;
}
