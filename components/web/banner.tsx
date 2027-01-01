'use client';
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './hinh';
/** Dải banner tự chuyển sau 6 giây. Dừng khi khách rê chuột, đang bấm, hoặc máy tắt hiệu ứng chuyển động. */
export function DaiBanner({ children }: { children: ReactNode }) {
  const n = Children.count(children), r = useRef<HTMLDivElement>(null), [i, setI] = useState(0), [dung, setDung] = useState(false);
  const toi = (k: number) => { const e = r.current; if (e) e.scrollTo({ left: ((k + n) % n) * e.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  useEffect(() => { if (dung || n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const h = setTimeout(() => { if (!document.hidden) toi(i + 1); }, 6000); return () => clearTimeout(h); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [i, dung, n]);
  return <section className="w-banner" aria-label="Chương trình của tiệm" onMouseEnter={() => setDung(true)} onMouseLeave={() => setDung(false)} onFocus={() => setDung(true)} onBlur={() => setDung(false)} onTouchStart={() => setDung(true)}>
    <div ref={r} className="w-banner-ds" onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{children}</div>
    {n > 1 && <><button type="button" className="w-mui trai" aria-label="Banner trước" onClick={() => toi(i - 1)}><Icon ten="trai" /></button><button type="button" className="w-mui" aria-label="Banner sau" onClick={() => toi(i + 1)}><Icon ten="phai" /></button><span className="w-dem">{i + 1}/{n}</span></>}</section>;
}
