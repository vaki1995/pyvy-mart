import { BanHang } from '@/components/ban-hang';
import { getDb } from '@/lib/db';
import { docCaiDat } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Bán hàng' };
export default async function Page() { await canDangNhap(); return <><h1>Bán hàng</h1><BanHang doiTu={(await docCaiDat(await getDb())).tichDiem.doiToiThieu} /></>; }
