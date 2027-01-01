import { SuaTrangChu } from '@/components/sua-trang-chu';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
import { ghepKhu } from '@/lib/trang-chu';
import { docTrangChu } from '@/lib/web';
import Link from 'next/link';
export const metadata = { title: 'Trang chủ website' };
export default async function Page() {
  await trangChuTiem();
  const db = await getDb(), [t, nhoms] = await Promise.all([docTrangChu(), db.q<{ id: number; name: string }>(`select id, name from categories c where kind='hang' and exists (select 1 from products p where p.category_id=c.id) order by sort, name`)]), khu = ghepKhu(t, nhoms), ids = khu.flatMap((k) => k.ids ?? []);
  const ten = Object.fromEntries((await db.q<{ id: number; name: string }>('select id, name from products where id = any($1::int[])', [ids])).map((m) => [m.id, m.name]));
  return <><div><Link href="/quan-ly/web-app">Website và app</Link><h1>Trang chủ website</h1></div><SuaTrangChu dau={{ ...t, khu }} ten={ten} /></>;
}
