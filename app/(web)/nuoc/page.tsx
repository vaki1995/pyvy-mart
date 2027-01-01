import Link from 'next/link';
import { LuoiMon } from '@/components/web/mon';
import { getDb } from '@/lib/db';
import { dangMo, docCaiDat } from '@/lib/nghiep-vu';
import { dsMon } from '@/lib/web';
export const metadata = { title: 'Nước và cà phê' };
export default async function Page() {
  const [{ ds }, cd] = await Promise.all([dsMon({ kind: 'nuoc', moi: 200 }), docCaiDat(await getDb())]), nhom = [...new Set(ds.map((m) => m.nhom ?? 'Khác'))];
  return <main className="w-trang"><nav className="w-duong" aria-label="Đường dẫn"><Link href="/">Trang chủ</Link><span>/</span><span>Nước và cà phê</span></nav><div><h1>Nước và cà phê</h1><p className="phu">Pha khi bạn đặt, giao lên tận căn. Chọn được đường, đá và topping cho từng ly.</p></div>{!dangMo(cd.gioNuoc) && <div className="bao kem">Quầy nước nhận đơn từ {cd.gioNuoc[0]} đến {cd.gioNuoc[1]}.</div>}
    {nhom.length > 1 && <div className="w-loc">{nhom.map((n, i) => <a key={n} href={`#nuoc-${i}`}>{n}</a>)}</div>}
    {ds.length ? nhom.map((n, i) => <section key={n} id={`nuoc-${i}`} className="w-khuc"><div className={`w-dai ${i % 2 ? 'kem' : 'hong'}`}><h2>{n}</h2></div><LuoiMon ds={ds.filter((m) => (m.nhom ?? 'Khác') === n)} /></section>) : <p>Quầy nước đang nghỉ.</p>}</main>;
}
