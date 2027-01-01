import { MenuNuoc } from '@/components/web/mon';
import { getDb } from '@/lib/db';
import { dangMo, docCaiDat } from '@/lib/nghiep-vu';
import { dsMon } from '@/lib/web';
export const metadata = { title: 'Nước và cà phê' };
export default async function Page() {
  const [{ ds }, cd] = await Promise.all([dsMon({ kind: 'nuoc', moi: 200 }), docCaiDat(await getDb())]);
  return <main className="w-nuoc trang"><div className="w-hop w-khu"><div><h1>Nước và cà phê</h1><p>Pha khi bạn đặt, giao lên tận căn. Chọn được đường, đá và topping cho từng ly.</p></div>{!dangMo(cd.gioNuoc) && <div className="bao">Quầy nước nhận đơn từ {cd.gioNuoc[0]} đến {cd.gioNuoc[1]}.</div>}{ds.length ? <MenuNuoc ds={ds} /> : <p>Quầy nước đang nghỉ.</p>}</div></main>;
}
