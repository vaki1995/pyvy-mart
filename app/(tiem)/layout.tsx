/* eslint-disable @next/next/no-img-element */
import { dangXuat } from '@/app/actions';
import { Menu } from '@/components/menu';
import { getDb } from '@/lib/db';
import { canDangNhap } from '@/lib/phien';

export const dynamic = 'force-dynamic';
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await canDangNhap();
  const [{ n }] = await (await getDb()).q<{ n: number }>(`select count(*)::int n from orders where status in ('moi','dang_soan','dang_giao')`);
  return (
    <div className="khung">
      <aside className="ben"><img src="/brand/logo4.svg" alt="PyVy's Mart" /><Menu chu={u.role === 'owner'} cho={n} />
        <div className="toi"><span><b>{u.name}</b><br /><span className="phu nho">{u.role === 'owner' ? 'Chủ tiệm' : 'Nhân viên'}</span></span><form action={dangXuat}><button className="nut nhe" style={{ padding: 0 }}>Đăng xuất</button></form></div></aside>
      <main>{children}</main>
    </div>
  );
}
