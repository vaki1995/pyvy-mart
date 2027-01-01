import { PhaChe, type DonPha } from '@/components/pha-che';
import { getDb } from '@/lib/db';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Pha chế' };
export default async function Page() {
  await canDangNhap();
  const db = await getDb();
  const [ds, xong] = await Promise.all([
    db.q(`select o.id, o.brew, o.created_at, o.deliver_to, coalesce(nullif(o.contact_name,''), k.name) khach, o.note, o.channel, (select count(*)::int from order_items i where i.order_id=o.id and i.kind<>'nuoc') khac, (select json_agg(json_build_object('ten', i.name, 'sl', i.qty, 'ghi', i.note, 'cach', (select p.method from products p where p.id=i.product_id), 'ct', coalesce((select string_agg(n.name || ' ' || r.qty || ' ' || n.unit, ', ' order by n.name) from recipes r join products n on n.id=r.ingredient_id where r.product_id=i.product_id), ''), 'phu', coalesce((select string_agg(x->>'ten', ', ') from jsonb_array_elements(i.options) x), '')) order by i.id) from order_items i where i.order_id=o.id and i.kind='nuoc') mon from orders o left join customers k on k.id=o.customer_id where o.brew in ('cho','dang_pha') and o.status<>'huy' order by o.id limit 60`),
    db.q<{ id: number; noi: string }>(`select id, deliver_to noi from orders where brew='xong' and status<>'huy' and created_at > now() - interval '3 hours' order by id desc limit 8`),
  ]);
  return <><h1>Pha chế</h1><PhaChe ds={ds.map((d) => ({ ...d, created_at: new Date(d.created_at).toISOString() })) as DonPha[]} xong={xong} /></>;
}
