import { notFound } from 'next/navigation';
import { khachHuy } from '@/app/(web)/hanh-dong';
import { Form } from '@/components/form';
import { MaQr } from '@/components/ma-qr';
import { MuaLai, TuTai } from '@/components/web/theo-doi';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { docTaiKhoan } from '@/lib/nghiep-vu';
import { luc, tien } from '@/lib/nhan';
export const metadata = { title: 'Theo dõi đơn', robots: { index: false }, referrer: 'no-referrer' };
const BUOC: [string, string, string][] = [['moi', 'Tiệm đã nhận đơn', 'Tiệm sẽ soạn ngay khi rảnh tay.'], ['dang_soan', 'Đang soạn hàng', 'Tiệm đang lấy từng món và pha nước.'], ['dang_giao', 'Đang lên tới căn', 'Người giao đang trên đường, bạn để ý chuông nhé.'], ['hoan_tat', 'Đã tới cửa', 'Cảm ơn bạn đã mua ở tiệm.']];
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, db = await getDb();
  if (!/^[\w-]{24}$/.test(token)) notFound();
  const [o] = await db.q('select * from orders where token=$1', [token]);
  if (!o) notFound();
  const [mon, tk, tt] = await Promise.all([db.q('select i.*, p.image_url, p.unit from order_items i join products p on p.id=i.product_id where order_id=$1 order by i.id', [o.id]), docTaiKhoan(db), docThongTin()]), b = BUOC.findIndex((x) => x[0] === o.status), huy = o.status === 'huy';
  return <main className="w-hop w-khu"><div><h1>{huy ? 'Đơn đã hủy' : BUOC[b][1]}</h1><p>{huy ? o.cancel_reason : BUOC[b][2]}</p></div>{!huy && b < 3 && <TuTai giay={12} />}
    <div className="w-theo">{!huy && <section className="o w-thang" aria-label={`Bước ${b + 1} trên 4: ${BUOC[b][1]}`}><div className="w-gieng"><div className="w-buong" style={{ bottom: `calc(${b} * 25% + 6px)` }}><span>{o.deliver_to}</span></div></div><ol>{[...BUOC].reverse().map((x, i) => <li key={x[0]} data-qua={3 - i <= b || undefined} aria-current={3 - i === b ? 'step' : undefined}>{x[1]}</li>)}</ol></section>}
      <section className="o"><div className="dong"><b>Đơn {o.id}</b><span className="phu">{luc(o.created_at)}</span></div>{o.deliver_when && <span>Giao: {o.deliver_when}</span>}{mon.map((i) => <div className="dong" key={i.id}><span><b>{i.qty}</b> {i.name}{(i.options.length > 0 || i.note) && <><br /><span className="phu nho">{[i.options.map((x: { ten: string }) => x.ten).join(', '), i.note].filter(Boolean).join('. ')}</span></>}</span><span>{tien(i.price * i.qty)}</span></div>)}
        {o.shipping_fee > 0 && <div className="dong"><span>Phí giao</span><span>{tien(o.shipping_fee)}</span></div>}{o.voucher_discount + o.points_discount > 0 && <div className="dong"><span>Được giảm</span><span>−{tien(o.voucher_discount + o.points_discount)}</span></div>}<div className="dong"><b>Tổng cộng</b><b className="so vua">{tien(o.total)}</b></div><span>{o.paid ? 'Tiệm đã nhận tiền.' : o.payment === 'vietqr' ? 'Chờ chuyển khoản.' : 'Trả tiền mặt khi nhận hàng.'}</span>{o.note && <span>Lời nhắn: {o.note}</span>}
        {!huy && !o.paid && o.payment === 'vietqr' && tk && o.total > 0 && <><MaQr tk={tk} soTien={o.total} loiNhan={`PYVY DON ${o.id}`} /><p className="phu nho">Mở app ngân hàng và quét mã. Trang này tự đổi khi tiệm xác nhận đã nhận tiền.</p></>}
        <div className="hang"><a className="nut den" href={`tel:${tt.sdt}`}>Gọi tiệm</a><MuaLai ds={mon.map((i) => ({ id: i.product_id, name: i.name, unit: i.unit, gia: i.price, anh: i.image_url, kind: i.kind, max: 99, qty: i.qty, chon: i.options.map((x: { id: number }) => x.id), chu: i.options.map((x: { ten: string }) => x.ten).join(', '), note: i.note }))} /></div>
        {o.status === 'moi' && !o.paid && <details><summary>Hủy đơn này</summary><Form action={khachHuy.bind(null, token)} nut="Hủy đơn" lop="vien" /></details>}</section></div></main>;
}
