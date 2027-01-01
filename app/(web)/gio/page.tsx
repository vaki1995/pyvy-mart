import { DatHang } from '@/components/web/dat-hang';
import { getDb } from '@/lib/db';
import { khachWeb } from '@/lib/khach-phien';
import { dangMo, docCaiDat, docTaiKhoan } from '@/lib/nghiep-vu';
export const metadata = { title: 'Giỏ hàng', robots: { index: false } };
export default async function Page() {
  const db = await getDb(), [k, cd, tk] = await Promise.all([khachWeb(), docCaiDat(db), docTaiKhoan(db)]);
  return <main className="w-hop w-khu"><h1>Giỏ hàng</h1><DatHang khach={k && { name: k.name, phone: k.phone, block: k.block, apartment: k.apartment, points: k.points, verified: k.verified }} coCk={!!tk} gio={cd.gioTiem} mo={dangMo(cd.gioTiem)} nhan={cd.nhanDonWeb} doiTu={cd.tichDiem.bat ? cd.tichDiem.doiToiThieu : Infinity} giaDiem={cd.tichDiem.giaTriDiem} /></main>;
}
