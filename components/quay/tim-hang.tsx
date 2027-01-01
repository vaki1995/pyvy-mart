'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { timHang, type MonTim } from '@/app/actions';
import { tien } from '@/lib/nhan';
import { Anh } from '../anh';

export type { MonTim };
/** Ô tìm hàng. Máy quét gõ mã rồi nhấn Enter: trùng mã vạch thì thêm ngay. */
export function TimHang({ chon, nhan = 'Quét mã vạch hoặc gõ tên hàng', tuDong = true, loai = 'ban', oTim }: { loai?: 'ban' | 'nhap'; oTim?: RefObject<HTMLInputElement | null>; chon: (m: MonTim) => void; nhan?: string; tuDong?: boolean }) {
  const [q, setQ] = useState(''), [ds, setDs] = useState<MonTim[] | null>(null), lan = useRef(0), rieng = useRef<HTMLInputElement>(null), o = oTim ?? rieng;
  useEffect(() => {
    if (!q.trim()) { lan.current++; setDs(null); return; }
    const n = ++lan.current, h = setTimeout(() => timHang(q, loai).then((r) => n === lan.current && setDs(r)), 180);
    return () => clearTimeout(h);
  }, [q, loai]);
  const lay = (m: MonTim) => { lan.current++; chon(m); setQ(''); setDs(null); o.current?.focus(); };
  const enter = async () => { const k = q.trim(); if (!k) return; const n = ++lan.current, r = await timHang(k, loai); if (n !== lan.current) return; if (r.length && (r[0].barcode === k || r.length === 1)) lay(r[0]); else setDs(r); };
  return <div className="tim"><input ref={o} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void enter(); } if (e.key === 'Escape') setQ(''); }} placeholder={nhan} aria-label={nhan} autoFocus={tuDong} data-dau={tuDong ? "" : undefined} autoComplete="off" style={{ minHeight: 58, fontSize: 18 }} />
    {ds && <div className="ket-qua">{ds.length ? ds.map((m) => <button type="button" key={m.id} onClick={() => lay(m)}><Anh src={m.image_url} /><span style={{ flex: 1 }}><b>{m.name}</b><br /><span className="phu nho">{[m.kind === 'nuoc' ? 'Quầy nước' : m.unit, m.kind !== 'nuoc' && `còn ${m.stock}`].filter(Boolean).join(', ')}</span></span><b>{tien(m.price)}</b></button>) : <p className="trong">Không có món nào khớp.</p>}</div>}</div>;
}
