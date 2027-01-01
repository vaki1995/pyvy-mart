import { notFound } from 'next/navigation';
import { huyPhieuNhap, traNcc } from '@/app/actions';
import { Form } from '@/components/form';
import { PhieuNhap } from '@/components/phieu-nhap';
import { getDb } from '@/lib/db';
import { luc, ngayHan, PN, so, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Phiếu nhập' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await trangChuTiem();
  const id = Number((await params).id), db = await getDb();
  const [p] = Number.isInteger(id) ? await db.q('select p.*, s.name ncc from purchases p join suppliers s on s.id=p.supplier_id where p.id=$1', [id]) : [];
  if (!p) notFound();
  const items = await db.q(`select i.*, to_char(i.expires_on,'YYYY-MM-DD') han, h.name, h.image_url, h.stock from purchase_items i join products h on h.id=i.product_id where purchase_id=$1 order by i.id`, [id]);
  const dau = <div className="hang giua"><div><h1>Phiếu nhập {id}</h1><span className="phu">{p.ncc}, tạo {luc(p.created_at)}</span></div><span className={`nhan ${PN[p.status].lop}`}>{PN[p.status].ten}</span></div>;
  if (p.status === 'nhap_tam') return <>{dau}<PhieuNhap id={id} nccs={await db.q('select id, name from suppliers order by name')} ncc={p.supplier_id} ghiChu={p.note} dau={items.map((i) => ({ productId: i.product_id, name: i.name, image: i.image_url, stock: i.stock, qty: i.qty, cost: i.cost, han: i.han ?? '' }))} /><div className="hang"><Form action={huyPhieuNhap.bind(null, id)} nut="Hủy phiếu này" lop="nhe" /></div></>;
  return <>{dau}<div className="hai"><div className="bang"><table><thead><tr><th>Món</th><th className="p">Số lượng</th><th className="p">Giá nhập</th><th>Hạn dùng</th><th className="p">Thành tiền</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><th>{i.name}</th><td className="p">{so(i.qty)}</td><td className="p">{tien(i.cost)}</td><td>{i.han ? ngayHan(i.han) : <span className="phu">Không ghi</span>}</td><td className="p dam">{tien(i.qty * i.cost)}</td></tr>)}</tbody></table></div>
    <section className="o"><div className="dong"><span>Tổng tiền</span><b>{tien(p.total)}</b></div>{p.status === 'da_nhan' && <><div className="dong"><span>Đã trả</span><b>{tien(p.paid)}</b></div><div><span className="phu">Còn nợ</span><div className="so">{tien(p.total - p.paid)}</div></div>{p.total > p.paid && <Form action={traNcc.bind(null, id)} nut="Ghi đã trả tiền"><label className="f">Số tiền trả<input name="amount" inputMode="numeric" defaultValue={so(p.total - p.paid)} key={p.paid} required /></label></Form>}</>}{p.note && <p>{p.note}</p>}</section></div></>;
}
