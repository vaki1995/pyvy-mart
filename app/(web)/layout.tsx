/* eslint-disable @next/next/no-img-element */
import type { Metadata, Viewport } from 'next';
import { GioHang } from '@/components/web/gio';
import { Dau } from '@/components/web/khung';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { dangMo, docCaiDat } from '@/lib/nghiep-vu';
import { BAN_WEB } from '@/lib/web';
import './web.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: "PyVy's Mart, tạp hóa giao tận căn hộ Citihome", template: "%s | PyVy's Mart" }, description: 'Tạp hóa, nước và cà phê trong chung cư Citihome, giao tận cửa căn hộ.', robots: { index: true }, manifest: '/manifest.webmanifest', appleWebApp: { capable: true, title: "PyVy's Mart" }, icons: { icon: '/brand/mark.svg', apple: '/icon/apple.png' } };
export const viewport: Viewport = { themeColor: '#E11F28', viewportFit: 'cover' };
const sdt = (s: string) => s.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4');
export default async function Layout({ children }: { children: React.ReactNode }) {
  const db = await getDb(), [tt, cd, co] = await Promise.all([docThongTin(), docCaiDat(db), db.q(`select 1 from products p where ${BAN_WEB} and p.kind='hang' limit 1`)]);
  return <GioHang><div className="web"><Dau coHang={co.length > 0} />{!cd.nhanDonWeb ? <p className="w-tin">Tiệm đang tạm ngưng nhận đơn trên mạng. Gọi {sdt(tt.sdt)} để đặt hàng.</p> : !dangMo(cd.gioTiem) && <p className="w-tin">Tiệm đã đóng cửa. Bạn cứ đặt, tiệm soạn đơn khi mở lại lúc {cd.gioTiem[0]}.</p>}
    <div className="w-than">{children}</div>
    <footer className="w-chan"><div className="w-hop"><img src="/brand/markw.svg" alt="" width={78} /><div><b>{tt.ten}</b><br />{tt.diaChi}<br />Tiệm mở {cd.gioTiem.join(' đến ')}, quầy nước {cd.gioNuoc.join(' đến ')}</div><div><a className="so" href={`tel:${tt.sdt}`}>{sdt(tt.sdt)}</a><br />Gọi hoặc nhắn Zalo{tt.sdtNuoc && tt.sdtNuoc !== tt.sdt && <><br />Đặt nước: <a href={`tel:${tt.sdtNuoc}`}>{sdt(tt.sdtNuoc)}</a></>}</div></div></footer></div></GioHang>;
}
