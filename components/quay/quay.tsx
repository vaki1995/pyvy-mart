'use client';
import { maRieng } from '@/lib/ma-rieng';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { layO, taoDon, themKhachNhanh, timKhach, tinhThu, type MonTim } from '@/app/actions';
import { KENH_MAN_HINH, MAN_HINH_TRONG, type ManHinh } from '@/lib/man-hinh';
import type { DonMoi } from '@/lib/nghiep-vu';
import { so, tien } from '@/lib/nhan';
import type { TaiKhoan } from '@/lib/vietqr';
import { Anh } from '../anh';
import { Hop } from '../hop';
import { MaQr } from '../ma-qr';
import { DoiTra } from './doi-tra';
import { KiemGia } from './kiem-gia';
import { TimHang } from './tim-hang';
import { chuTuyChon, giaTuyChon, macDinh, thieu, TuyChon } from './tuy-chon';

type Khach = Awaited<ReturnType<typeof timKhach>>[number];
type Dong = { uid: string; mon: MonTim; qty: number; chon: number[]; note: string; gia?: number };
type Don = { key: string; so: number; dong: Dong[]; giao: boolean; khach: Khach | null; noi: string; note: string; ma: string; diem: number; tra: 'tien_mat' | 'vietqr'; dua: number; ck: number; ckNote: string; pt: number; ptNote: string; doi: { id: number; refund: number; don: number } | null };
type Hien = null | 'gia' | 'tra' | 'khach' | 'man' | 'phim' | { sua: string } | { nuoc: MonTim };
type Xong = { id: number; thoi: number; nuoc: boolean };
export type NhomHang = { id: number; name: string; kind: string };

const LUU = 'pyvy-quay-1', GHI_CHU = ['Lấy hàng mới nhất', 'Gói riêng', 'Không lấy túi', 'Ướp lạnh'];
const ma = () => maRieng();
const n = (s: string) => Number(s.replace(/\D/g, '').slice(0, 9)) || 0;
const donMoi = (so: number): Don => ({ key: ma(), so, dong: [], giao: false, khach: null, noi: '', note: '', ma: '', diem: 0, tra: 'tien_mat', dua: 0, ck: 0, ckNote: '', pt: 0, ptNote: '', doi: null });
const giaGoc = (d: Dong) => d.mon.price + giaTuyChon(d.mon.tuyChon, d.chon), giaBan = (d: Dong) => d.gia ?? giaGoc(d);
const phuDong = (d: Dong) => [chuTuyChon(d.mon.tuyChon, d.chon), d.note].filter(Boolean).join('. ');

export function Quay({ doiTu, tk, nhoms, chu, suaGia, tuIn, maManHinh, coCa, tonAm }: { doiTu: number; tk: TaiKhoan | null; nhoms: NhomHang[]; chu: boolean; suaGia: boolean; tuIn: boolean; maManHinh: string; coCa: boolean; tonAm: boolean }) {
  const [ds, setDs] = useState<Don[]>(() => [donMoi(1)]), [chon, setChon] = useState(0), [san, setSan] = useState(false), [hien, setHien] = useState<Hien>(null), [xong, setXong] = useState<Xong | null>(null), [loi, setLoi] = useState(''), [dang, chay] = useTransition();
  const [inSau, setInSau] = useState(tuIn), [mang, setMang] = useState(false), oTim = useRef<HTMLInputElement>(null), oKhach = useRef<HTMLInputElement>(null), nutThu = useRef<HTMLButtonElement>(null);
  const d = ds[Math.min(chon, ds.length - 1)], sua = useCallback((o: Partial<Don> | ((d: Don) => Partial<Don>)) => setDs((x) => x.map((y, i) => (i === Math.min(chon, x.length - 1) ? { ...y, ...(typeof o === 'function' ? o(y) : o) } : y))), [chon]);

  // Các đơn đang bán dở nằm trong trình duyệt, lỡ tắt máy mở lại vẫn còn.
  useEffect(() => {
    try { const l = JSON.parse(localStorage.getItem(LUU) ?? 'null'); if (l?.ds?.length) { setDs(l.ds); setChon(l.chon ?? 0); } setMang(localStorage.getItem(LUU + '-mang') === '1'); const i = localStorage.getItem(LUU + '-in'); if (i) setInSau(i === '1'); } catch {}
    setSan(true);
  }, []);
  useEffect(() => { if (san) localStorage.setItem(LUU, JSON.stringify({ ds, chon })); }, [ds, chon, san]);

  const goi: DonMoi = useMemo(() => ({
    channel: d.giao ? 'dien_thoai' : 'quay', delivery: d.giao, deliverTo: d.giao ? d.noi : '', customerId: d.khach?.id, note: d.note, payment: d.tra, voucherCode: d.ma, points: d.diem || undefined, discount: d.ck, discountNote: d.ckNote, surcharge: d.pt, surchargeNote: d.ptNote, returnId: d.doi?.id,
    items: d.dong.map((i) => ({ productId: i.mon.id, qty: i.qty, options: i.chon, note: i.note, ...(i.gia === undefined ? {} : { price: i.gia }) })), requestId: d.key,
  }), [d]);
  const [tinh, setTinh] = useState<{ k: string; r: Awaited<ReturnType<typeof tinhThu>> } | null>(null);
  const khoa = JSON.stringify([d.key, goi.items.map(({ note: _, ...i }) => i), d.giao, d.khach?.id, d.ma, d.diem, d.ck, d.pt, d.doi?.id]);
  useEffect(() => {
    if (!d.dong.length) { setTinh(null); return; }
    let con = true;
    const h = setTimeout(() => tinhThu(goi).then((r) => con && setTinh({ k: khoa, r }), () => con && setLoi('Mất kết nối với máy chủ. Đơn vẫn được giữ, thử lại sau giây lát.')), 150);
    return () => { con = false; clearTimeout(h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoa]);
  const r = tinh?.k === khoa ? tinh.r : null, t = r && !('loi' in r) ? r : null, loiTinh = r && 'loi' in r ? r.loi : '';
  const tam = d.dong.reduce((a, i) => a + giaBan(i) * i.qty, 0), phaiTra = t?.due ?? tam - d.ck + d.pt - (d.doi?.refund ?? 0), thoi = d.dua ? d.dua - phaiTra : 0;

  const them = useCallback((m: MonTim, chonSan?: number[]) => {
    setXong(null); setLoi('');
    if (m.tuyChon.length && !chonSan) { setHien({ nuoc: m }); return; }
    const c = [...(chonSan ?? [])].sort((a, b) => a - b), k = JSON.stringify(c);
    sua((x) => { const co = x.dong.find((y) => y.mon.id === m.id && JSON.stringify(y.chon) === k && !y.note && y.gia === undefined); return { dong: co ? x.dong.map((y) => (y === co ? { ...y, mon: m, qty: y.qty + 1 } : y)) : [...x.dong, { uid: ma(), mon: m, qty: 1, chon: c, note: '' }] }; });
  }, [sua]);
  const suaDong = (uid: string, o: Partial<Dong>) => sua((x) => ({ dong: x.dong.map((y) => (y.uid === uid ? { ...y, ...o } : y)) }));
  const boDong = (uid: string) => sua((x) => ({ dong: x.dong.filter((y) => y.uid !== uid) }));
  const moDon = useCallback(() => { setXong(null); setLoi(''); setDs((x) => { if (x.length >= 12) return x; const s = x.map((y) => y.so); let i = 1; while (s.includes(i)) i++; setChon(x.length); return [...x, donMoi(i)]; }); setTimeout(() => oTim.current?.focus()); }, []);
  const dongDon = (i: number) => { const x = ds[i]; if (x.dong.length && !confirm(`Bỏ đơn ${x.so} đang có ${x.dong.length} món?`)) return; setDs((y) => (y.length === 1 ? [donMoi(1)] : y.filter((_, j) => j !== i))); setChon((c) => Math.max(0, c > i || c === ds.length - 1 ? c - 1 : c)); };
  const inDon = (id: number, loai: 'in' | 'tem' = 'in') => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; f.src = `/quan-ly/don-hang/${id}/${loai}?tu-dong=1`; document.body.append(f); setTimeout(() => f.remove(), 60_000); };
  const ban = () => { if (dang || !t || (d.dua > 0 && thoi < 0 && d.tra === 'tien_mat')) return; chay(async () => {
    setLoi('');
    try {
      const k = await taoDon({ ...goi, cashGiven: !d.giao && d.tra === 'tien_mat' ? d.dua || Math.max(0, t.due) : null });
      if (k.loi) { setLoi(k.loi); return; }
      const nuoc = d.dong.some((i) => i.mon.kind === 'nuoc'), x = { id: k.id!, thoi: !d.giao && d.tra === 'tien_mat' ? (t.due < 0 ? -t.due : Math.max(0, thoi)) : 0, nuoc };
      setXong(x);
      if (inSau) inDon(x.id);
      phat({ ...MAN_HINH_TRONG, trang: 'xong', tong: t.due, thoi: x.thoi, khach: d.khach?.name ?? '', diemCong: t.pointsEarned });
      const con = ds.filter((y) => y !== d);
      setDs(con.length ? con : [donMoi(1)]); setChon(0);
      oTim.current?.focus();
    } catch { setLoi('Chưa lưu được đơn vì mất kết nối. Bấm lại, hệ thống không tạo trùng đơn.'); }
  }); };

  // Màn hình khách: cùng máy thì gửi thẳng giữa hai cửa sổ; máy khác thì gửi qua máy chủ.
  const kenh = useRef<BroadcastChannel | null>(null), cuoi = useRef<ManHinh>(MAN_HINH_TRONG), hen = useRef<ReturnType<typeof setTimeout>>(undefined), giu = useRef(0);
  const phat = useCallback((m: ManHinh) => {
    const x = { ...m, luc: Date.now() };
    cuoi.current = x; if (m.trang === 'xong') giu.current = Date.now() + 9000;
    kenh.current?.postMessage(x);
    if (mang) { clearTimeout(hen.current); hen.current = setTimeout(() => void fetch(`/api/man-hinh?ma=${maManHinh}`, { method: 'POST', body: JSON.stringify(x) }).catch(() => {}), 250); }
  }, [mang, maManHinh]);
  useEffect(() => { const k = new BroadcastChannel(KENH_MAN_HINH); kenh.current = k; k.onmessage = (e) => { if (e.data === 'hoi') k.postMessage(cuoi.current); }; return () => k.close(); }, []);
  const noiDung: ManHinh = useMemo(() => d.dong.length ? {
    trang: 'ban', luc: 0, dong: d.dong.map((i) => ({ uid: i.uid, ten: i.mon.name, phu: phuDong(i), anh: i.mon.image_url, sl: i.qty, tt: giaBan(i) * i.qty })), tienHang: tam, giam: t ? t.discount + t.voucherDiscount + t.pointsDiscount + t.returnCredit : d.ck, them: t ? t.surcharge + t.shippingFee : d.pt, tong: phaiTra, khach: d.khach?.name ?? '', diem: d.khach?.points ?? null, diemCong: t?.pointsEarned ?? 0, thoi: d.tra === 'tien_mat' ? Math.max(0, thoi) : 0,
    qr: d.tra === 'vietqr' && !d.giao && tk && phaiTra > 0 && t ? { ...tk, soTien: phaiTra, loiNhan: 'PYVY QUAY' } : null,
  } : MAN_HINH_TRONG, [d, t, tam, phaiTra, thoi, tk]);
  useEffect(() => { if (!san) return; const cho = noiDung.trang === 'cho' ? giu.current - Date.now() : 0; if (cho > 0) { const h = setTimeout(() => phat(noiDung), cho); return () => clearTimeout(h); } phat(noiDung); }, [noiDung, san, phat]);

  const banRef = useRef(ban); banRef.current = ban;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const v: Record<string, () => void> = { F1: () => oTim.current?.focus(), F2: moDon, F3: () => setHien('gia'), F4: () => setHien('tra'), F8: () => oKhach.current?.focus(), F9: () => banRef.current() };
      if (!v[e.key]) return;
      e.preventDefault();
      if (!document.querySelector('dialog[open]')) v[e.key]();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [moDon]);

  const dongSua = hien && typeof hien === 'object' && 'sua' in hien ? d.dong.find((x) => x.uid === hien.sua) : null;
  return <div className="quay">
    <header className="quay-dau"><div className="tabs" role="tablist" aria-label="Các đơn đang bán">{ds.map((x, i) => <span key={x.key} className="tab" data-chon={x === d || undefined}><button type="button" role="tab" aria-selected={x === d} onClick={() => { setChon(i); setXong(null); setLoi(''); }}><b>Đơn {x.so}</b><span>{x.khach?.name ?? (x.giao && x.noi ? x.noi : 'Khách lẻ')}{x.dong.length > 0 && `, ${x.dong.reduce((a, y) => a + y.qty, 0)} món`}</span></button><button type="button" className="bo" aria-label={`Bỏ đơn ${x.so}`} onClick={() => dongDon(i)}>×</button></span>)}<button type="button" className="them-tab" aria-label="Thêm đơn, phím F2" onClick={moDon}>+</button></div>
      <div className="hang viec"><button type="button" onClick={() => setHien('gia')}>Kiểm giá <kbd>F3</kbd></button><button type="button" onClick={() => setHien('tra')}>Đổi trả <kbd>F4</kbd></button><button type="button" onClick={() => setHien('man')}>Màn hình khách</button><button type="button" onClick={() => setHien('phim')}>Phím tắt</button></div></header>
    <div className="quay-than"><div className="quay-trai">
      <TimHang chon={them} oTim={oTim} nhan="Quét mã vạch hoặc gõ tên món (F1)" />
      {!coCa && <div className="bao kem hang giua"><span>Chưa mở ca nên tiền mặt hôm nay chưa được đối.</span><Link href="/quan-ly/ca-lam">Mở ca</Link></div>}
      {xong && <div className="bao ok hang giua" role="status"><span style={{ fontSize: 17 }}>Xong đơn {xong.id}.{xong.thoi > 0 && <> Trả lại khách <b style={{ fontSize: 22 }}>{tien(xong.thoi)}</b></>}</span><span className="hang"><button type="button" className="nut vien" onClick={() => inDon(xong.id)}>In hóa đơn</button>{xong.nuoc && <button type="button" className="nut vien" onClick={() => inDon(xong.id, 'tem')}>In tem ly</button>}<Link href={`/quan-ly/don-hang/${xong.id}`}>Xem đơn</Link></span></div>}
      {d.doi && <div className="bao kem hang giua"><span>Khách đổi từ đơn {d.doi.don}: trừ <b>{tien(d.doi.refund)}</b> vào đơn này.</span><button type="button" className="nut nhe" onClick={() => sua({ doi: null })}>Để sau</button></div>}
      <div className="bang dong-ban">{d.dong.length ? <table><thead><tr><th>Món</th><th className="p">Giá</th><th>Số lượng</th><th className="p">Thành tiền</th><th><span className="an">Bỏ</span></th></tr></thead><tbody>{d.dong.map((i) => <tr key={i.uid}><th><span className="mon"><Anh src={i.mon.image_url} /><span><button type="button" className="ten-mon" onClick={() => setHien({ sua: i.uid })}>{i.mon.name}</button>{i.mon.kind !== 'nuoc' && i.qty > i.mon.stock && <> <span className={tonAm ? 'nhan kem' : 'nhan do'}>{tonAm ? `máy báo còn ${i.mon.stock}` : `chỉ còn ${i.mon.stock}`}</span></>}<button type="button" className="phu-mon" onClick={() => setHien({ sua: i.uid })}>{phuDong(i) || 'Thêm ghi chú'}</button></span></span></th><td className="p">{tien(giaBan(i))}{i.gia !== undefined && i.gia !== giaGoc(i) && <><br /><s className="phu nho">{tien(giaGoc(i))}</s></>}</td><td><span className="sl"><button type="button" aria-label={`Bớt ${i.mon.name}`} onClick={() => suaDong(i.uid, { qty: Math.max(1, i.qty - 1) })}>−</button><input aria-label={`Số lượng ${i.mon.name}`} inputMode="numeric" value={i.qty || ''} onFocus={(e) => e.target.select()} onChange={(e) => suaDong(i.uid, { qty: n(e.target.value) })} onBlur={() => !i.qty && suaDong(i.uid, { qty: 1 })} /><button type="button" aria-label={`Thêm ${i.mon.name}`} onClick={() => suaDong(i.uid, { qty: i.qty + 1 })}>+</button></span></td><td className="p dam">{tien(giaBan(i) * i.qty)}</td><td><button type="button" className="nut nhe" onClick={() => boDong(i.uid)}>Bỏ</button></td></tr>)}</tbody></table> : <p className="trong">Quét mã, gõ tên, hoặc bấm món bên dưới.</p>}</div>
      <OBam nhoms={nhoms} them={them} />
    </div>
    <section className="o quay-phai">
      <div className="chia"><button type="button" aria-pressed={!d.giao} onClick={() => sua({ giao: false })}>Mua tại quầy</button><button type="button" aria-pressed={d.giao} onClick={() => sua((x) => ({ giao: true, noi: x.noi || (x.khach?.block ? `${x.khach.block}-${x.khach.apartment}` : '') }))}>Giao lên căn</button></div>
      <ChonKhach key={d.key} o={oKhach} khach={d.khach} doi={(k) => sua((x) => ({ khach: k, diem: 0, noi: k?.block ? `${k.block}-${k.apartment}` : x.noi }))} moi={() => setHien('khach')} />
      {d.giao && <div className="doi"><label className="f">Giao tới căn<input value={d.noi} onChange={(e) => sua({ noi: e.target.value })} placeholder="C-12.08" /></label><label className="f">Lời nhắn<input value={d.note} onChange={(e) => sua({ note: e.target.value })} /></label></div>}
      <details open={!!(d.ma || d.diem || d.ck || d.pt || (!d.giao && d.note)) || undefined}><summary>Giảm giá, phụ thu, ghi chú đơn</summary><div className="cot" style={{ paddingTop: 12 }}>
        <div className="doi"><label className="f">Voucher<input value={d.ma} onChange={(e) => sua({ ma: e.target.value.toUpperCase() })} /></label><label className="f">Đổi điểm<input inputMode="numeric" value={d.diem || ''} disabled={!d.khach} placeholder={d.khach ? `Từ ${doiTu}` : 'Chọn khách'} onChange={(e) => sua({ diem: n(e.target.value) })} /></label>
          <label className="f">Chiết khấu<input inputMode="numeric" value={d.ck ? so(d.ck) : ''} disabled={!suaGia} placeholder={suaGia ? '0' : 'Cần chủ tiệm'} onChange={(e) => sua({ ck: n(e.target.value) })} /></label><label className="f">Phụ thu<input inputMode="numeric" value={d.pt ? so(d.pt) : ''} placeholder="0" onChange={(e) => sua({ pt: n(e.target.value) })} /></label></div>
        {suaGia && tam > 0 && <div className="hang">{[5, 10, 15].map((p) => <button type="button" key={p} className="chip vien" onClick={() => sua({ ck: Math.floor((tam * p) / 100 / 500) * 500, ckNote: `${p}%` })}>Giảm {p}%</button>)}</div>}
        {!d.giao && <label className="f">Ghi chú đơn<input value={d.note} onChange={(e) => sua({ note: e.target.value })} /></label>}</div></details>
      {t && <div className="cot" style={{ gap: 5 }}>{([['Tiền hàng', t.subtotal], ['Chiết khấu', -t.discount], [`Voucher ${d.ma}`, -t.voucherDiscount], [`${t.pointsUsed} điểm`, -t.pointsDiscount], ['Phụ thu', t.surcharge], ['Phí giao', t.shippingFee], ['Hàng khách trả lại', -t.returnCredit]] as [string, number][]).filter((x, i) => i === 0 || x[1]).map(([a, b]) => <div className="dong" key={a}><span>{a}</span><span>{b < 0 ? '−' : ''}{tien(Math.abs(b))}</span></div>)}</div>}
      <div><span className="phu">{phaiTra < 0 ? 'Trả lại khách' : 'Khách cần trả'}</span><div className="so tong-quay">{tien(Math.abs(phaiTra))}</div>{t && t.pointsEarned > 0 && <span className="phu">Khách được cộng {t.pointsEarned} điểm</span>}</div>
      <div className="chia"><button type="button" aria-pressed={d.tra === 'tien_mat'} onClick={() => sua({ tra: 'tien_mat' })}>Tiền mặt</button><button type="button" aria-pressed={d.tra === 'vietqr'} onClick={() => sua({ tra: 'vietqr' })}>Chuyển khoản</button></div>
      {!d.giao && d.tra === 'tien_mat' && phaiTra > 0 && <><label className="f">Khách đưa<input inputMode="numeric" value={d.dua ? so(d.dua) : ''} placeholder="Bỏ trống nếu đưa vừa đủ" onChange={(e) => sua({ dua: n(e.target.value) })} /></label><div className="tien-nhanh">{goiY(phaiTra).map((v) => <button type="button" key={v} className="chip vien" aria-pressed={d.dua === v} onClick={() => sua({ dua: v })}>{so(v / 1000)}k</button>)}</div>{d.dua > 0 && <div className="dong"><b>{thoi < 0 ? 'Còn thiếu' : 'Trả lại khách'}</b><span className="so vua">{tien(Math.abs(thoi))}</span></div>}</>}
      {!d.giao && d.tra === 'vietqr' && t && phaiTra > 0 && (tk ? <MaQr tk={tk} soTien={phaiTra} loiNhan="PYVY QUAY" /> : <span className="phu">Chủ tiệm nhập tài khoản ngân hàng trong Cài đặt để hiện mã VietQR ở đây.</span>)}
      {(loi || (loiTinh && d.dong.length > 0)) && <div className="bao loi" role="alert">{loi || loiTinh}</div>}
      <div className="thu"><button ref={nutThu} type="button" className="nut to" disabled={dang || !t || (d.dua > 0 && thoi < 0 && d.tra === 'tien_mat')} onClick={ban}>{dang ? 'Đang lưu…' : d.giao ? 'Tạo đơn giao' : phaiTra < 0 ? 'Trả tiền khách' : d.tra === 'vietqr' ? 'Đã nhận chuyển khoản' : 'Thu tiền'} <kbd>F9</kbd></button><label className="tick"><input type="checkbox" checked={inSau} onChange={(e) => { setInSau(e.target.checked); localStorage.setItem(LUU + '-in', e.target.checked ? '1' : '0'); }} />In hóa đơn sau khi bán</label></div>
    </section></div>
    {hien === 'gia' && <KiemGia chu={chu} dong={() => setHien(null)} them={(m) => { setHien(null); them(m); }} />}
    {hien === 'tra' && <DoiTra dong={() => setHien(null)} doiMon={(p) => { setHien(null); sua({ doi: p }); setTimeout(() => oTim.current?.focus()); }} />}
    {hien === 'khach' && <KhachMoi dong={() => setHien(null)} xong={(k) => { setHien(null); sua({ khach: k, diem: 0, noi: k.block ? `${k.block}-${k.apartment}` : d.noi }); }} />}
    {hien === 'man' && <Hop ten="Màn hình cho khách xem" dong={() => setHien(null)}><p><b>Màn hình thứ hai cắm vào máy này:</b> mở cửa sổ mới, kéo sang màn hình đó rồi nhấn F11.</p><a className="nut" href={`/man-hinh-khach?ma=${maManHinh}`} target="_blank">Mở cửa sổ màn hình khách</a><p><b>Máy tính bảng hoặc điện thoại riêng:</b> bật công tắc dưới đây, rồi mở địa chỉ này trên máy đó. Địa chỉ chỉ xem được đơn đang bán, không vào được phần quản lý.</p><label className="tick"><input type="checkbox" checked={mang} onChange={(e) => { setMang(e.target.checked); localStorage.setItem(LUU + '-mang', e.target.checked ? '1' : '0'); }} />Gửi đơn sang máy khác</label>{mang && <input readOnly aria-label="Địa chỉ màn hình khách" value={`${location.origin}/man-hinh-khach?ma=${maManHinh}`} onFocus={(e) => e.target.select()} />}{mang && location.hostname === 'localhost' && <p className="phu">Máy khác không mở được chữ “localhost”. Thay bằng địa chỉ máy này trong mạng wifi, ví dụ http://192.168.1.10:3000.</p>}</Hop>}
    {hien === 'phim' && <Hop ten="Phím tắt" dong={() => setHien(null)} rong={400}>{[['F1', 'Tìm hoặc quét món'], ['F2', 'Mở đơn mới'], ['F3', 'Kiểm giá'], ['F4', 'Đổi trả'], ['F8', 'Tìm khách'], ['F9', 'Thu tiền'], ['Esc', 'Đóng hộp thoại']].map(([a, b]) => <div className="dong" key={a}><kbd>{a}</kbd><span>{b}</span></div>)}</Hop>}
    {hien && typeof hien === 'object' && 'nuoc' in hien && <ChonNuoc mon={hien.nuoc} dong={() => setHien(null)} xong={(c, note, qty) => { setHien(null); setXong(null); const m = hien.nuoc; if (!note && qty === 1) them(m, c); else sua((x) => ({ dong: [...x.dong, { uid: ma(), mon: m, qty, chon: [...c].sort((a, b) => a - b), note }] })); }} />}
    {dongSua && <SuaDong key={dongSua.uid} d={dongSua} suaGia={suaGia} dong={() => setHien(null)} luu={(o) => { suaDong(dongSua.uid, o); setHien(null); }} />}
  </div>;
}
/** Các mệnh giá khách hay đưa cho số tiền này: vừa đủ, làm tròn lên từng tờ. */
export function goiY(t: number) {
  return [...new Set([t, ...[10000, 20000, 50000, 100000, 200000, 500000].map((m) => Math.ceil(t / m) * m)])].filter((v) => v >= t).sort((a, b) => a - b).slice(0, 5);
}
function OBam({ nhoms, them }: { nhoms: NhomHang[]; them: (m: MonTim) => void }) {
  const [khu, setKhu] = useState<'hang' | 'nuoc'>('hang'), [nhom, setNhom] = useState<number | null>(null), [ds, setDs] = useState<MonTim[] | null>(null), nho = useRef(new Map<string, MonTim[]>());
  useEffect(() => { const k = `${khu}-${nhom}`; let con = true; setDs(nho.current.get(k) ?? null); layO(khu, nhom).then((r) => { nho.current.set(k, r); if (con) setDs(r); }, () => {}); return () => { con = false; }; }, [khu, nhom]);
  return <section className="o-bam"><div className="hang"><div className="chia nho"><button type="button" aria-pressed={khu === 'hang'} onClick={() => { setKhu('hang'); setNhom(null); }}>Tạp hóa</button><button type="button" aria-pressed={khu === 'nuoc'} onClick={() => { setKhu('nuoc'); setNhom(null); }}>Nước, cà phê</button></div>
    <div className="cuon"><button type="button" className="chip" aria-pressed={!nhom} onClick={() => setNhom(null)}>{khu === 'hang' ? 'Bán chạy' : 'Cả menu'}</button>{nhoms.filter((g) => g.kind === khu).map((g) => <button type="button" key={g.id} className="chip" aria-pressed={nhom === g.id} onClick={() => setNhom(g.id)}>{g.name}</button>)}</div></div>
    <div className={`luoi-o ${khu}`}>{ds?.map((m) => <button type="button" key={m.id} onClick={() => them(m)}>{khu === 'hang' && <Anh src={m.image_url} />}<span><b>{m.name}</b><span>{tien(m.price)}{khu === 'hang' && <i>còn {m.stock}</i>}</span></span></button>)}{ds?.length === 0 && <p className="trong">Nhóm này chưa có món đang bán.</p>}</div></section>;
}
function ChonKhach({ khach, doi, moi, o }: { khach: Khach | null; doi: (k: Khach | null) => void; moi: () => void; o: React.RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState(''), [kq, setKq] = useState<Khach[] | null>(null);
  useEffect(() => { if (q.trim().length < 2) { setKq(null); return; } let con = true; const h = setTimeout(() => timKhach(q).then((r) => con && setKq(r)), 200); return () => { con = false; clearTimeout(h); }; }, [q]);
  if (khach) return <div className="the-khach"><div><b>{khach.name}</b><br />{[khach.block && `${khach.block}-${khach.apartment}`, khach.phone].filter(Boolean).join(', ')}<br />Có {so(khach.points)} điểm</div><button type="button" className="nut nhe" onClick={() => { doi(null); setQ(''); }}>Bỏ chọn</button></div>;
  return <div className="hang" style={{ flexWrap: 'nowrap' }}><div className="tim" style={{ flex: 1 }}><input ref={o} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && kq?.length) { e.preventDefault(); doi(kq[0]); } if (e.key === 'Escape') setQ(''); }} placeholder="Khách: số điện thoại, căn hộ (F8)" aria-label="Tìm khách" autoComplete="off" />{kq && <div className="ket-qua">{kq.map((k) => <button type="button" key={k.id} onClick={() => doi(k)}><span><b>{k.name}</b><br /><span className="phu nho">{[k.block && `${k.block}-${k.apartment}`, k.phone, `${k.points} điểm`].filter(Boolean).join(', ')}</span></span></button>)}{!kq.length && <p className="trong">Chưa có khách này.</p>}</div>}</div><button type="button" className="nut vien" onClick={moi}>Thêm</button></div>;
}
function KhachMoi({ dong, xong }: { dong: () => void; xong: (k: Khach) => void }) {
  const [loi, setLoi] = useState(''), [dang, chay] = useTransition();
  return <Hop ten="Thêm khách" dong={dong}><form className="cot" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? ''); chay(async () => { const r = await themKhachNhanh({ name: g('name'), phone: g('phone'), block: g('block'), apartment: g('apartment') }); if ('loi' in r) setLoi(r.loi); else xong(r.khach); }); }}><label className="f">Số điện thoại<input name="phone" inputMode="tel" data-dau="" required /></label><label className="f">Tên<input name="name" required /></label><div className="doi"><label className="f">Block<input name="block" /></label><label className="f">Căn hộ<input name="apartment" placeholder="12.08" /></label></div>{loi && <div className="bao loi" role="alert">{loi}</div>}<button className="nut" disabled={dang}>Thêm và chọn khách này</button></form></Hop>;
}
function ChonNuoc({ mon, dong, xong }: { mon: MonTim; dong: () => void; xong: (c: number[], note: string, qty: number) => void }) {
  const [chon, setChon] = useState(() => macDinh(mon.tuyChon)), [note, setNote] = useState(''), [qty, setQty] = useState(1), t = thieu(mon.tuyChon, chon);
  return <Hop ten={mon.name} dong={dong} rong={700}><TuyChon nhom={mon.tuyChon} chon={chon} doi={setChon} /><label className="f">Ghi chú cho quầy pha<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: để riêng trân châu" /></label>
    <div className="hang giua"><span className="sl"><button type="button" aria-label="Bớt một ly" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b style={{ minWidth: 30, textAlign: 'center', fontSize: 20 }}>{qty}</b><button type="button" aria-label="Thêm một ly" onClick={() => setQty(qty + 1)}>+</button></span><button type="button" className="nut to" style={{ flex: 1 }} disabled={!!t} onClick={() => xong(chon, note.trim(), qty)}>{t ? `Chọn ${t.name.toLowerCase()}` : `Thêm vào đơn, ${tien((mon.price + giaTuyChon(mon.tuyChon, chon)) * qty)}`}</button></div></Hop>;
}
function SuaDong({ d, suaGia, dong, luu }: { d: Dong; suaGia: boolean; dong: () => void; luu: (o: Partial<Dong>) => void }) {
  const [chon, setChon] = useState(d.chon), [note, setNote] = useState(d.note), [gia, setGia] = useState(d.gia === undefined ? '' : so(d.gia)), goc = d.mon.price + giaTuyChon(d.mon.tuyChon, chon), t = thieu(d.mon.tuyChon, chon);
  return <Hop ten={d.mon.name} dong={dong} rong={680}>{d.mon.tuyChon.length > 0 && <TuyChon nhom={d.mon.tuyChon} chon={chon} doi={setChon} />}
    <label className="f">Ghi chú cho món này<input value={note} onChange={(e) => setNote(e.target.value)} data-dau={d.mon.tuyChon.length ? undefined : ""} maxLength={200} /></label>{d.mon.kind === 'hang' && <div className="hang">{GHI_CHU.map((g) => <button type="button" key={g} className="chip vien" aria-pressed={note === g} onClick={() => setNote(note === g ? '' : g)}>{g}</button>)}</div>}
    <label className="f">Giá bán riêng cho đơn này<input inputMode="numeric" value={gia} disabled={!suaGia} placeholder={so(goc)} onChange={(e) => setGia(e.target.value.trim() ? so(n(e.target.value)) : '')} /><small>{suaGia ? 'Bỏ trống để bán đúng giá niêm yết. Giá trong danh mục không đổi.' : 'Chủ tiệm mới sửa được giá.'}</small></label>
    <button type="button" className="nut" disabled={!!t} onClick={() => luu({ chon: [...chon].sort((a, b) => a - b), note: note.trim(), gia: gia && n(gia) !== goc ? n(gia) : undefined })}>{t ? `Chọn ${t.name.toLowerCase()}` : 'Lưu món này'}</button></Hop>;
}
