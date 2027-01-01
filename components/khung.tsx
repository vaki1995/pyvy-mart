'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ThongBao } from './thong-bao';

type Muc = [string, string, boolean?];
const NHOM: [string, Muc[]][] = [
  ['Bán', [['/quan-ly', 'Hôm nay'], ['/quan-ly/ban-hang', 'Bán hàng'], ['/quan-ly/don-hang', 'Đơn hàng'], ['/quan-ly/pha-che', 'Pha chế'], ['/quan-ly/doi-tra', 'Đổi trả'], ['/quan-ly/ca-lam', 'Ca làm']]],
  ['Hàng', [['/quan-ly/hang-hoa', 'Hàng hóa'], ['/quan-ly/do-uong', 'Đồ uống', true], ['/quan-ly/kho', 'Tồn kho'], ['/quan-ly/nhap-hang', 'Nhập hàng', true], ['/quan-ly/han-dung', 'Hạn dùng']]],
  ['Khách', [['/quan-ly/web-app', 'Website và app'], ['/quan-ly/khach', 'Khách'], ['/quan-ly/tich-diem', 'Tích điểm', true], ['/quan-ly/voucher', 'Voucher', true], ['/quan-ly/khuyen-mai', 'Khuyến mãi', true]]],
  ['Tiệm', [['/quan-ly/bao-cao', 'Báo cáo', true], ['/quan-ly/mau-in', 'Mẫu in', true], ['/quan-ly/cai-dat', 'Cài đặt', true]]],
];
/** Khung trang quản lý. Màn bán hàng ẩn menu để dành chỗ cho quầy, bấm nút Menu để mở. */
export function Khung({ chu, ten, cho, pha, dangXuat, children }: { chu: boolean; ten: string; cho: number; pha: number; dangXuat: ReactNode; children: ReactNode }) {
  const p = usePathname(), gon = p === '/quan-ly/ban-hang' || p === '/quan-ly/pha-che', [mo, setMo] = useState(false);
  useEffect(() => setMo(false), [p]);
  return <div className={`khung ${gon ? 'gon' : ''} ${mo ? 'mo' : ''}`}>
    <button type="button" className="nut vien mo-menu" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? 'Đóng' : 'Menu'}</button>
    {mo && <div className="man" onClick={() => setMo(false)} />}
    <aside className="ben"><Link href="/quan-ly"><img src="/brand/logo4.svg" alt="PyVy's Mart" /></Link>
      <nav aria-label="Quản lý">{NHOM.map(([n, ds]) => { const d = ds.filter((m) => chu || !m[2]); return <div key={n}><span className="nhom">{n}</span>{d.map(([h, t]) => { const so = h.endsWith('/don-hang') ? cho : h.endsWith('/pha-che') ? pha : 0; return <Link key={h} href={h} aria-current={(h === '/quan-ly' ? p === h : p.startsWith(h)) ? 'page' : undefined}>{t}{so > 0 && <span>{so}</span>}</Link>; })}</div>; })}</nav>
      <div className="toi"><span><b>{ten}</b><br /><span className="phu nho">{chu ? 'Chủ tiệm' : 'Nhân viên'}</span></span>{dangXuat}</div></aside>
    <main>{children}</main><ThongBao />
  </div>;
}
