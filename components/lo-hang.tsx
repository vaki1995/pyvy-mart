import { ghiHan, haoHut, kiemKe, suaHan } from '@/app/actions';
import Link from 'next/link';
import type { Db } from '@/lib/db';
import { HOM_NAY } from '@/lib/nghiep-vu';
import { conHan, KHO, luc, ngayHan, so } from '@/lib/nhan';
import { Form } from './form';

export const nhanHan = (con: number, bao: number) => <span className={`nhan ${con < 0 ? 'do' : con <= bao ? 'kem' : 'xam'}`}>{conHan(con)}</span>;
/** Số tồn, các lô theo hạn dùng, kiểm kê và lịch sử kho của một món. */
export async function KhoMotMon({ db, p, chu, bao }: { db: Db; p: { id: number; stock: number; unit: string }; chu: boolean; bao: number }) {
  const [lo, kho] = await Promise.all([
    db.q<{ id: number; qty: number; han: string; con: number; purchase_id: number | null }>(`select id, qty, purchase_id, to_char(expires_on,'YYYY-MM-DD') han, expires_on - ${HOM_NAY} con from lots where product_id=$1 and qty > 0 order by expires_on, id`, [p.id]),
    db.q('select m.*, u.name nguoi from stock_moves m left join users u on u.id=m.user_id where product_id=$1 order by m.id desc limit 30', [p.id]),
  ]), chua = Math.max(0, p.stock) - lo.reduce((a, l) => a + l.qty, 0);
  return <><section className="o"><div><span className="phu">Còn trong tiệm</span><div className="so">{so(p.stock)}</div></div>
      <h2>Hạn dùng theo lô</h2>{lo.map((l) => <details key={l.id} className="lo"><summary><span><b>{so(l.qty)}</b>, hạn {ngayHan(l.han)}</span>{nhanHan(l.con, bao)}</summary><div className="cot">{l.purchase_id && chu && <Link href={`/quan-ly/nhap-hang/${l.purchase_id}`}>Về theo phiếu {l.purchase_id}</Link>}<Form action={suaHan.bind(null, l.id)} nut="Sửa hạn" lop="vien" className="hang"><input type="date" name="han" aria-label="Hạn dùng" defaultValue={l.han} required style={{ width: 160 }} /></Form><Form action={haoHut.bind(null, p.id)} nut="Trừ khỏi kho" lop="vien" className="hang"><input type="hidden" name="lot" value={l.id} /><input type="hidden" name="note" value={`Bỏ lô hạn ${ngayHan(l.han)}`} /><input name="qty" aria-label="Số lượng bỏ" inputMode="numeric" defaultValue={l.qty} key={l.qty} required style={{ width: 80 }} /></Form></div></details>)}
      {chua > 0 ? <details className="lo" open={!lo.length}><summary><span><b>{so(chua)}</b> chưa ghi hạn</span></summary><Form action={ghiHan.bind(null, p.id)} nut="Ghi hạn" lop="vien" key={chua}><div className="doi"><label className="f">Số lượng<input name="qty" inputMode="numeric" defaultValue={chua} required /></label><label className="f">Hạn dùng<input type="date" name="han" required /></label></div></Form></details> : !lo.length && <p className="phu">Chưa có lô nào. Ghi hạn dùng khi lập phiếu nhập.</p>}</section>
    <section className="o"><h2>Kiểm kê</h2><Form action={kiemKe.bind(null, p.id)} nut="Lưu số đếm" lop="den"><div className="doi"><label className="f">Đếm thực tế<input name="qty" inputMode="numeric" required /></label><label className="f">Ghi chú<input name="note" /></label></div></Form>
      <Form action={haoHut.bind(null, p.id)} nut="Trừ hàng hư, vỡ" lop="vien"><div className="doi"><label className="f">Số lượng<input name="qty" inputMode="numeric" required /></label><label className="f">Lý do<input name="note" required /></label></div></Form></section>
    <section className="o"><h2>Lịch sử kho</h2>{kho.length ? kho.map((m) => <div className="dong" key={m.id}><span><b>{KHO[m.kind]}</b> {m.order_id && <Link href={`/quan-ly/don-hang/${m.order_id}`}>đơn {m.order_id}</Link>}{m.purchase_id && chu && <Link href={`/quan-ly/nhap-hang/${m.purchase_id}`}>phiếu {m.purchase_id}</Link>}<br /><span className="phu nho">{[luc(m.created_at), m.nguoi, m.note].filter(Boolean).join(', ')}</span></span><span className="p"><b>{m.qty > 0 ? '+' : ''}{m.qty}</b><br /><span className="phu nho">còn {m.balance}</span></span></div>) : <p className="phu">Chưa có nhập xuất.</p>}</section></>;
}
