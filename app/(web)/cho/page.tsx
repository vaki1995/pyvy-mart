import Link from 'next/link';
import { PhanTrang } from '@/components/phan-trang';
import { Icon } from '@/components/web/hinh';
import { AnhMon, LuoiMon } from '@/components/web/mon';
import { docThongTin } from '@/lib/don-in';
import { so } from '@/lib/nhan';
import { dsMon, dsNhom, SAP, type Sap } from '@/lib/web';
type S = { q?: string; nhom?: string; con?: string; km?: string; sap?: string; trang?: string };
export async function generateMetadata({ searchParams }: { searchParams: Promise<S> }) { const s = await searchParams, n = Number(s.nhom); return { title: s.q ? `Tìm ${String(s.q).slice(0, 60)}` : ((n && (await dsNhom()).find((g) => g.id === n)?.name) || (s.km ? 'Khuyến mãi' : 'Cả tiệm')) }; }
export default async function Page({ searchParams }: { searchParams: Promise<S> }) {
  const sp = await searchParams, q = String(sp.q ?? '').trim().slice(0, 80), nhom = Math.floor(Number(sp.nhom)) || null, con = nhom ? String(sp.con ?? '').slice(0, 60) : '', km = sp.km === '1', sap = Object.hasOwn(SAP, String(sp.sap)) ? (sp.sap as Sap) : null, trang = Math.min(500, Math.max(1, Math.floor(Number(sp.trang)) || 1));
  const [{ ds, n }, nhoms] = await Promise.all([dsMon({ q, nhom, con, km, sap, kind: q || (km && !nhom) ? null : 'hang', trang, moi: 50 }), dsNhom()]), g = nhoms.find((x) => x.id === nhom), ten = q ? `Kết quả cho “${q}”` : con || g?.name || (km ? 'Khuyến mãi' : 'Cả tiệm');
  const link = (o: Record<string, string | number | null>) => '/cho?' + new URLSearchParams(Object.entries({ q, nhom, con, km: km ? 1 : null, sap, trang: null, ...o }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  const o = g?.con.length ? g.con.map((c) => ({ ten: c.ten, n: c.n, anh: c.anh, chon: c.ten === con, h: link({ con: c.ten === con ? null : c.ten }) })) : !q && !nhom ? nhoms.map((x) => ({ ten: x.name, n: x.n, anh: x.anh, chon: false, h: link({ nhom: x.id, con: null }) })) : [];
  return <main className="w-trang"><nav className="w-duong" aria-label="Đường dẫn"><Link href="/">Trang chủ</Link>{g && <><span>/</span>{con ? <Link href={link({ con: null })}>{g.name}</Link> : <span>{g.name}</span>}</>}{(con || !g) && <><span>/</span><span>{con || ten}</span></>}</nav><h1>{ten}</h1>
    {o.length > 1 && <div className="w-o-nhom">{o.map((x) => <Link key={x.ten} href={x.h} aria-current={x.chon ? 'true' : undefined}><span className="w-tron lon"><AnhMon src={x.anh} kind="hang" /></span>{x.ten}</Link>)}</div>}
    <div className="w-loc"><span><Icon ten="the" co={18} />Lọc</span><Link href={link({ km: km ? null : 1 })} aria-current={km ? 'true' : undefined}>Khuyến mãi</Link>{(['re', 'dat', 'ban'] as const).map((k) => <Link key={k} href={link({ sap: sap === k ? null : k })} aria-current={sap === k ? 'true' : undefined}>{SAP[k]}</Link>)}</div>
    <p>Có <b>{so(n)}</b> món{g && !q && ` trong ${con || g.name}`}</p>
    {ds.length ? <LuoiMon ds={ds} /> : <div className="o kem"><h2>Chưa có món nào ở đây</h2><p>{q ? 'Thử từ ngắn hơn, hoặc gọi' : 'Bỏ bớt lựa chọn lọc, hoặc gọi'} <a href={`tel:${(await docThongTin()).sdt}`}>tiệm</a> để nhờ mua hộ.</p><div><Link className="nut den" href="/cho">Xem cả tiệm</Link></div></div>}
    <PhanTrang trang={trang} tong={n} moi={50} link={(t) => link({ trang: t })} /></main>;
}
