'use client';
import { useState, useTransition } from 'react';
import { luuPhieuNhap } from '@/app/actions';
import { so, tien } from '@/lib/nhan';
import { Anh } from './anh';
import { TimHang } from './quay/tim-hang';

export type DongPhieu = { productId: number; name: string; image: string; stock: number; qty: number; cost: number };
const n = (s: string) => Number(s.replace(/\D/g, '')) || 0;
export function PhieuNhap({ id, nccs, ncc, ghiChu, dau }: { id: number | null; nccs: { id: number; name: string }[]; ncc: number | null; ghiChu: string; dau: DongPhieu[] }) {
  const [ds, setDs] = useState(dau), [sup, setSup] = useState(ncc ?? nccs[0]?.id ?? 0), [ten, setTen] = useState(''), [note, setNote] = useState(ghiChu), [loi, setLoi] = useState(''), [dang, chay] = useTransition();
  const sua = (i: number, o: Partial<DongPhieu>) => setDs((d) => d.map((x, j) => (j === i ? { ...x, ...o } : x)));
  const luu = (nhan: boolean) => chay(async () => { setLoi(''); const r = await luuPhieuNhap(id, { supplierId: sup || null, supplierName: sup ? '' : ten, items: ds.map(({ productId, qty, cost }) => ({ productId, qty, cost })), note }, nhan); if (r?.loi) setLoi(r.loi); });
  return <div className="hai"><div className="cot"><TimHang loai="nhap" tuDong={!id} chon={(m) => setDs((d) => (d.some((x) => x.productId === m.id) ? d.map((x) => (x.productId === m.id ? { ...x, qty: x.qty + 1 } : x)) : [...d, { productId: m.id, name: m.name, image: m.image_url, stock: m.stock, qty: 1, cost: m.cost }]))} />
    <div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th className="p">Đang còn</th><th>Số lượng</th><th>Giá nhập</th><th className="p">Thành tiền</th><th></th></tr></thead><tbody>{ds.map((x, i) => <tr key={x.productId}><th><span className="mon"><Anh src={x.image} />{x.name}</span></th><td className="p">{x.stock}</td><td><input aria-label={`Số lượng ${x.name}`} inputMode="numeric" value={so(x.qty)} onChange={(e) => sua(i, { qty: n(e.target.value) })} style={{ width: 80 }} /></td><td><input aria-label={`Giá nhập ${x.name}`} inputMode="numeric" value={so(x.cost)} onChange={(e) => sua(i, { cost: n(e.target.value) })} style={{ width: 120 }} /></td><td className="p dam">{tien(x.qty * x.cost)}</td><td><button type="button" className="nut nhe" onClick={() => setDs((d) => d.filter((_, j) => j !== i))}>Bỏ</button></td></tr>)}</tbody></table> : <p className="trong">Tìm hoặc quét món để thêm vào phiếu.</p>}</div></div>
    <section className="o"><label className="f">Nhà cung cấp<select value={sup} onChange={(e) => setSup(Number(e.target.value))}>{nccs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}<option value={0}>Thêm nhà cung cấp mới</option></select></label>{!sup && <label className="f">Tên nhà cung cấp mới<input value={ten} onChange={(e) => setTen(e.target.value)} /></label>}<label className="f">Ghi chú<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div><span className="phu">Tổng tiền nhập</span><div className="so">{tien(ds.reduce((a, x) => a + x.qty * x.cost, 0))}</div></div>{loi && <div className="bao loi" role="alert">{loi}</div>}
      <button type="button" className="nut" disabled={dang} onClick={() => luu(true)}>Hàng đã về, nhập kho luôn</button><button type="button" className="nut vien" disabled={dang} onClick={() => luu(false)}>Lưu phiếu, chờ hàng về</button></section></div>;
}
