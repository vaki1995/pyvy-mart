import { notFound } from 'next/navigation';
import { SuaNhom } from '@/components/nhom-tuy-chon';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Nhóm lựa chọn' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await trangChuTiem();
  const p = (await params).id, id = p === 'moi' ? null : Number(p), db = await getDb();
  if (id !== null && !Number.isInteger(id)) notFound();
  const [[g], os, nl] = await Promise.all([id ? db.q('select * from option_groups where id=$1', [id]) : [null], id ? db.q('select * from options where group_id=$1 order by sort, id', [id]) : [], db.q<{ id: number; name: string; unit: string }>(`select id, name, unit from products where kind='nguyen_lieu' and active order by name`)]);
  if (id && !g) notFound();
  return <><h1>{g ? g.name : 'Nhóm lựa chọn mới'}</h1><SuaNhom id={id} nl={nl} dau={{ name: g?.name ?? '', min: g?.min_pick ?? 0, max: g?.max_pick ?? 1, options: os.map((o) => ({ id: o.id, name: o.name, price: o.price, preset: o.preset, ingredientId: o.ingredient_id, ingredientQty: o.ingredient_qty })) }} /></>;
}
