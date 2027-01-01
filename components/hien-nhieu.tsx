'use client';
import { useEffect, useState, useTransition } from 'react';
import { hienNhieu } from '@/app/actions';
/** Thanh việc cho các món đang tick trong bảng hàng hóa. */
export function HienNhieu() {
  const [n, setN] = useState(0), [kq, setKq] = useState(''), [dang, chay] = useTransition();
  const o = () => [...document.querySelectorAll<HTMLInputElement>('input[name=chon]')], tick = (v: boolean) => { o().forEach((x) => (x.checked = v)); setN(v ? o().length : 0); };
  useEffect(() => { const f = (e: Event) => { if ((e.target as HTMLInputElement).name === 'chon') { setN(o().filter((x) => x.checked).length); setKq(''); } }; document.addEventListener('change', f); return () => document.removeEventListener('change', f); }, []);
  const lam = (hien: boolean) => chay(async () => { const r = await hienNhieu(o().filter((x) => x.checked).map((x) => Number(x.value)), hien); setKq(r.loi ?? r.ok ?? ''); tick(false); });
  return <div className="hang" aria-live="polite"><button type="button" className="chip vien" onClick={() => tick(!n)}>{n ? 'Bỏ chọn' : 'Chọn cả trang'}</button>{n > 0 && <><b>{n} món</b><button type="button" className="nut" disabled={dang} onClick={() => lam(true)}>Hiện trên web</button><button type="button" className="nut vien" disabled={dang} onClick={() => lam(false)}>Ẩn khỏi web</button></>}{kq && <span className="nhan xanh">{kq}</span>}</div>;
}
