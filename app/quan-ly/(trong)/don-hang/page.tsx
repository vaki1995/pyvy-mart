import Link from 'next/link';
import { PhanTrang } from '@/components/phan-trang';
import { getDb } from '@/lib/db';
import { KENH, luc, PHA, tien, TRA, TT } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Đơn hàng' };
const MOI = 50;
export default async function Page({ searchParams }: { searchParams: Promise<{ loc?: string; trang?: string; q?: string }> }) {
  await canDangNhap();
  const sp = await searchParams, db = await getDb(), ck = sp.loc === 'cho-ck', q = (sp.q ?? '').trim().slice(0, 60), loc = Object.hasOwn(TT, sp.loc ?? '') ? sp.loc! : '', trang = Math.max(1, Number(sp.trang) || 1);
  const DK = `where ($1 = '' or o.status=$1) and (not $2 or (o.payment='vietqr' and not o.paid and o.status<>'huy')) and ($3='' or o.id::text=$3 or strpos(lower(o.deliver_to),lower($3))>0 or strpos(k.phone,$3)>0 or strpos(o.contact_phone,$3)>0 or strpos(lower(k.name),lower($3))>0)`;
  const [dem, ds, [{ tong }]] = await Promise.all([db.q<{ status: string; n: number }>('select status, count(*)::int n from orders group by 1'), db.q(`select o.*, k.name khach, (select sum(qty)::int from order_items i where i.order_id=o.id) mon from orders o left join customers k on k.id=o.customer_id ${DK} order by (o.status in ('moi','dang_soan','dang_giao')) desc, o.id desc limit ${MOI} offset $4`, [loc, ck, q, (trang - 1) * MOI]), db.q<{ tong: number }>(`select count(*)::int tong from orders o left join customers k on k.id=o.customer_id ${DK}`, [loc, ck, q])]);
  const n = (s: string) => dem.find((d) => d.status === s)?.n ?? 0;
  return <><div className="hang giua"><h1>Đơn hàng</h1><Link className="nut" href="/quan-ly/ban-hang">Tạo đơn</Link></div>
    <form className="hang"><input name="q" defaultValue={q} placeholder="Số đơn, căn hộ, số điện thoại, tên" aria-label="Tìm đơn" style={{ width: 320 }} /><button className="nut den">Tìm</button></form>
    <div className="hang"><Link className="chip" href="/quan-ly/don-hang" aria-current={!loc && !ck ? 'page' : undefined}>Tất cả</Link><Link className="chip" href="/quan-ly/don-hang?loc=cho-ck" aria-current={ck ? 'page' : undefined}>Chờ chuyển khoản</Link>{Object.entries(TT).map(([k, v]) => <Link key={k} className="chip" href={`/quan-ly/don-hang?loc=${k}`} aria-current={loc === k ? 'page' : undefined}>{v.ten} {n(k) || ''}</Link>)}</div>
    <div className="bang">{ds.length ? <table><thead><tr><th>Đơn</th><th>Giao tới</th><th>Khách</th><th>Trạng thái</th><th>Trả tiền</th><th className="p">Tổng</th></tr></thead><tbody>{ds.map((o) => <tr key={o.id}><th><Link href={`/quan-ly/don-hang/${o.id}`}>Đơn {o.id}</Link><br /><span className="phu nho">{luc(o.created_at)}, {o.mon} món</span></th><td>{o.deliver_to || 'Lấy tại quầy'}<br /><span className="phu nho">{[KENH[o.channel], o.deliver_when].filter(Boolean).join(', ')}</span></td><td>{o.contact_name || o.khach || <span className="phu">Khách lẻ</span>}</td><td><span className={`nhan ${TT[o.status].lop}`}>{TT[o.status].ten}</span>{o.brew && o.brew !== 'xong' && o.status !== 'huy' && <> <span className={`nhan ${PHA[o.brew].lop}`}>{PHA[o.brew].ten}</span></>}</td><td>{TRA[o.payment]}{o.status !== 'huy' && !o.paid && <><br /><span className="nhan hong">Chưa thu</span></>}</td><td className="p dam">{tien(o.total)}</td></tr>)}</tbody></table> : <p className="trong">Chưa có đơn nào ở đây.</p>}</div>
    <PhanTrang trang={trang} tong={tong} moi={MOI} link={(t) => '/quan-ly/don-hang?' + new URLSearchParams({ ...(loc || ck ? { loc: ck ? 'cho-ck' : loc } : {}), ...(q ? { q } : {}), trang: String(t) })} /></>;
}
