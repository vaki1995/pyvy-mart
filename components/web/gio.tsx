'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { MonWeb } from '@/lib/web';
import { chuTuyChon, giaTuyChon, macDinh, thieu, TuyChon } from '../quay/tuy-chon';
import { Hop } from '../hop';
import { tien } from '@/lib/nhan';
import { Icon } from './hinh';

export type DongGio = { uid: string; id: number; name: string; unit: string; gia: number; anh: string; kind: string; max: number; qty: number; chon: number[]; chu: string; note: string };
type Ctx = { san: boolean; ds: DongGio[]; so: number; them: (m: MonWeb, chon?: number[], note?: string, qty?: number) => void; themDong: (d: Omit<DongGio, 'uid'>[]) => void; doi: (uid: string, o: Partial<DongGio>) => void; bo: (uid: string) => void; xoa: () => void };
const C = createContext<Ctx | null>(null), LUU = 'pyvy-gio-1';
export const useGio = () => useContext(C)!;
const gop = (x: DongGio[], m: Omit<DongGio, 'uid'>) => { const k = JSON.stringify(m.chon), co = x.find((d) => d.id === m.id && JSON.stringify(d.chon) === k && d.note === m.note); return co ? x.map((d) => (d === co ? { ...d, ...m, qty: Math.min(m.max, d.qty + m.qty) } : d)) : [...x, { ...m, uid: crypto.randomUUID?.() ?? String(Date.now() + Math.random()) }]; };
export function GioHang({ children }: { children: ReactNode }) {
  const [ds, setDs] = useState<DongGio[]>([]), [san, setSan] = useState(false), [bao, setBao] = useState('');
  useEffect(() => {
    const doc = () => { try { const x = JSON.parse(localStorage.getItem(LUU) ?? '[]'); if (Array.isArray(x)) setDs(x); } catch {} };
    doc(); setSan(true);
    const f = (e: StorageEvent) => { if (e.key === LUU) doc(); };
    window.addEventListener('storage', f);
    if ('serviceWorker' in navigator && location.hostname !== 'localhost') void navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => window.removeEventListener('storage', f);
  }, []);
  useEffect(() => { if (san) localStorage.setItem(LUU, JSON.stringify(ds)); }, [ds, san]);
  useEffect(() => { if (!bao) return; const h = setTimeout(() => setBao(''), 2200); return () => clearTimeout(h); }, [bao]);
  const themDong = useCallback((m: Omit<DongGio, 'uid'>[]) => setDs((x) => m.reduce(gop, x)), []);
  const v = useMemo<Ctx>(() => ({ san, ds, so: ds.reduce((a, d) => a + d.qty, 0), themDong,
    them: (m, chon = [], note = '', qty = 1) => { const c = [...chon].sort((a, b) => a - b); themDong([{ id: m.id, name: m.name, unit: m.unit, gia: m.price + giaTuyChon(m.tuyChon, c), anh: m.image_url, kind: m.kind, max: m.kind === 'nuoc' ? 99 : m.stock, qty, chon: c, chu: chuTuyChon(m.tuyChon, c), note }]); setBao(`Đã thêm ${m.name}`); },
    doi: (uid, o) => setDs((x) => x.map((d) => (d.uid === uid ? { ...d, ...o } : d))), bo: (uid) => setDs((x) => x.filter((d) => d.uid !== uid)), xoa: () => setDs([]) }), [ds, san, themDong]);
  return <C.Provider value={v}>{children}<div className="w-bao" role="status">{bao && <span>{bao}</span>}</div></C.Provider>;
}
export function ChonMon({ mon, dong }: { mon: MonWeb; dong: () => void }) {
  const g = useGio(), [chon, setChon] = useState(() => macDinh(mon.tuyChon)), [note, setNote] = useState(''), [qty, setQty] = useState(1), t = thieu(mon.tuyChon, chon);
  return <Hop ten={mon.name} dong={dong} rong={600}><TuyChon nhom={mon.tuyChon} chon={chon} doi={setChon} /><label className="f">Dặn thêm<input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: để riêng trân châu" /></label>
    <div className="hang dinh" style={{ flexWrap: 'nowrap' }}><Sl n={qty} max={20} ten={mon.name} doi={setQty} /><button type="button" className="nut to" style={{ flex: 1 }} disabled={!!t} onClick={() => { g.them(mon, chon, note.trim(), qty); dong(); }}>{t ? `Chọn ${t.name.toLowerCase()}` : `Thêm vào giỏ, ${tien((mon.price + giaTuyChon(mon.tuyChon, chon)) * qty)}`}</button></div></Hop>;
}
export function Sl({ n, max, ten, doi, nho }: { n: number; max: number; ten: string; doi: (n: number) => void; nho?: boolean }) { return <span className="sl"><button type="button" aria-label={`Bớt ${ten}`} disabled={n <= (nho ? 0 : 1)} onClick={() => doi(n - 1)}>−</button><b aria-live="polite">{n}</b><button type="button" aria-label={`Thêm ${ten}`} disabled={n >= max} onClick={() => doi(n + 1)}>+</button></span>; }
/** Nút Mua trên từng món. Đã có trong giỏ thì thành nút tăng giảm ngay tại chỗ. */
export function NutThem({ mon, lon }: { mon: MonWeb; lon?: boolean }) {
  const g = useGio(), [mo, setMo] = useState(false), dong = g.ds.filter((d) => d.id === mon.id), co = dong.reduce((a, d) => a + d.qty, 0), chon = mon.tuyChon.length > 0, max = mon.kind === 'hang' ? mon.stock : 99, d = dong.at(-1);
  return <>{co > 0 && !chon && d ? <div className={`w-mua ${lon ? 'lon' : ''}`} data-co><button type="button" aria-label={`Bớt ${mon.name}`} onClick={() => (d.qty > 1 ? g.doi(d.uid, { qty: d.qty - 1 }) : g.bo(d.uid))}>−</button><b aria-live="polite">{co}</b><button type="button" aria-label={`Thêm ${mon.name}`} disabled={co >= max} onClick={() => g.doi(d.uid, { qty: d.qty + 1 })}>+</button></div>
    : <button type="button" className={`w-mua ${lon ? 'lon' : ''}`} aria-label={`${chon ? 'Chọn' : 'Mua'} ${mon.name}${co ? `, đang có ${co}` : ''}`} onClick={() => (chon ? setMo(true) : g.them(mon))}><Icon ten="xe" co={lon ? 22 : 18} />{chon ? (co ? `Chọn thêm (${co})` : 'Chọn mua') : 'Mua'}</button>}{mo && <ChonMon mon={mon} dong={() => setMo(false)} />}</>;
}
