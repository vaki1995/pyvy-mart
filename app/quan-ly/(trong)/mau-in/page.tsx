import { ThietKeMau } from '@/components/thiet-ke-mau';
import { getDb } from '@/lib/db';
import { docMauIn, docThongTin } from '@/lib/don-in';
import { docTaiKhoan } from '@/lib/nghiep-vu';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Mẫu in' };
export default async function Page() { await trangChuTiem(); const [m, tt, tk] = await Promise.all([docMauIn(), docThongTin(), docTaiKhoan(await getDb())]); return <><h1>Mẫu hóa đơn và tem</h1><ThietKeMau dau={m} tt={tt} tk={tk} /></>; }
