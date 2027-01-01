import { FormHang } from '@/components/form-hang';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Thêm món' };
export default async function Page() { await trangChuTiem(); return <><h1>Thêm món</h1><div className="o" style={{ maxWidth: 720 }}><FormHang nhoms={await (await getDb()).q('select id, name from categories order by sort, name')} /></div></>; }
