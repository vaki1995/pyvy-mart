/* eslint-disable @next/next/no-img-element */
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { GioHang } from '@/components/web/gio';
import { BenTrai, Dau } from '@/components/web/khung';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { khachWeb } from '@/lib/khach-phien';
import { DANG_KM, dangMo, docCaiDat } from '@/lib/nghiep-vu';
import { banWeb, dsNhom } from '@/lib/web';
import './web.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: "PyVy's Mart, tạp hóa giao tận căn hộ Citihome", template: "%s | PyVy's Mart" }, description: 'Tạp hóa, nước và cà phê trong chung cư Citihome, giao tận cửa căn hộ.', robots: { index: true }, manifest: '/manifest.webmanifest', appleWebApp: { capable: true, title: "PyVy's Mart" }, icons: { icon: '/brand/mark.svg', apple: '/icon/apple.png' } };
export const viewport: Viewport = { themeColor: '#E11F28', viewportFit: 'cover' };
const sdt = (s: string) => s.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4');
export default async function Layout({ children }: { children: React.ReactNode }) {
  const db = await getDb(), ban = await banWeb(), [tt, cd, nhoms, k, [co]] = await Promise.all([docThongTin(), docCaiDat(db), dsNhom(), khachWeb(), db.q<{ km: boolean; nuoc: boolean }>(`select exists (select 1 from products p where ${ban} and ${DANG_KM}) km, exists (select 1 from products p where ${ban} and p.kind='nuoc') nuoc`)]);
  const c = { nhoms, coKm: co.km, coNuoc: co.nuoc };
  return <GioHang><div className="web"><Dau {...c} sdt={tt.sdt} coDiem={cd.tichDiem.bat} khach={k && { points: k.points, verified: k.verified }} />{!cd.nhanDonWeb ? <p className="w-tin">Tiệm đang tạm ngưng nhận đơn trên mạng. Gọi {sdt(tt.sdt)} để đặt hàng.</p> : !dangMo(cd.gioTiem) && <p className="w-tin">Tiệm đã đóng cửa. Bạn cứ đặt, tiệm soạn đơn khi mở lại lúc {cd.gioTiem[0]}.</p>}
    <div className="w-than"><BenTrai {...c} /><div className="w-noi-dung">{children}
      <footer className="w-chan"><div><img src="/brand/logo4.svg" alt={tt.ten} width={170} /><p>{tt.diaChi}</p><p>Tiệm mở {cd.gioTiem.join(' đến ')}<br />Quầy nước {cd.gioNuoc.join(' đến ')}</p></div>
        <div><b>Mua hàng</b>{nhoms.length > 0 && <Link href="/cho">Cả tiệm</Link>}{co.km && <Link href="/cho?km=1">Khuyến mãi</Link>}{co.nuoc && <Link href="/nuoc">Nước và cà phê</Link>}<Link href="/gio">Giỏ hàng</Link></div>
        <div><b>Khách quen</b><Link href="/tai-khoan">Tài khoản và điểm</Link><Link href="/tai-khoan#don">Đơn đã mua</Link><Link href="/#cai-app">Cài app lên điện thoại</Link></div>
        <div><b>Liên hệ</b><a href={`tel:${tt.sdt}`}>{sdt(tt.sdt)}</a>{tt.sdtNuoc && tt.sdtNuoc !== tt.sdt && <a href={`tel:${tt.sdtNuoc}`}>Đặt nước: {sdt(tt.sdtNuoc)}</a>}<span>Gọi hoặc nhắn Zalo</span><Link href="/quyen-rieng-tu">Quyền riêng tư</Link></div></footer></div></div></div></GioHang>;
}
