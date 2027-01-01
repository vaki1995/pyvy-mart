import { dangXuat } from '@/app/actions';
import { Khung } from '@/components/khung';
import { getDb } from '@/lib/db';
import { canDangNhap } from '@/lib/phien';

export const dynamic = 'force-dynamic';
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await canDangNhap();
  const [d] = await (await getDb()).q<{ cho: number; pha: number }>(`select (select count(*)::int from orders where status in ('moi','dang_soan','dang_giao')) cho, (select count(*)::int from orders where brew in ('cho','dang_pha') and status<>'huy') pha`);
  return <Khung chu={u.role === 'owner'} ten={u.name} cho={d.cho} pha={d.pha} dangXuat={<form action={dangXuat}><button className="nut nhe" style={{ padding: 0 }}>Đăng xuất</button></form>}>{children}</Khung>;
}
