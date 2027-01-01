import { notFound } from 'next/navigation';
import { NutIn } from '@/components/nut-in';
import { TemLy } from '@/components/tem-ly';
import { docDonIn, docMauIn, docThongTin } from '@/lib/don-in';
import { canDangNhap } from '@/lib/phien';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'In tem ly' };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ 'tu-dong'?: string }> }) {
  await canDangNhap();
  const id = Number((await params).id), [x, mau, tt] = await Promise.all([Number.isInteger(id) ? docDonIn(id) : null, docMauIn(), docThongTin()]);
  if (!x) notFound();
  const ly = x.mon.filter((m: any) => m.kind === 'nuoc').flatMap((m: any) => Array.from({ length: m.qty }, () => ({ ten: m.name as string, phu: m.phu as string, gia: m.price as number })));
  return <div className="trang-in"><style>{`@page { size: ${mau.tem.rong}mm ${mau.tem.cao}mm; margin: 0 }`}</style><NutIn tuDong={!!(await searchParams)['tu-dong']} />{ly.length ? ly.map((l, i) => <TemLy key={i} tem={mau.tem} ly={l} don={id} noi={x.don.giaoToi || x.don.khach} thu={i + 1} tong={ly.length} gio={x.don.luc} ten={tt.ten} />) : <p>Đơn này không có đồ uống.</p>}</div>;
}
