import Link from 'next/link';
import { boTonTam, datTonTam } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { getDb } from '@/lib/db';
import { soTonTam } from '@/lib/nghiep-vu';
import { KHO, luc, so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Tồn kho' };
const LOC: Record<string, [string, string]> = { 'sap-het': ['Sắp hết', 'p.stock > 0 and p.stock <= p.min_stock'], het: ['Hết hàng', 'p.stock <= 0'], '': ['Đang có hàng', 'p.stock > 0'] };
export default async function Page({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const u = await canDangNhap(), db = await getDb(), l = (await searchParams).loc ?? '', loc = Object.hasOwn(LOC, l) ? l : '';
  const [[t], ds, ls, tam] = await Promise.all([
    db.q(`select coalesce(sum(greatest(stock,0)::bigint*cost),0)::bigint von, coalesce(sum(greatest(stock,0)::bigint*price),0)::bigint ban, count(*) filter (where stock > 0)::int co from products where active and kind<>'nuoc'`),
    db.q(`select p.id, p.name, p.unit, p.image_url, p.stock, p.min_stock, coalesce((select sum(i.qty) from order_items i join orders o on o.id=i.order_id where i.product_id=p.id and o.status<>'huy' and o.created_at > now() - interval '7 days'),0)::int ban7 from products p where p.active and p.kind<>'nuoc' and ${LOC[loc][1]} order by ban7 desc, p.stock, p.name limit 100`),
    db.q(`select m.*, p.name mon, u.name nguoi from stock_moves m join products p on p.id=m.product_id left join users u on u.id=m.user_id order by m.id desc limit 20`), soTonTam(db),
  ]);
  return <><h1>Tồn kho</h1>
    <div className="luoi"><div className="o" style={{ gap: 2 }}><span className="phu">Món đang có hàng</span><span className="so">{so(t.co)}</span></div>{u.role === 'owner' && <div className="o" style={{ gap: 2 }}><span className="phu">Vốn đang nằm trong kho</span><span className="so">{tien(t.von)}</span></div>}<div className="o" style={{ gap: 2 }}><span className="phu">Giá trị theo giá bán</span><span className="so">{tien(t.ban)}</span></div></div>
    <div className="hang giua"><div className="hang">{['', 'sap-het', 'het'].map((k) => <Link key={k} className="chip" aria-current={k === loc ? 'page' : undefined} href={k ? `/quan-ly/kho?loc=${k}` : '/quan-ly/kho'}>{LOC[k][0]}</Link>)}</div>{u.role === 'owner' && <Link className="nut" href="/quan-ly/nhap-hang/moi?goi-y=1">Lên phiếu nhập hàng sắp hết</Link>}</div>
    <div className="hai"><div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th className="p">Còn</th><th className="p">Bán 7 ngày</th><th>Đủ bán</th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}><th><span className="mon"><Anh src={p.image_url} /><Link href={`/quan-ly/hang-hoa/${p.id}`}>{p.name}</Link></span></th><td className="p dam">{so(p.stock)}</td><td className="p">{so(p.ban7)}</td><td>{p.ban7 && p.stock > 0 ? (() => { const n = Math.floor((p.stock * 7) / p.ban7); return <span className={n < 3 ? 'nhan do' : n < 7 ? 'nhan kem' : ''}>{n < 1 ? 'Dưới 1 ngày' : `${so(n)} ngày`}</span>; })() : <span className="phu">Chưa đủ số liệu</span>}</td></tr>)}</tbody></table> : <p className="trong">Không có món nào.</p>}</div>
      <div className="cot">{u.role === 'owner' && <section className="o"><h2>Cho mọi món có hàng</h2><p className="phu">Món nào đang hết sẽ được đặt số tồn này và hiện lên website. Món còn hàng giữ nguyên số.</p><Form action={datTonTam} nut="Đặt có hàng tất cả"><label className="f">Số lượng mỗi món<input name="so" inputMode="numeric" defaultValue="20" required /></label></Form>{tam > 0 && <><div className="bao kem">{so(tam)} món đang dùng tồn tạm, nên vốn và giá trị kho ở trên chưa phải số thật.</div><Form action={boTonTam} nut="Bỏ tồn tạm" lop="vien" /></>}</section>}
      <section className="o"><h2>Nhập xuất gần đây</h2>{ls.length ? ls.map((m) => <div className="dong" key={m.id}><span><b>{m.mon}</b><br /><span className="phu nho">{[KHO[m.kind], luc(m.created_at), m.nguoi].filter(Boolean).join(', ')}</span></span><b>{m.qty > 0 ? '+' : ''}{m.qty}</b></div>) : <p className="phu">Chưa có nhập xuất.</p>}</section></div></div></>;
}
