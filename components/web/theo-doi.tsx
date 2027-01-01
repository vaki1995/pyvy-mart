'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useGio, type DongGio } from './gio';
export function TuTai({ giay }: { giay: number }) { const r = useRouter(); useEffect(() => { const h = setInterval(() => { if (!document.hidden) r.refresh(); }, giay * 1000); return () => clearInterval(h); }, [r, giay]); return null; }
export function MuaLai({ ds }: { ds: Omit<DongGio, 'uid'>[] }) { const g = useGio(), r = useRouter(); return <button type="button" className="nut vien" onClick={() => { g.themDong(ds); r.push('/gio'); }}>Mua lại đơn này</button>; }
