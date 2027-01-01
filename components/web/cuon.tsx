'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './hinh';
/** Dải kéo ngang, có nút mũi tên khi còn món ở bên đó. */
export function Cuon({ ten, lop, children }: { ten: string; lop: string; children: ReactNode }) {
  const r = useRef<HTMLUListElement>(null), [b, setB] = useState([false, false]);
  const do_ = () => { const e = r.current; if (e) setB([e.scrollLeft > 4, e.scrollLeft + e.clientWidth < e.scrollWidth - 4]); };
  useEffect(() => { do_(); const o = new ResizeObserver(do_); o.observe(r.current!); return () => o.disconnect(); }, [children]);
  const di = (h: number) => r.current?.scrollBy({ left: h * r.current.clientWidth * 0.8, behavior: 'smooth' });
  return <div className="w-cuon"><ul ref={r} className={lop} onScroll={do_}>{children}</ul>{b[0] && <button type="button" className="w-mui trai" aria-label={`${ten}, xem lại phía trước`} onClick={() => di(-1)}><Icon ten="trai" /></button>}{b[1] && <button type="button" className="w-mui" aria-label={`${ten}, xem tiếp`} onClick={() => di(1)}><Icon ten="phai" /></button>}</div>;
}
