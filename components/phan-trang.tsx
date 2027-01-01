import Link from 'next/link';
export function PhanTrang({ trang, tong, moi, link }: { trang: number; tong: number; moi: number; link: (t: number) => string }) {
  const n = Math.ceil(tong / moi);
  if (n < 2) return null;
  return <nav className="hang" aria-label="Trang">{trang > 1 && <Link className="chip" href={link(trang - 1)}>Trang trước</Link>}<span>Trang {trang} / {n}</span>{trang < n && <Link className="chip" href={link(trang + 1)}>Trang sau</Link>}</nav>;
}
