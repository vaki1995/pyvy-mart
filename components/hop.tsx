'use client';
import { useEffect, useRef, type ReactNode } from 'react';
/** Hộp thoại nổi. Phím Esc và bấm ra ngoài đều đóng. */
export function Hop({ ten, dong, rong = 560, children }: { ten: string; dong: () => void; rong?: number; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('[data-dau]')?.focus(); return () => d.close(); }, []);
  return <dialog ref={r} className="hop" aria-label={ten} style={{ width: `min(${rong}px, calc(100vw - 24px))` }} onCancel={(e) => { e.preventDefault(); dong(); }} onMouseDown={(e) => { if (e.target === r.current) dong(); }}>
    <div className="hop-trong"><div className="hang giua"><h2>{ten}</h2><button type="button" className="nut vien nho" onClick={dong}>Đóng</button></div>{children}</div></dialog>;
}
