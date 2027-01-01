import { randomBytes } from 'node:crypto';
import { Quay, type NhomHang } from '@/components/quay/quay';
import { getDb } from '@/lib/db';
import { docMauIn } from '@/lib/don-in';
import { docCaiDat, docTaiKhoan } from '@/lib/nghiep-vu';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Bán hàng' };
export default async function Page() {
  const u = await canDangNhap(), db = await getDb();
  const [c, tk, mau, nhoms, ca, mh] = await Promise.all([docCaiDat(db), docTaiKhoan(db), docMauIn(), db.q<NhomHang>(`select c.id, c.name, c.kind from categories c where c.kind in ('hang','nuoc') and exists (select 1 from products p where p.category_id=c.id and p.active) order by c.sort, c.name`), db.q('select 1 from shifts where closed_at is null'), db.q<{ key: string }>('select key from displays limit 1')]);
  const ma = mh[0]?.key ?? (await db.q<{ key: string }>('insert into displays (key) values ($1) returning key', [randomBytes(14).toString('hex')]))[0].key, chu = u.role === 'owner';
  return <><h1 className="an">Bán hàng</h1><Quay doiTu={c.tichDiem.doiToiThieu} tk={tk} nhoms={nhoms} chu={chu} suaGia={chu || c.nvGiamGia} tuIn={mau.tuIn} maManHinh={ma} coCa={ca.length > 0} tonAm={c.banAm} /></>;
}
