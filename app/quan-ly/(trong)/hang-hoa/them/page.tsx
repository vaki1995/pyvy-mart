import { FormHang } from '@/components/form-hang';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Thêm món' };
export default async function Page({ searchParams }: { searchParams: Promise<{ loai?: string; ma?: string }> }) { const sp = await searchParams; await trangChuTiem(); return <><h1>Thêm món</h1><div className="o" style={{ maxWidth: 720 }}><FormHang loai={sp.loai} ma={sp.ma} nhoms={await (await getDb()).q('select id, name, kind from categories order by sort, name')} /></div></>; }
