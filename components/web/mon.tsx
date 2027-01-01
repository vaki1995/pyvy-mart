/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { MonWeb } from '@/lib/web';
import { tien } from '@/lib/nhan';
import { NutThem } from './gio';
import { Cuon } from './cuon';

const gon = (n: number) => `${(n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}K`;
/** Giá bán; đang khuyến mãi thì kèm giá cũ và số tiền tiết kiệm. */
export function Gia({ m, lon }: { m: Pick<MonWeb, 'price' | 'goc'>; lon?: boolean }) {
  return <span className={`w-gia ${lon ? 'lon' : ''}`}><b>{tien(m.price)}</b>{m.goc !== null && <span><s>{tien(m.goc)}</s> <em>Tiết kiệm {gon(m.goc - m.price)}</em></span>}</span>;
}
export const Giam = ({ m }: { m: Pick<MonWeb, 'price' | 'goc'> }) => (m.goc ? <span className="w-giam">-{Math.max(1, Math.round((1 - m.price / m.goc) * 100))}%</span> : null);
export const AnhMon = ({ src, kind, alt = '' }: { src: string; kind: string; alt?: string }) => <span className={`w-anh ${!src && kind === 'nuoc' ? 'ly' : ''}`}>{src ? <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" /> : <img className="khong" src={kind === 'nuoc' ? '/ve/ly.svg' : '/brand/mark.svg'} alt="" />}</span>;
export function The({ m }: { m: MonWeb }) {
  return <li className="w-the"><Link href={`/mon/${m.id}`}><AnhMon src={m.image_url} kind={m.kind} /><Giam m={m} /><Gia m={m} /><span className="w-ten">{m.name}</span></Link><span className="w-dv">{m.kind === 'hang' && m.stock <= 3 ? <b>Chỉ còn {m.stock}</b> : m.unit}</span><NutThem mon={m} /></li>;
}
export const LuoiMon = ({ ds }: { ds: MonWeb[] }) => <ul className="w-luoi">{ds.map((m) => <The key={m.id} m={m} />)}</ul>;
/** Một khu trên trang chủ: dải tên khu rồi một hàng món kéo ngang. */
export function KhuMon({ id, ten, link, ds, mau }: { id: string; ten: string; link?: string; ds: MonWeb[]; mau: 'do' | 'hong' | 'kem' | 'xanh' }) {
  return <section className="w-khuc" id={id} aria-labelledby={`${id}-ten`}><div className={`w-dai ${mau}`}><h2 id={`${id}-ten`}>{ten}</h2>{link && <Link href={link}>Xem tất cả</Link>}</div><Cuon ten={ten} lop="w-hang">{ds.map((m) => <The key={m.id} m={m} />)}</Cuon></section>;
}
