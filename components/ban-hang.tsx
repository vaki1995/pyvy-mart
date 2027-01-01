'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { taoDon, timKhach, tinhThu } from '@/app/actions';
import type { DonMoi } from '@/lib/nghiep-vu';
import { so, tien } from '@/lib/nhan';
import type { TaiKhoan } from '@/lib/vietqr';
import { Anh } from './anh';
import { MaQr } from './ma-qr';
import { TimHang, type MonTim } from './tim-hang';

type Dong = MonTim & { qty: number };
type K = Awaited<ReturnType<typeof timKhach>>[number];
const n = (s: string) => Number(s.replace(/\D/g, '')) || 0;
export function BanHang({ doiTu, tk }: { doiTu: number; tk: TaiKhoan | null }) {
  const [ds, setDs] = useState<Dong[]>([]), [giao, setGiao] = useState(false), [khach, setKhach] = useState<K | null>(null), [qk, setQk] = useState(''), [kq, setKq] = useState<K[] | null>(null);
  const [noi, setNoi] = useState(''), [note, setNote] = useState(''), [ma, setMa] = useState(''), [diem, setDiem] = useState(0), [tra, setTra] = useState<'tien_mat' | 'vietqr'>('tien_mat'), [dua, setDua] = useState(0);
  const [tinh, setTinh] = useState<Awaited<ReturnType<typeof tinhThu>> | null>(null), [xong, setXong] = useState<{ id: number; thoi: number } | null>(null), [loi, setLoi] = useState(''), [dang, chay] = useTransition(), lan = useRef(0);
  const don: DonMoi = { channel: giao ? 'dien_thoai' : 'quay', delivery: giao, deliverTo: giao ? noi : '', items: ds.map((d) => ({ productId: d.id, qty: d.qty })), customerId: khach?.id, note, payment: tra, voucherCode: ma, points: diem || undefined };
  const khoa = JSON.stringify([don.items, giao, khach?.id, ma, diem]);
  useEffect(() => {
    const m = ++lan.current;
    setTinh(null);
    if (!ds.length) return;
    const h = setTimeout(() => tinhThu(don).then((r) => m === lan.current && setTinh(r)), 200);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoa]);
  useEffect(() => { if (khach || qk.trim().length < 2) { setKq(null); return; } let con = true; const h = setTimeout(() => timKhach(qk).then((r) => con && setKq(r)), 200); return () => { con = false; clearTimeout(h); }; }, [qk, khach]);
  const them = (m: MonTim) => { setXong(null); setLoi(''); setDs((d) => (d.some((x) => x.id === m.id) ? d.map((x) => (x.id === m.id ? { ...x, qty: x.qty + 1 } : x)) : [...d, { ...m, qty: 1 }])); };
  const sl = (id: number, q: number) => setDs((d) => d.map((x) => (x.id === id ? { ...x, qty: Math.max(1, q) } : x)));
  const t = tinh && !('loi' in tinh) ? tinh : null, loiTinh = tinh && 'loi' in tinh ? tinh.loi : '';
  const tho = t && dua ? dua - t.total : 0;
  const ban = () => chay(async () => { setLoi(''); const r = await taoDon(don); if (r.loi) { setLoi(r.loi); return; } setXong({ id: r.id!, thoi: !giao && tra === 'tien_mat' ? Math.max(0, tho) : 0 }); setDs([]); setKhach(null); setQk(''); setNoi(''); setNote(''); setMa(''); setDiem(0); setDua(0); });
  return <div className="hai"><div className="cot"><TimHang chon={them} />
    {xong && <div className="bao ok hang giua"><span>Đã tạo đơn {xong.id}.{xong.thoi > 0 && <> Thối lại <b>{tien(xong.thoi)}</b>.</>}</span><span className="hang"><Link href={`/don-hang/${xong.id}/in`} target="_blank">In hóa đơn</Link><Link href={`/don-hang/${xong.id}`}>Xem đơn</Link></span></div>}
    <div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th className="p">Giá</th><th>Số lượng</th><th className="p">Thành tiền</th><th></th></tr></thead><tbody>{ds.map((d) => <tr key={d.id}><th><span className="mon"><Anh src={d.image_url} /><span>{d.name}<br />{d.qty > d.stock ? <span className="nhan do">Chỉ còn {d.stock}</span> : <span className="phu nho">{d.unit}</span>}</span></span></th><td className="p">{tien(d.price)}</td><td><span className="sl"><button type="button" aria-label={`Bớt ${d.name}`} onClick={() => sl(d.id, d.qty - 1)}>−</button><input aria-label={`Số lượng ${d.name}`} inputMode="numeric" value={d.qty} onChange={(e) => sl(d.id, n(e.target.value))} /><button type="button" aria-label={`Thêm ${d.name}`} onClick={() => sl(d.id, d.qty + 1)}>+</button></span></td><td className="p dam">{tien(d.price * d.qty)}</td><td><button type="button" className="nut nhe" onClick={() => setDs((x) => x.filter((y) => y.id !== d.id))}>Bỏ</button></td></tr>)}</tbody></table> : <p className="trong">Quét mã vạch hoặc gõ tên để thêm món đầu tiên.</p>}</div></div>
    <section className="o">
      <div className="doi"><button type="button" className="chip" style={{ background: giao ? 'var(--nen)' : undefined }} aria-pressed={!giao} onClick={() => setGiao(false)}>Mua tại quầy</button><button type="button" className="chip" style={{ background: giao ? undefined : 'var(--nen)' }} aria-pressed={giao} onClick={() => setGiao(true)}>Giao lên căn</button></div>
      {khach ? <div className="o kem" style={{ padding: 14, gap: 2 }}><div className="dong"><b>{khach.name}</b><button type="button" className="nut nhe" style={{ minHeight: 24 }} onClick={() => { setKhach(null); setQk(''); setDiem(0); }}>Đổi</button></div><span>{[khach.block && `${khach.block}-${khach.apartment}`, khach.phone].filter(Boolean).join(', ')}</span><span>Có {so(khach.points)} điểm</span></div>
        : <div className="tim"><input value={qk} onChange={(e) => setQk(e.target.value)} placeholder="Khách: tên, số điện thoại, căn hộ" aria-label="Tìm khách" />{kq && <div className="ket-qua">{kq.map((k) => <button type="button" key={k.id} onClick={() => { setKhach(k); if (k.block) setNoi(`${k.block}-${k.apartment}`); }}><span><b>{k.name}</b><br /><span className="phu nho">{[k.block && `${k.block}-${k.apartment}`, k.phone].filter(Boolean).join(', ')}</span></span></button>)}<Link className="nut nhe" href="/khach/them" target="_blank">Thêm khách mới</Link></div>}</div>}
      {giao && <><label className="f">Giao tới căn<input value={noi} onChange={(e) => setNoi(e.target.value)} placeholder="C-12.08" /></label><label className="f">Lời nhắn<input value={note} onChange={(e) => setNote(e.target.value)} /></label></>}
      <div className="doi"><label className="f">Voucher<input value={ma} onChange={(e) => setMa(e.target.value.toUpperCase())} /></label><label className="f">Đổi điểm<input inputMode="numeric" value={diem || ''} disabled={!khach} placeholder={khach ? `Từ ${doiTu}` : 'Chọn khách'} onChange={(e) => setDiem(n(e.target.value))} /></label></div>
      {t && <div className="cot" style={{ gap: 6 }}><div className="dong"><span>Tiền hàng</span><span>{tien(t.subtotal)}</span></div>{t.shippingFee > 0 && <div className="dong"><span>Phí giao</span><span>{tien(t.shippingFee)}</span></div>}{t.voucherDiscount > 0 && <div className="dong"><span>Voucher {ma}</span><span>−{tien(t.voucherDiscount)}</span></div>}{t.pointsDiscount > 0 && <div className="dong"><span>{t.pointsUsed} điểm</span><span>−{tien(t.pointsDiscount)}</span></div>}</div>}
      <div className="so" style={{ fontSize: 44 }}>{tien(t?.total ?? ds.reduce((a, d) => a + d.price * d.qty, 0))}</div>{t && t.pointsEarned > 0 && <span className="phu">Khách được cộng {t.pointsEarned} điểm</span>}
      <div className="doi"><button type="button" className="chip" style={{ background: tra === 'tien_mat' ? undefined : 'var(--nen)' }} aria-pressed={tra === 'tien_mat'} onClick={() => setTra('tien_mat')}>Tiền mặt</button><button type="button" className="chip" style={{ background: tra === 'vietqr' ? undefined : 'var(--nen)' }} aria-pressed={tra === 'vietqr'} onClick={() => setTra('vietqr')}>Chuyển khoản</button></div>
      {!giao && tra === 'tien_mat' && <><label className="f">Khách đưa<input inputMode="numeric" value={dua ? so(dua) : ''} placeholder="Để trống nếu đưa vừa đủ" onChange={(e) => setDua(n(e.target.value))} /></label>{dua > 0 && t && <div className="dong"><b>{tho < 0 ? 'Còn thiếu' : 'Thối lại'}</b><span className="so vua">{tien(Math.abs(tho))}</span></div>}</>}
      {!giao && tra === 'vietqr' && t && t.total > 0 && (tk ? <MaQr tk={tk} soTien={t.total} loiNhan="PYVY QUAY" /> : <span className="phu">Chủ tiệm nhập tài khoản ngân hàng trong mục Cài đặt để hiện mã VietQR ở đây.</span>)}
      {(loi || loiTinh) && <div className="bao loi" role="alert">{loi || loiTinh}</div>}
      <button type="button" className="nut to" disabled={dang || !t || (dua > 0 && tho < 0)} onClick={ban}>{dang ? 'Đang lưu…' : giao ? 'Tạo đơn giao' : tra === 'vietqr' ? 'Đã nhận chuyển khoản' : 'Thu tiền'}</button>
    </section></div>;
}
