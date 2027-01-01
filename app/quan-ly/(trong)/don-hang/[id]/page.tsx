import Link from 'next/link';
import { notFound } from 'next/navigation';
import { chuyenBuoc, huyDon, xacNhanTien } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { NutDoiTra } from '@/components/nut-doi-tra';
import { MaQr } from '@/components/ma-qr';
import { getDb } from '@/lib/db';
import { HOAN, KENH, luc, PHA, tien, TRA, TT } from '@/lib/nhan';
import { docTaiKhoan } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Chi tiết đơn' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await canDangNhap();
  const id = Number((await params).id), db = await getDb();
  const [o] = Number.isInteger(id) ? await db.q('select o.*, k.name khach, k.phone, k.note dan, v.code ma, u.name nguoi from orders o left join customers k on k.id=o.customer_id left join vouchers v on v.id=o.voucher_id left join users u on u.id=o.user_id where o.id=$1', [id]) : [];
  if (!o) notFound();
  const [items, tra] = await Promise.all([db.q('select i.*, p.image_url from order_items i join products p on p.id=i.product_id where order_id=$1 order by i.id', [id]), db.q('select id, refund, method, reason, created_at from returns where order_id=$1 order by id', [id])]);
  const tt = TT[o.status], tk = !o.paid && o.status !== 'huy' && o.payment === 'vietqr' && o.total > 0 ? await docTaiKhoan(db) : null;
  return <><div className="hang giua"><div><h1>{o.deliver_to || `Đơn ${id}`}</h1><span className="phu">Đơn {id}, {KENH[o.channel]}, {luc(o.created_at)}{o.nguoi && `, ${o.nguoi} tạo`}</span></div><div className="hang"><span className={`nhan ${tt.lop}`}>{tt.ten}</span>{o.brew && o.status !== 'huy' && <span className={`nhan ${PHA[o.brew].lop}`}>{PHA[o.brew].ten}</span>}<Link className="nut vien" href={`/quan-ly/don-hang/${id}/in`} target="_blank">In hóa đơn</Link>{o.brew && <Link className="nut vien" href={`/quan-ly/don-hang/${id}/tem`} target="_blank">In tem ly</Link>}{o.status === 'hoan_tat' && <NutDoiTra don={id} />}</div></div>
    <div className="hai"><div className="cot"><div className="bang"><table><thead><tr><th>Món</th><th className="p">Giá</th><th className="p">Số lượng</th><th className="p">Thành tiền</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><th><span className="mon"><Anh src={i.image_url} /><Link href={`/quan-ly/hang-hoa/${i.product_id}`}>{i.name}</Link></span>{(i.options.length > 0 || i.note) && <div className="phu nho" style={{ marginTop: 4 }}>{i.options.map((x: { ten: string }) => x.ten).join(', ')}{i.note && <div><b>{i.note}</b></div>}</div>}</th><td className="p">{tien(i.price)}{i.list_price !== null && i.list_price !== i.price && <><br /><s className="phu nho">{tien(i.list_price)}</s></>}</td><td className="p dam">{i.qty}{i.returned > 0 && <><br /><span className="nhan hong">trả {i.returned}</span></>}</td><td className="p dam">{tien(i.price * i.qty)}</td></tr>)}</tbody></table></div>
      {(o.note || o.dan || o.deliver_when || o.if_missing) && <div className="o kem">{o.deliver_when && <span>Giao: <b>{o.deliver_when}</b></span>}{o.if_missing && <span>Nếu hết món: <b>{o.if_missing}</b></span>}{o.note && <span>Lời nhắn: {o.note}</span>}{o.dan && <span>Ghi nhớ về khách: {o.dan}</span>}</div>}{o.cancel_reason && <div className="bao loi">Lý do hủy: {o.cancel_reason}</div>}{tra.length > 0 && <div className="o"><h2>Đổi trả của đơn này</h2>{tra.map((r) => <div className="dong" key={r.id}><span><b>{HOAN[r.method]}</b>, {r.reason}<br /><span className="phu nho">{luc(r.created_at)}</span></span><b>{tien(r.refund)}</b></div>)}</div>}</div>
      <section className="o">{o.customer_id && <div><Link href={`/quan-ly/khach/${o.customer_id}`}><b>{o.khach}</b></Link><br /><a href={`tel:${o.contact_phone || o.phone}`}>{o.contact_phone || o.phone}</a>{o.contact_name && o.contact_name !== o.khach && <div className="phu">Người nhận: {o.contact_name}</div>}</div>}
        <div className="cot" style={{ gap: 6 }}><div className="dong"><span>Tiền hàng</span><span>{tien(o.subtotal)}</span></div>{o.shipping_fee > 0 && <div className="dong"><span>Phí giao</span><span>{tien(o.shipping_fee)}</span></div>}{o.discount > 0 && <div className="dong"><span>Chiết khấu {o.discount_note}</span><span>−{tien(o.discount)}</span></div>}{o.surcharge > 0 && <div className="dong"><span>Phụ thu {o.surcharge_note}</span><span>{tien(o.surcharge)}</span></div>}{o.voucher_discount > 0 && <div className="dong"><span>Voucher {o.ma}</span><span>−{tien(o.voucher_discount)}</span></div>}{o.points_used > 0 && <div className="dong"><span>Đổi {o.points_used} điểm</span><span>−{tien(o.points_discount)}</span></div>}</div>
        <div className="so">{tien(o.total)}</div>{o.return_credit > 0 && <div className="dong"><span>Trừ hàng khách trả lại</span><span>−{tien(o.return_credit)}</span></div>}<div className="dong"><span>{TRA[o.payment]}</span><b>{o.paid ? 'Đã thu' : 'Chưa thu'}</b></div>{o.points_earned > 0 && o.status !== 'huy' && <span className="phu">{o.status === 'hoan_tat' ? 'Đã cộng' : 'Sẽ cộng'} {o.points_earned} điểm</span>}
        {tt.tiep && <Form key={o.status} action={chuyenBuoc.bind(null, id, o.status)} nut={o.status === 'dang_giao' && o.paid ? 'Đã giao' : tt.tiep} />}
        {tk && <MaQr tk={tk} soTien={o.total - o.return_credit} loiNhan={`PYVY DON ${id}`} />}
        {!o.paid && o.status !== 'huy' && o.payment === 'vietqr' && <Form action={xacNhanTien.bind(null, id)} nut="Đã nhận chuyển khoản" lop="den" />}
        {o.status !== 'huy' && <details><summary style={{ cursor: 'pointer', minHeight: 32 }}>Hủy đơn</summary><Form action={huyDon.bind(null, id)} nut="Hủy đơn và trả hàng vào kho" lop="vien"><label className="f">Lý do<input name="reason" required /></label></Form></details>}</section></div></>;
}
