'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MUC: [string, string, boolean?][] = [['/', 'Hôm nay'], ['/ban-hang', 'Bán hàng'], ['/don-hang', 'Đơn hàng'], ['/hang-hoa', 'Hàng hóa'], ['/kho', 'Tồn kho'], ['/nhap-hang', 'Nhập hàng', true], ['/khach', 'Khách'], ['/tich-diem', 'Tích điểm', true], ['/voucher', 'Voucher', true], ['/cai-dat', 'Nhân viên', true]];
export function Menu({ chu, cho }: { chu: boolean; cho: number }) {
  const p = usePathname();
  return <nav aria-label="Quản lý">{MUC.filter((m) => chu || !m[2]).map(([h, t]) => <Link key={h} href={h} aria-current={(h === '/' ? p === '/' : p.startsWith(h)) ? 'page' : undefined}>{t}{h === '/don-hang' && cho > 0 && <span>{cho}</span>}</Link>)}</nav>;
}
