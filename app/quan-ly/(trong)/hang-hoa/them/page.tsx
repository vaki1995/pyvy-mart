import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FormHang } from '@/components/form-hang';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Thêm món' };
export default async function Page({ searchParams }: { searchParams: Promise<{ loai?: string; ma?: string }> }) {
  const sp = await searchParams;
  await trangChuTiem();
  if (sp.loai === 'nuoc' || sp.loai === 'nguyen_lieu') redirect(`/quan-ly/do-uong/them?loai=${sp.loai}`);
  return <><h1>Thêm món</h1><p className="phu">Món này là nước pha tại tiệm? <Link href="/quan-ly/do-uong/them?loai=nuoc">Thêm ở Đồ uống</Link></p><div className="o" style={{ maxWidth: 720 }}><FormHang ma={sp.ma} nhoms={await (await getDb()).q(`select id, name from categories where kind='hang' order by sort, name`)} /></div></>;
}
