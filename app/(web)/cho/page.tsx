import Link from 'next/link';
import { PhanTrang } from '@/components/phan-trang';
import { LuoiMon } from '@/components/web/mon';
import { docThongTin } from '@/lib/don-in';
import { so } from '@/lib/nhan';
import { dsMon, dsNhom } from '@/lib/web';
export const metadata = { title: 'Cả tiệm' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; nhom?: string; trang?: string }> }) {
  const sp = await searchParams, q = String(sp.q ?? '').trim().slice(0, 80), nhom = Math.floor(Number(sp.nhom)) || null, trang = Math.min(500, Math.max(1, Math.floor(Number(sp.trang)) || 1));
  const [{ ds, n }, nhoms] = await Promise.all([dsMon({ q, nhom, kind: q ? null : 'hang', trang }), dsNhom()]), ten = nhoms.find((g) => g.id === nhom)?.name;
  const link = (o: Record<string, string | number | null>) => '/cho?' + new URLSearchParams(Object.entries({ q, nhom, ...o }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  return <main className="w-hop w-khu"><div><h1>{q ? `Tìm “${q}”` : (ten ?? 'Cả tiệm')}</h1><span className="phu">{so(n)} món</span></div>
    {!q && <div className="w-nhom"><Link className="chip" href="/cho" aria-current={!nhom ? 'page' : undefined}>Tất cả</Link>{nhoms.map((g) => <Link key={g.id} className="chip" href={link({ nhom: g.id, trang: null })} aria-current={g.id === nhom ? 'page' : undefined}>{g.name}</Link>)}</div>}
    {ds.length ? <LuoiMon ds={ds} /> : <div className="o kem"><h2>Tiệm chưa có món này</h2><p>Thử từ ngắn hơn, hoặc gọi <a href={`tel:${(await docThongTin()).sdt}`}>tiệm</a> để nhờ mua hộ.</p><div><Link className="nut den" href="/cho">Xem cả tiệm</Link></div></div>}
    <PhanTrang trang={trang} tong={n} moi={48} link={(t) => link({ trang: t })} /></main>;
}
