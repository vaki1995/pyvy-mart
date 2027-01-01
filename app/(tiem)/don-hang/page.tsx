import Link from 'next/link';
import { PhanTrang } from '@/components/phan-trang';
import { getDb } from '@/lib/db';
import { KENH, luc, tien, TRA, TT } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Đơn hàng' };
const MOI = 50;
export default async function Page({ searchParams }: { searchParams: Promise<{ loc?: string; trang?: string }> }) {
  await canDangNhap();
  const sp = await searchParams, db = await getDb(), loc = Object.hasOwn(TT, sp.loc ?? '') ? sp.loc! : '', trang = Math.max(1, Number(sp.trang) || 1);
  const [dem, ds] = await Promise.all([db.q<{ status: string; n: number }>('select status, count(*)::int n from orders group by 1'), db.q(`select o.*, k.name khach, (select sum(qty)::int from order_items i where i.order_id=o.id) mon from orders o left join customers k on k.id=o.customer_id where $1 = '' or o.status=$1 order by (o.status in ('moi','dang_soan','dang_giao')) desc, o.id desc limit ${MOI} offset $2`, [loc, (trang - 1) * MOI])]);
  const n = (s: string) => dem.find((d) => d.status === s)?.n ?? 0, tong = loc ? n(loc) : dem.reduce((a, d) => a + d.n, 0);
  return <><div className="hang giua"><h1>Đơn hàng</h1><Link className="nut" href="/ban-hang">Tạo đơn</Link></div>
    <div className="hang"><Link className="chip" href="/don-hang" aria-current={!loc ? 'page' : undefined}>Tất cả</Link>{Object.entries(TT).map(([k, v]) => <Link key={k} className="chip" href={`/don-hang?loc=${k}`} aria-current={loc === k ? 'page' : undefined}>{v.ten} {n(k) || ''}</Link>)}</div>
    <div className="bang">{ds.length ? <table><thead><tr><th>Đơn</th><th>Giao tới</th><th>Khách</th><th>Trạng thái</th><th>Trả tiền</th><th className="p">Tổng</th></tr></thead><tbody>{ds.map((o) => <tr key={o.id}><th><Link href={`/don-hang/${o.id}`}>Đơn {o.id}</Link><br /><span className="phu nho">{luc(o.created_at)}, {o.mon} món</span></th><td>{o.deliver_to || KENH[o.channel]}</td><td>{o.khach ?? <span className="phu">Khách lẻ</span>}</td><td><span className={`nhan ${TT[o.status].lop}`}>{TT[o.status].ten}</span></td><td>{TRA[o.payment]}{o.status !== 'huy' && !o.paid && <><br /><span className="nhan hong">Chưa thu</span></>}</td><td className="p dam">{tien(o.total)}</td></tr>)}</tbody></table> : <p className="trong">Chưa có đơn nào ở đây.</p>}</div>
    <PhanTrang trang={trang} tong={tong} moi={MOI} link={(t) => `/don-hang?${loc ? `loc=${loc}&` : ''}trang=${t}`} /></>;
}
