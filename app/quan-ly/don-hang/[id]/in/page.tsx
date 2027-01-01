import { notFound } from 'next/navigation';
import { NutIn } from '@/components/nut-in';
import { PhieuIn } from '@/components/phieu-in';
import { docDonIn, docMauIn, docThongTin } from '@/lib/don-in';
import { canDangNhap } from '@/lib/phien';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'In hóa đơn' };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ 'tu-dong'?: string }> }) {
  await canDangNhap();
  const id = Number((await params).id), [x, mau, tt] = await Promise.all([Number.isInteger(id) ? docDonIn(id) : null, docMauIn(), docThongTin()]);
  if (!x) notFound();
  return <div className="trang-in"><style>{`@page { size: ${mau.kho}mm auto; margin: 0 }`}</style><NutIn tuDong={!!(await searchParams)['tu-dong']} /><PhieuIn mau={mau} don={x.don} tt={tt} tk={x.tk} /></div>;
}
