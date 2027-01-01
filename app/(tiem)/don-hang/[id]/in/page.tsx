import { notFound } from 'next/navigation';
import { MaQr } from '@/components/ma-qr';
import { NutIn } from '@/components/nut-in';
import { getDb } from '@/lib/db';
import { luc, tien, TRA } from '@/lib/nhan';
import { docTaiKhoan } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'In hóa đơn' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await canDangNhap();
  const id = Number((await params).id), db = await getDb();
  const [o] = Number.isInteger(id) ? await db.q('select o.*, k.name khach, k.points from orders o left join customers k on k.id=o.customer_id where o.id=$1', [id]) : [];
  if (!o) notFound();
  const items = await db.q('select * from order_items where order_id=$1 order by id', [id]);
  const tk = !o.paid && o.status !== 'huy' && o.payment === 'vietqr' && o.total > 0 ? await docTaiKhoan(db) : null;
  return <><NutIn /><div className="phieu"><div style={{ textAlign: 'center' }}><h1 style={{ fontSize: 20 }}>PyVy&apos;s Mart</h1>Shophouse C006, Block C, Citihome<br />0786.39.66.88</div><hr /><div>Đơn {id}, {luc(o.created_at)}{o.khach && <><br />{o.khach}</>}{o.deliver_to && <><br /><b style={{ fontSize: 18 }}>{o.deliver_to}</b></>}{o.note && <><br />{o.note}</>}</div><hr />
    <table><tbody>{items.map((i) => <tr key={i.id}><td>{i.name}<br />{i.qty} × {tien(i.price)}</td><td className="p">{tien(i.qty * i.price)}</td></tr>)}</tbody></table><hr />
    {o.shipping_fee > 0 && <div className="dong"><span>Phí giao</span><span>{tien(o.shipping_fee)}</span></div>}{o.voucher_discount + o.points_discount > 0 && <div className="dong"><span>Giảm giá</span><span>−{tien(o.voucher_discount + o.points_discount)}</span></div>}<div className="dong" style={{ fontSize: 16 }}><b>Tổng</b><b>{tien(o.total)}</b></div><div className="dong"><span>{TRA[o.payment]}</span><span>{o.paid ? 'Đã thu' : 'Thu khi giao'}</span></div>{o.khach && <div>Điểm hiện có: {o.points}</div>}{tk && <><hr /><MaQr tk={tk} soTien={o.total} loiNhan={`PYVY DON ${id}`} /></>}<hr /><div style={{ textAlign: 'center' }}>Cảm ơn bạn. Cần gì cứ gọi tiệm.</div></div></>;
}
