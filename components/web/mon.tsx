/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { MonWeb } from '@/lib/web';
import { tien } from '@/lib/nhan';
import { NutThem } from './gio';
export function LuoiMon({ ds }: { ds: MonWeb[] }) {
  return <ul className="w-luoi">{ds.map((m) => <li key={m.id}><Link href={`/mon/${m.id}`}><span className="w-anh">{m.image_url ? <img src={m.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <img className="khong" src="/brand/mark.svg" alt="" />}</span><span className="w-ten">{m.name}</span></Link><span className="w-dv">{m.unit}{m.kind === 'hang' && m.stock <= 3 && <b> chỉ còn {m.stock}</b>}</span><span className="so">{tien(m.price)}</span><NutThem mon={m} /></li>)}</ul>;
}
/** Menu nước: không cần ảnh, đọc như bảng giá ở quầy. */
export function MenuNuoc({ ds }: { ds: MonWeb[] }) {
  return <div className="w-menu">{[...new Set(ds.map((m) => m.nhom))].map((g) => <section key={g}><h2 className="so">{g}</h2><ul>{ds.filter((m) => m.nhom === g).map((m) => <li key={m.id}>{m.image_url && <img src={m.image_url} alt="" loading="lazy" />}<Link href={`/mon/${m.id}`}>{m.name}</Link><span className="so">{tien(m.price)}</span><NutThem mon={m} /></li>)}</ul></section>)}</div>;
}
