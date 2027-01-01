import Link from 'next/link';
import { notFound } from 'next/navigation';
import { chuyenBuoc, huyDon, xacNhanTien } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { MaQr } from '@/components/ma-qr';
import { getDb } from '@/lib/db';
import { KENH, luc, tien, TRA, TT } from '@/lib/nhan';
import { docTaiKhoan } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Chi tiết đơn' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await canDangNhap();
  const id = Number((await params).id), db = await getDb();
  const [o] = Number.isInteger(id) ? await db.q('select o.*, k.name khach, k.phone, k.note dan, v.code ma, u.name nguoi from orders o left join customers k on k.id=o.customer_id left join vouchers v on v.id=o.voucher_id left join users u on u.id=o.user_id where o.id=$1', [id]) : [];
  if (!o) notFound();
  const items = await db.q('select i.*, p.image_url from order_items i join products p on p.id=i.product_id where order_id=$1 order by i.id', [id]);
  const tt = TT[o.status], tk = !o.paid && o.status !== 'huy' && o.payment === 'vietqr' && o.total > 0 ? await docTaiKhoan(db) : null;
  return <><div className="hang giua"><div><h1>{o.deliver_to || `Đơn ${id}`}</h1><span className="phu">Đơn {id}, {KENH[o.channel]}, {luc(o.created_at)}{o.nguoi && `, ${o.nguoi} tạo`}</span></div><div className="hang"><span className={`nhan ${tt.lop}`}>{tt.ten}</span><Link className="nut vien" href={`/don-hang/${id}/in`} target="_blank">In hóa đơn</Link></div></div>
    <div className="hai"><div className="cot"><div className="bang"><table><thead><tr><th>Món</th><th className="p">Giá</th><th className="p">Số lượng</th><th className="p">Thành tiền</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><th><span className="mon"><Anh src={i.image_url} /><Link href={`/hang-hoa/${i.product_id}`}>{i.name}</Link></span></th><td className="p">{tien(i.price)}</td><td className="p dam">{i.qty}</td><td className="p dam">{tien(i.price * i.qty)}</td></tr>)}</tbody></table></div>
      {(o.note || o.dan) && <div className="o kem">{o.note && <span>Lời nhắn: {o.note}</span>}{o.dan && <span>Ghi nhớ về khách: {o.dan}</span>}</div>}{o.cancel_reason && <div className="bao loi">Lý do hủy: {o.cancel_reason}</div>}</div>
      <section className="o">{o.customer_id && <div><Link href={`/khach/${o.customer_id}`}><b>{o.khach}</b></Link><br /><a href={`tel:${o.phone}`}>{o.phone}</a></div>}
        <div className="cot" style={{ gap: 6 }}><div className="dong"><span>Tiền hàng</span><span>{tien(o.subtotal)}</span></div>{o.shipping_fee > 0 && <div className="dong"><span>Phí giao</span><span>{tien(o.shipping_fee)}</span></div>}{o.voucher_discount > 0 && <div className="dong"><span>Voucher {o.ma}</span><span>−{tien(o.voucher_discount)}</span></div>}{o.points_used > 0 && <div className="dong"><span>Đổi {o.points_used} điểm</span><span>−{tien(o.points_discount)}</span></div>}</div>
        <div className="so">{tien(o.total)}</div><div className="dong"><span>{TRA[o.payment]}</span><b>{o.paid ? 'Đã thu' : 'Chưa thu'}</b></div>{o.points_earned > 0 && o.status !== 'huy' && <span className="phu">{o.status === 'hoan_tat' ? 'Đã cộng' : 'Sẽ cộng'} {o.points_earned} điểm</span>}
        {tt.tiep && <Form key={o.status} action={chuyenBuoc.bind(null, id, o.status)} nut={o.status === 'dang_giao' && o.paid ? 'Đã giao' : tt.tiep} />}
        {tk && <MaQr tk={tk} soTien={o.total} loiNhan={`PYVY DON ${id}`} />}
        {!o.paid && o.status !== 'huy' && o.payment === 'vietqr' && <Form action={xacNhanTien.bind(null, id)} nut="Đã nhận chuyển khoản" lop="den" />}
        {o.status !== 'huy' && <details><summary style={{ cursor: 'pointer', minHeight: 32 }}>Hủy đơn</summary><Form action={huyDon.bind(null, id)} nut="Hủy đơn và trả hàng vào kho" lop="vien"><label className="f">Lý do<input name="reason" required /></label></Form></details>}</section></div></>;
}
