import Link from 'next/link';
import { notFound } from 'next/navigation';
import { haoHut, kiemKe } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { FormHang } from '@/components/form-hang';
import { CongThuc } from '@/components/nhom-tuy-chon';
import { getDb } from '@/lib/db';
import { KHO, luc, so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Món hàng' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await canDangNhap(), db = await getDb();
  const [p] = Number.isInteger(id) ? await db.q('select * from products where id=$1', [id]) : [];
  if (!p) notFound();
  const laNuoc = p.kind === 'nuoc', [nhoms, kho, tc] = await Promise.all([db.q('select id, name from categories order by sort, name'), db.q('select m.*, u.name nguoi from stock_moves m left join users u on u.id=m.user_id where product_id=$1 order by m.id desc limit 30', [id]), laNuoc ? Promise.all([db.q<{ id: number; name: string }>('select id, name from option_groups order by sort, id'), db.q<{ id: number }>('select group_id id from product_options where product_id=$1', [id]), db.q<{ id: number; qty: number }>('select ingredient_id id, qty from recipes where product_id=$1', [id]), db.q<{ id: number; name: string; unit: string }>(`select id, name, unit from products where kind='nguyen_lieu' and active order by name`)]) : null]);
  return <>
    <div className="hang" style={{ gap: 18 }}><Anh src={p.image_url} lon /><div><h1>{p.name}</h1><p className="phu">{p.unit}</p>{p.source_url && /^https:\/\//.test(p.source_url) && <a href={p.source_url} target="_blank" rel="noreferrer">Xem trang nguồn</a>}</div></div>
    <div className="hai">
      <div className="cot">{u.role === 'owner' ? <section className="o"><FormHang p={p} nhoms={nhoms} /></section> : <section className="o"><div className="so">{tien(p.price)}</div><p>{p.description}</p></section>}</div>
      <div className="cot">
        {tc && u.role === 'owner' && <CongThuc id={id} nhoms={tc[0]} dauNhom={tc[1].map((x) => x.id)} dauCt={tc[2]} nl={tc[3]} />}
        {!laNuoc && <section className="o"><div><span className="phu">Còn trong tiệm</span><div className="so">{so(p.stock)}</div></div>
          <Form action={kiemKe.bind(null, id)} nut="Lưu số đếm" lop="den"><div className="doi"><label className="f">Đếm thực tế<input name="qty" inputMode="numeric" required /></label><label className="f">Ghi chú<input name="note" /></label></div></Form>
          <Form action={haoHut.bind(null, id)} nut="Trừ hàng hư, hết hạn" lop="vien"><div className="doi"><label className="f">Số lượng<input name="qty" inputMode="numeric" required /></label><label className="f">Lý do<input name="note" required /></label></div></Form></section>}
        <section className="o"><h2>Lịch sử kho</h2>{kho.length ? kho.map((m) => <div className="dong" key={m.id}><span><b>{KHO[m.kind]}</b> {m.order_id && <Link href={`/quan-ly/don-hang/${m.order_id}`}>đơn {m.order_id}</Link>}{m.purchase_id && u.role === 'owner' && <Link href={`/quan-ly/nhap-hang/${m.purchase_id}`}>phiếu {m.purchase_id}</Link>}<br /><span className="phu nho">{[luc(m.created_at), m.nguoi, m.note].filter(Boolean).join(', ')}</span></span><span className="p"><b>{m.qty > 0 ? '+' : ''}{m.qty}</b><br /><span className="phu nho">còn {m.balance}</span></span></div>) : <p className="phu">Chưa có nhập xuất.</p>}</section>
      </div></div></>;
}
