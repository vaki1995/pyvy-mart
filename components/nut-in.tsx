'use client';
import { useEffect } from 'react';
export function NutIn({ tuDong }: { tuDong?: boolean }) {
  useEffect(() => { if (!tuDong) return; void Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]).then(() => setTimeout(() => window.print(), 150)); }, [tuDong]);
  return tuDong ? null : <button type="button" className="nut khong-in" onClick={() => window.print()}>In</button>;
}
