'use client';
import { startTransition, useActionState, type ReactNode } from 'react';
import type { KQ } from '@/lib/hanh-dong';

/** Form gọi một server action và hiện lỗi hoặc kết quả ngay dưới nút. */
export function Form({ action, nut, lop = '', children, className = 'cot' }: { action: (kq: KQ, f: FormData) => Promise<KQ>; nut: string; lop?: string; children?: ReactNode; className?: string }) {
  const [kq, chay, dang] = useActionState(action, {});
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => chay(f)); }}>
      {children}
      <button className={`nut ${lop}`} disabled={dang}>{dang ? 'Đang lưu…' : nut}</button>
      <div aria-live="polite">{!dang && kq.loi && <div className="bao loi">{kq.loi}</div>}{!dang && kq.ok && <div className="bao ok">{kq.ok}</div>}</div>
    </form>
  );
}
