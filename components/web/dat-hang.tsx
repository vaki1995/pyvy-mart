'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { datHang, xemGio, type XemGio } from '@/app/(web)/hanh-dong';
import { so, tien } from '@/lib/nhan';
import { Anh } from '../anh';
import { giaTuyChon } from '../quay/tuy-chon';
import { laApp } from './cai-app';
import { Sl, useGio } from './gio';

type TT = { name: string; phone: string; block: string; apartment: string };
const LUU = 'pyvy-nguoi-nhan', HET = ['Gọi hỏi tôi', 'Đổi món tương tự', 'Bỏ món đó'];
const maMoi = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
/** Các khung giờ hẹn còn lại trong hôm nay và ngày mai, theo giờ Việt Nam. */
function khungGio(gio: [string, string]) {
  const nay = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit' }).format(new Date())), a = Number(gio[0].slice(0, 2)) + (gio[0].endsWith('00') ? 0 : 1), b = Number(gio[1].slice(0, 2)), r: string[] = [];
  for (let h = Math.max(a, nay + 1); h < b; h++) r.push(`Hôm nay ${h} giờ đến ${h + 1} giờ`);
  for (let h = a; h < b; h++) r.push(`Ngày mai ${h} giờ đến ${h + 1} giờ`);
  return r;
}
export function DatHang({ khach, coCk, gio, mo, nhan, doiTu, giaDiem }: { khach: (TT & { points: number; verified: boolean }) | null; coCk: boolean; gio: [string, string]; mo: boolean; nhan: boolean; doiTu: number; giaDiem: number }) {
  const g = useGio(), r = useRouter(), [tt, setTt] = useState<TT>({ name: khach?.name ?? '', phone: khach?.phone ?? '', block: khach?.block ?? '', apartment: khach?.apartment ?? '' }), [khi, setKhi] = useState(''), [het, setHet] = useState(HET[0]), [tra, setTra] = useState<'tien_mat' | 'vietqr'>('tien_mat'), [note, setNote] = useState(''), [ma, setMa] = useState(''), [maGo, setMaGo] = useState(''), [diem, setDiem] = useState(0);
  const [xem, setXem] = useState<{ k: string; r: XemGio } | null>(null), [loi, setLoi] = useState(''), [xong, setXong] = useState(false), [dang, chay] = useTransition(), yc = useRef('');
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem(LUU) ?? 'null'); if (l) setTt((x) => ({ name: x.name || l.name || '', phone: x.phone || l.phone || '', block: x.block || l.block || '', apartment: x.apartment || l.apartment || '' })); } catch {} yc.current = maMoi(); }, []);
  const gui = useMemo(() => g.ds.map((d) => ({ id: d.id, qty: d.qty, options: d.chon, note: d.note })), [g.ds]), khoa = JSON.stringify([gui, ma, diem]);
  useEffect(() => { if (!g.san || !gui.length) return; let con = true; const h = setTimeout(() => xemGio(gui, { ma, diem }).then((x) => con && setXem({ k: khoa, r: x }), () => con && setLoi('Mất mạng. Giỏ vẫn còn, bạn thử lại sau giây lát.')), 250); return () => { con = false; clearTimeout(h); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [khoa, g.san]);
  // Sửa nội dung đơn thì coi là đơn mới; bấm lại y nguyên vì mạng chậm thì vẫn là một đơn.
  const noiDung = JSON.stringify([khoa, tt, khi, het, tra, note]), cu = useRef(noiDung);
  useEffect(() => { if (cu.current !== noiDung) { cu.current = noiDung; yc.current = maMoi(); } }, [noiDung]);
  if (!g.san) return <p className="trong">Đang mở giỏ…</p>;
  if (xong) return <p className="trong">Đã gửi đơn, đang mở trang theo dõi…</p>;
  if (!g.ds.length) return <div className="o w-trong"><h2>Giỏ đang trống</h2><p>Chọn vài món rồi quay lại đây để đặt giao lên căn.</p><div className="hang"><Link className="nut to" href="/">Xem hàng hôm nay</Link><Link className="nut vien to" href="/nuoc">Menu nước</Link></div></div>;
  const moiNhat = xem?.k === khoa ? xem.r : null, mon = new Map(xem?.r.mon.map((m) => [m.id, m])), t = moiNhat?.tinh ?? null, mat = xem ? g.ds.filter((d) => !mon.has(d.id)) : [], qua = xem ? g.ds.filter((d) => { const m = mon.get(d.id); return m?.kind === 'hang' && g.ds.filter((x) => x.id === d.id).reduce((a, x) => a + x.qty, 0) > m.stock; }) : [];
  const du = tt.name.trim() && /^\+?[\d\s.\-()]{10,16}$/.test(tt.phone.trim()) && tt.block.trim() && tt.apartment.trim(), chan = mat.length > 0 || qua.length > 0 || !t || !!moiNhat?.loi;
  const datNgay = () => chay(async () => {
    setLoi('');
    try {
      const k = await datHang({ items: gui, ...tt, note, when: khi || (mo ? 'Càng sớm càng tốt' : `Khi tiệm mở lại lúc ${gio[0]}`), ifMissing: het, payment: tra, ma, diem, requestId: yc.current, app: laApp() });
      if (k.loi) { setLoi(k.loi); return; }
      localStorage.setItem(LUU, JSON.stringify(tt)); setXong(true); g.xoa(); r.push(`/don/${k.token}`);
    } catch { setLoi('Chưa gửi được vì mạng chập chờn. Bấm đặt lại, tiệm không nhận trùng đơn.'); }
  });
  const o = (k: keyof TT, nhanDe: string, p: Record<string, string> = {}) => <label className="f">{nhanDe}<input value={tt[k]} onChange={(e) => setTt({ ...tt, [k]: e.target.value })} required maxLength={60} {...p} /></label>;
  return <div className="w-dat"><section className="cot"><ul className="w-dong">{g.ds.map((d) => { const m = mon.get(d.id), gia = m ? m.price + giaTuyChon(m.tuyChon, d.chon) : d.gia; return <li key={d.uid} data-het={xem && !m ? '' : undefined}><Anh src={d.anh} /><div><b>{d.name}</b>{d.chu && <span className="phu nho">{d.chu}</span>}{xem && !m ? <span className="nhan hong">Vừa hết hàng</span> : m?.kind === 'hang' && qua.includes(d) ? <span className="nhan hong">Chỉ còn {m.stock}</span> : <span className="phu nho">{tien(gia)}{d.unit && `, ${d.unit.toLowerCase()}`}</span>}<input className="w-ghi" aria-label={`Ghi chú cho ${d.name}`} value={d.note} maxLength={200} placeholder="Ghi chú cho món này" onChange={(e) => g.doi(d.uid, { note: e.target.value })} /></div>{xem && !m ? <button type="button" className="nut nhe" onClick={() => g.bo(d.uid)}>Bỏ ra</button> : <div className="w-dong-p"><b>{tien(gia * d.qty)}</b><Sl n={d.qty} max={m?.kind === 'hang' ? m.stock : 99} ten={d.name} nho doi={(n) => (n ? g.doi(d.uid, { qty: n }) : g.bo(d.uid))} /></div>}</li>; })}</ul></section>
    <form className="o" onSubmit={(e) => { e.preventDefault(); if (!chan && du && nhan) datNgay(); }}><h2>Giao tới đâu?</h2>{!khach && <p className="phu nho">Không cần tài khoản. Điểm vẫn tích theo số điện thoại. <Link href="/tai-khoan">Đăng nhập</Link> để dùng điểm.</p>}<div className="doi">{o('block', 'Block', { placeholder: 'C', maxLength: '10' })}{o('apartment', 'Căn hộ', { placeholder: '12.08', maxLength: '15' })}{o('name', 'Tên người nhận', { autoComplete: 'name' })}{o('phone', 'Số điện thoại', { inputMode: 'tel', type: 'tel', autoComplete: 'tel' })}</div>
      <fieldset className="nhom-chon"><legend>Khi nào giao?</legend><div className="hang"><button type="button" className="chip vien" aria-pressed={!khi} onClick={() => setKhi('')}>{mo ? 'Càng sớm càng tốt' : `Khi mở cửa, ${gio[0]}`}</button><select className="w-hen" aria-label="Hẹn giờ giao" data-chon={khi ? '' : undefined} value={khi} onChange={(e) => setKhi(e.target.value)}><option value="">Hẹn giờ khác</option>{khungGio(gio).map((k) => <option key={k}>{k}</option>)}</select></div></fieldset>
      <fieldset className="nhom-chon"><legend>Nếu có món vừa hết</legend><div className="hang">{HET.map((x) => <button type="button" key={x} className="chip vien" aria-pressed={het === x} onClick={() => setHet(x)}>{x}</button>)}</div></fieldset>
      <fieldset className="nhom-chon"><legend>Trả tiền bằng</legend><div className="hang"><button type="button" className="chip vien" aria-pressed={tra === 'tien_mat'} onClick={() => setTra('tien_mat')}>Tiền mặt khi nhận</button>{coCk && <button type="button" className="chip vien" aria-pressed={tra === 'vietqr'} onClick={() => setTra('vietqr')}>Chuyển khoản VietQR</button>}</div></fieldset>
      <label className="f">Lời nhắn cho tiệm<textarea rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: mua hộ 2 bó rau muống, báo giá trước giúp mình" /></label>
      <div className="hang" style={{ flexWrap: 'nowrap', alignItems: 'end' }}><label className="f" style={{ flex: 1 }}>Mã giảm giá<input value={maGo} maxLength={30} onChange={(e) => setMaGo(e.target.value.toUpperCase())} /></label><button type="button" className="nut vien" onClick={() => { setMa(ma && maGo === ma ? '' : maGo.trim()); if (ma && maGo === ma) setMaGo(''); }}>{ma && maGo === ma ? 'Bỏ mã' : 'Dùng mã'}</button></div>
      {khach?.verified && khach.points >= doiTu && t && (() => { const m = Math.min(khach.points, Math.floor((t.total + t.pointsDiscount) / 2 / giaDiem)); return m >= doiTu || diem ? <label className="tick"><input type="checkbox" checked={diem > 0} onChange={(e) => setDiem(e.target.checked ? m : 0)} />Dùng {so(diem || m)} điểm, giảm {tien((diem || m) * giaDiem)}</label> : null; })()}
      {t && <div className="cot" style={{ gap: 6 }}>{([['Tiền hàng', t.subtotal], ['Phí giao', t.shippingFee], [`Mã ${ma}`, -t.voucherDiscount], ['Dùng điểm', -t.pointsDiscount]] as [string, number][]).filter(([a, b]) => b || a === 'Phí giao').map(([a, b]) => <div className="dong" key={a}><span>{a}</span><span>{b < 0 ? '−' : ''}{b ? tien(Math.abs(b)) : 'Miễn phí'}</span></div>)}{t.pointsEarned > 0 && <span className="phu nho">Nhận hàng xong bạn được cộng {t.pointsEarned} điểm.</span>}</div>}
      {(mat.length > 0 || qua.length > 0) && <div className="bao loi" role="alert">{mat.length ? 'Bỏ món vừa hết hàng ra khỏi giỏ để đặt tiếp.' : 'Giảm số lượng món chỉ còn ít để đặt tiếp.'}</div>}{(loi || moiNhat?.loi) && <div className="bao loi" role="alert">{loi || moiNhat!.loi}</div>}
      <div className="w-dat-nut"><div><span className="nho">Tổng cộng</span><div className="so">{t ? tien(t.total) : '…'}</div></div><button className="nut to" disabled={dang || chan || !nhan}>{dang ? 'Đang gửi…' : nhan ? 'Đặt giao lên căn' : 'Tiệm đang nghỉ nhận đơn'}</button></div></form></div>;
}
