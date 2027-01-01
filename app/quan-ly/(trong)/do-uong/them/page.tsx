import { FormHang } from '@/components/form-hang';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Thêm đồ uống' };
export default async function Page({ searchParams }: { searchParams: Promise<{ loai?: string }> }) {
  const nl = (await searchParams).loai === 'nguyen_lieu';
  await trangChuTiem();
  return <><h1>{nl ? 'Thêm nguyên liệu' : 'Thêm món nước'}</h1><div className="o" style={{ maxWidth: 720 }}>{!nl && <p className="phu">Thêm xong, trang của món mở ra để viết công thức.</p>}<FormHang loai={nl ? 'nguyen_lieu' : 'nuoc'} nhoms={await (await getDb()).q(`select id, name from categories where kind='nuoc' order by sort, name`)} /></div></>;
}
