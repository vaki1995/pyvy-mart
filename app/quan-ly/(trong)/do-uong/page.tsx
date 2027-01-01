import Link from 'next/link';
import { getDb } from '@/lib/db';
import { so, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Đồ uống' };
export default async function Page() {
  await trangChuTiem();
  const db = await getDb();
  const [ds, nhom, nl] = await Promise.all([
    db.q(`select p.id, p.name, p.price, p.active, p.online, p.cost, c.name nhom, (select string_agg(g.name, ', ' order by g.sort) from product_options po join option_groups g on g.id=po.group_id where po.product_id=p.id) tc, (select count(*)::int from recipes r where r.product_id=p.id) ct, (select sum(r.qty*n.cost)::int from recipes r join products n on n.id=r.ingredient_id where r.product_id=p.id) von, (select coalesce(sum(i.qty),0)::int from order_items i join orders o on o.id=i.order_id where i.product_id=p.id and o.status<>'huy' and o.created_at > now() - interval '30 days') ban from products p left join categories c on c.id=p.category_id where p.kind='nuoc' order by p.active desc, c.sort, p.sort, p.name`),
    db.q(`select g.*, (select string_agg(o.name || case when o.price > 0 then ' +' || o.price/1000 || 'k' else '' end, ', ' order by o.sort) from options o where o.group_id=g.id and o.active) lc from option_groups g order by sort, id`),
    db.q(`select id, name, unit, stock, min_stock, cost from products where kind='nguyen_lieu' and active order by name`),
  ]);
  return <><div className="hang giua"><h1>Đồ uống</h1><div className="hang"><Link className="nut vien" href="/quan-ly/do-uong/them?loai=nguyen_lieu">Thêm nguyên liệu</Link><Link className="nut" href="/quan-ly/do-uong/them?loai=nuoc">Thêm món nước</Link></div></div>
    <div className="bang"><table><thead><tr><th>Món</th><th>Nhóm</th><th>Khách được chọn</th><th className="p">Giá bán</th><th className="p">Vốn một ly</th><th className="p">Bán 30 ngày</th><th>Hiện trên web</th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}><th><Link href={`/quan-ly/do-uong/${p.id}`}>{p.name}</Link>{!p.active && <> <span className="nhan xam">Ngừng bán</span></>}</th><td>{p.nhom}</td><td className="phu">{p.tc ?? 'Không có'}</td><td className="p dam">{tien(p.price)}</td><td className="p">{p.ct ? tien(p.von) : p.cost ? tien(p.cost) : <Link href={`/quan-ly/do-uong/${p.id}`}>Viết công thức</Link>}</td><td className="p">{so(p.ban)}</td><td>{p.online ? 'Có' : 'Không'}</td></tr>)}</tbody></table></div>
    <div className="luoi"><section className="o"><div className="hang giua"><h2>Nhóm lựa chọn và topping</h2><Link href="/quan-ly/do-uong/nhom/moi">Thêm nhóm</Link></div>{nhom.map((g) => <div key={g.id}><Link href={`/quan-ly/do-uong/nhom/${g.id}`}><b>{g.name}</b></Link><div className="phu nho">{g.lc}</div></div>)}</section>
      <section className="o"><h2>Nguyên liệu</h2><p className="phu">Nhập kho nguyên liệu qua phiếu nhập như hàng thường. Mở từng món để viết công thức: mỗi ly bán ra tự trừ nguyên liệu và tính được vốn.</p>{nl.map((n) => <div className="dong" key={n.id}><Link href={`/quan-ly/do-uong/${n.id}`}>{n.name}</Link><span className={n.stock <= n.min_stock ? 'nhan hong' : ''}>{so(n.stock)} {n.unit}</span></div>)}{!nl.length && <p>Chưa có nguyên liệu nào.</p>}</section></div></>;
}
