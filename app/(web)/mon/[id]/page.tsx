/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { NutThem } from '@/components/web/gio';
import { LuoiMon } from '@/components/web/mon';
import { tien } from '@/lib/nhan';
import { dsMon, motMon } from '@/lib/web';
type P = { params: Promise<{ id: string }> };
const doc = cache(async (id: string) => (/^\d{1,9}$/.test(id) ? motMon(Number(id)) : null));
export async function generateMetadata({ params }: P): Promise<Metadata> { const m = await doc((await params).id); return m ? { title: m.name, description: `${m.name}, ${tien(m.price)}. Giao tận căn hộ trong Citihome.` } : {}; }
export default async function Page({ params }: P) {
  const m = await doc((await params).id);
  if (!m) notFound();
  const khac = m.kind === 'hang' ? (await dsMon({ nhom: m.category_id, moi: 6 })).ds.filter((x) => x.id !== m.id).slice(0, 5) : [];
  return <main className="w-hop w-khu"><div className="w-mon"><div className="w-anh">{m.image_url ? <img src={m.image_url} alt={m.name} referrerPolicy="no-referrer" /> : <img className="khong" src="/brand/mark.svg" alt="" />}</div><div className="cot"><Link href={m.kind === 'nuoc' ? '/nuoc' : `/cho?nhom=${m.category_id}`}>{m.nhom ?? 'Cả tiệm'}</Link><h1>{m.name}</h1><span className="phu">{[m.brand, m.unit].filter(Boolean).join(', ')}</span><div className="so w-gia">{tien(m.price)}</div>{m.kind === 'hang' && m.stock <= 5 && <span><b>Chỉ còn {m.stock}</b></span>}<div><NutThem mon={m} lon /></div>{m.description && <p className="w-ta">{m.description}</p>}</div></div>
    {khac.length > 0 && <><h2 className="so">Cùng kệ này</h2><LuoiMon ds={khac} /></>}</main>;
}
