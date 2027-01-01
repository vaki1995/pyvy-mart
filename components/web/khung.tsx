'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tien } from '@/lib/nhan';
import { useGio } from './gio';
import { Gio, Icon } from './hinh';

const MUC: [string, string, string][] = [['/', 'Trang chủ', 'nha'], ['/cho', 'Cả tiệm', 'ke'], ['/nuoc', 'Nước', 'ly'], ['/tai-khoan', 'Tài khoản', 'nguoi']];
export function Dau({ coHang }: { coHang: boolean }) {
  const p = usePathname(), g = useGio(), muc = MUC.filter((m) => coHang || m[0] !== '/cho');
  return <><header className="w-dau"><div className="w-hop"><Link href="/" aria-label="PyVy's Mart, về trang chủ"><img className="to" src="/brand/logo4.svg" alt="" /><img className="be" src="/brand/markw.svg" alt="" /></Link>
    <form action="/cho" role="search" className="w-tim"><Icon ten="tim" co={20} /><input name="q" type="search" placeholder="Nhà mình đang thiếu gì?" aria-label="Tìm món trong tiệm" autoComplete="off" /></form>
    <nav aria-label="Chính">{muc.slice(1).map(([h, t]) => <Link key={h} href={h} aria-current={p.startsWith(h) ? 'page' : undefined}>{t === 'Nước' ? 'Nước và cà phê' : t}</Link>)}</nav>
    <Link className="nut w-gio" href="/gio"><Gio co={26} />{g.so ? `${g.so} món, ${tien(g.ds.reduce((a, d) => a + d.gia * d.qty, 0))}` : 'Giỏ hàng'}</Link></div></header>
    <nav className="w-day" aria-label="Chuyển trang">{muc.slice(0, Math.ceil(muc.length / 2)).map(o)}<Link className="w-day-gio" href="/gio" aria-label={`Giỏ hàng, ${g.so} món`} aria-current={p === '/gio' ? 'page' : undefined}><Gio co={62} /><b>{g.so || ''}</b></Link>{muc.slice(Math.ceil(muc.length / 2)).map(o)}</nav></>;
  function o([h, t, i]: [string, string, string]) { return <Link key={h} href={h} aria-current={(h === '/' ? p === h : p.startsWith(h)) ? 'page' : undefined}><Icon ten={i} />{t}</Link>; }
}
