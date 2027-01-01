import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { NutThem } from '@/components/web/gio';
import { Icon } from '@/components/web/hinh';
import { AnhMon, Gia, Giam, KhuMon } from '@/components/web/mon';
import { getDb } from '@/lib/db';
import { docCaiDat } from '@/lib/nghiep-vu';
import { tien } from '@/lib/nhan';
import { dsMon, motMon } from '@/lib/web';
type P = { params: Promise<{ id: string }> };
const doc = cache(async (id: string) => (/^\d{1,9}$/.test(id) ? motMon(Number(id)) : null));
export async function generateMetadata({ params }: P): Promise<Metadata> { const m = await doc((await params).id); return m ? { title: m.name, description: `${m.name}, ${tien(m.price)}. Giao tận căn hộ trong Citihome.` } : {}; }
export default async function Page({ params }: P) {
  const m = await doc((await params).id);
  if (!m) notFound();
  const db = await getDb(), nuoc = m.kind === 'nuoc', [gan, cung, cd] = await Promise.all([!nuoc && m.subgroup ? dsMon({ nhom: m.category_id, con: m.subgroup, moi: 13 }) : null, dsMon(nuoc ? { kind: 'nuoc', moi: 13 } : { nhom: m.category_id, moi: 24 }), docCaiDat(db)]), khac = [...new Map([...(gan?.ds ?? []), ...cung.ds].map((x) => [x.id, x])).values()].filter((x) => x.id !== m.id).slice(0, 12), td = cd.tichDiem, diem = Math.floor(m.price / td.dongMoiDiem);
  return <main className="w-trang"><nav className="w-duong" aria-label="Đường dẫn"><Link href="/">Trang chủ</Link><span>/</span><Link href={nuoc ? '/nuoc' : `/cho?nhom=${m.category_id}`}>{nuoc ? 'Nước và cà phê' : (m.nhom ?? 'Cả tiệm')}</Link>{m.subgroup && <><span>/</span><Link href={`/cho?nhom=${m.category_id}&con=${encodeURIComponent(m.subgroup)}`}>{m.subgroup}</Link></>}</nav>
    <div className="w-mon"><div className="w-mon-anh"><AnhMon src={m.image_url} kind={m.kind} alt={m.name} /><Giam m={m} /></div>
      <div className="w-mon-mua"><Gia m={m} lon /><h1>{m.name}</h1>{m.kind === 'hang' && m.stock <= 5 && <b className="w-it">Chỉ còn {m.stock}</b>}<div className="w-mon-nut"><NutThem mon={m} lon /></div>
        <ul><li><Icon ten="giao" co={22} />Giao lên căn hộ, phí giao {tien(cd.phiGiao)}{cd.mienPhiTu > 0 && `, miễn phí cho đơn từ ${tien(cd.mienPhiTu)}`}</li>{td.bat && diem > 0 && <li><Icon ten="diem" co={22} />Mua món này được {diem} điểm</li>}</ul>{(m.brand || m.unit) && <p className="phu nho">{[m.brand && `Thương hiệu: ${m.brand}`, m.unit && `Đơn vị: ${m.unit}`].filter(Boolean).join('. ')}</p>}</div>
      {m.description && <section className="w-mo-ta"><h2>Mô tả</h2><p>{m.description}</p></section>}</div>
    {khac.length > 0 && <KhuMon id="tuong-tu" ten={nuoc ? 'Uống thêm món khác' : 'Món cùng kệ'} ds={khac} mau="kem" />}</main>;
}
