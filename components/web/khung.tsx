'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { goiY } from '@/app/(web)/hanh-dong';
import type { NhomWeb } from '@/lib/web';
import { so, tien } from '@/lib/nhan';
import { Hop } from '../hop';
import { useGio } from './gio';
import { Icon } from './hinh';

const cho = (o: Record<string, string | number>) => '/cho?' + new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
type Chung = { nhoms: NhomWeb[]; coKm: boolean; coNuoc: boolean; sdt: string; khach: { points: number; verified: boolean } | null; coDiem: boolean };

function OTim() {
  const [q, setQ] = useState(''), [ds, setDs] = useState<Awaited<ReturnType<typeof goiY>> | null>(null), r = useRouter(), p = usePathname(), lan = useRef(0);
  useEffect(() => { setDs(null); lan.current++; }, [p]);
  useEffect(() => { const k = ++lan.current; if (q.trim().length < 2) { setDs(null); return; } const h = setTimeout(() => goiY(q).then((x) => k === lan.current && setDs(x), () => {}), 220); return () => clearTimeout(h); }, [q]);
  return <form action="/cho" role="search" className="w-tim" onSubmit={(e) => { e.preventDefault(); lan.current++; setDs(null); if (q.trim()) r.push(cho({ q: q.trim() })); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDs(null); }}><Icon ten="tim" co={20} /><input name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setDs(null)} placeholder="Tìm món trong tiệm" aria-label="Tìm món trong tiệm" autoComplete="off" />
    {ds && ds.length > 0 && <div className="w-goi-y">{ds.map((m) => <Link key={m.id} href={`/mon/${m.id}`}><span className="anh"><img src={m.anh || (m.kind === 'nuoc' ? '/ve/ly.svg' : '/brand/mark.svg')} alt="" /></span><span>{m.name}</span><b>{tien(m.price)}</b></Link>)}<button className="nut nhe">Xem tất cả kết quả cho “{q.trim()}”</button></div>}</form>;
}
const LUU = 'pyvy-nguoi-nhan';
/** Nơi nhận hàng, ghi trên máy khách và điền sẵn khi đặt. */
function NoiNhan() {
  const [n, setN] = useState({ block: '', apartment: '' }), [mo, setMo] = useState(false), p = usePathname();
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem(LUU) ?? 'null'); if (l) setN({ block: l.block ?? '', apartment: l.apartment ?? '' }); } catch {} }, [p]);
  return <><button type="button" className="w-noi" onClick={() => setMo(true)}><Icon ten="giao" co={22} /><span>{n.block && n.apartment ? <>Giao tới <b>{n.block.toUpperCase()}-{n.apartment}</b></> : <b>Chọn căn hộ nhận hàng</b>}</span><Icon ten="xuong" co={18} /></button>
    {mo && <Hop ten="Giao tới căn nào?" dong={() => setMo(false)} rong={440}><form className="cot" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), x = { block: String(f.get('block')).trim().toUpperCase(), apartment: String(f.get('apartment')).trim() }; let cu = {}; try { cu = JSON.parse(localStorage.getItem(LUU) ?? '{}') ?? {}; } catch {} localStorage.setItem(LUU, JSON.stringify({ ...cu, ...x })); setN(x); setMo(false); }}><p>Tiệm giao trong nội khu Citihome.</p><div className="doi"><label className="f">Block<input name="block" defaultValue={n.block} maxLength={10} required placeholder="C" data-dau="" /></label><label className="f">Căn hộ<input name="apartment" defaultValue={n.apartment} maxLength={15} required placeholder="12.08" /></label></div><button className="nut to">Lưu nơi nhận</button></form></Hop>}</>;
}
function DanhMuc({ nhoms, coKm, coNuoc, dong }: Pick<Chung, 'nhoms' | 'coKm' | 'coNuoc'> & { dong?: () => void }) {
  const [mo, setMo] = useState<number | null>(null), g = nhoms.find((x) => x.id === mo), p = usePathname(), s = useSearchParams(), day = p === '/cho' ? (s.get('km') && !s.get('nhom') ? '/cho?km=1' : s.get('nhom') ? cho({ nhom: s.get('nhom')! }) : '') : p;
  useEffect(() => setMo(null), [p]);
  const muc = (h: string, t: string, anh: React.ReactNode, id?: number) => <li key={h} onMouseEnter={() => !dong && setMo(id ?? null)}><Link href={h} onClick={dong} aria-current={h === day ? 'page' : undefined}><span className="w-tron">{anh}</span><span>{t}</span><Icon ten="phai" co={16} /></Link></li>;
  return <div className="w-dm" onMouseLeave={() => setMo(null)}><ul>{coKm && muc('/cho?km=1', 'Khuyến mãi', <i className="w-km">%</i>)}{coNuoc && muc('/nuoc', 'Nước và cà phê', <img className="ve" src="/ve/ly.svg" alt="" />)}{nhoms.map((x) => muc(cho({ nhom: x.id }), x.name, x.anh ? <img src={x.anh} alt="" loading="lazy" /> : <img className="ve" src="/brand/mark.svg" alt="" />, x.con.length ? x.id : undefined))}</ul>
    {g && <div className="w-bay"><Link href={cho({ nhom: g.id })}><b>{g.name}</b></Link><div>{g.con.map((c) => <Link key={c.ten} href={cho({ nhom: g.id, con: c.ten })}><span className="w-tron lon">{c.anh && <img src={c.anh} alt="" />}</span>{c.ten}</Link>)}</div></div>}</div>;
}
/** Cột danh mục bên trái, chỉ hiện trên màn hình rộng. */
export function BenTrai(c: Pick<Chung, 'nhoms' | 'coKm' | 'coNuoc'>) { return <aside className="w-ben" aria-label="Danh mục hàng"><DanhMuc {...c} /></aside>; }
export function Dau({ nhoms, coKm, coNuoc, sdt, khach, coDiem }: Chung) {
  const p = usePathname(), km = !!useSearchParams().get('km'), g = useGio(), [mo, setMo] = useState(false);
  useEffect(() => setMo(false), [p]);
  const gio = <Link className="w-xe" href="/gio" aria-label={`Giỏ hàng, ${g.so} món`}><span><Icon ten="xe" co={26} /><b>{g.so}</b></span><span className="w-chu">Giỏ hàng</span></Link>;
  const DAY: [string, string, string][] = [['/', 'Trang chủ', 'nha'], ...(coKm ? [['/cho?km=1', 'Khuyến mãi', 'the'] as [string, string, string]] : nhoms.length ? [['/cho', 'Cả tiệm', 'ke'] as [string, string, string]] : []), ...(coNuoc ? [['/nuoc', 'Nước', 'ly'] as [string, string, string]] : []), ['/gio', 'Giỏ hàng', 'xe'], ['/tai-khoan', 'Tài khoản', 'nguoi']];
  return <><header className="w-dau"><div className="w-dau-1"><Link className="w-logo" href="/" aria-label="PyVy's Mart, về trang chủ"><img className="to" src="/brand/markw.svg" alt="" /><span className="to">PyVy's Mart</span><img className="be" src="/brand/logo4.svg" alt="" /></Link>
    <button type="button" className="w-nut-tron" aria-label="Mở danh mục hàng" onClick={() => setMo(true)}><Icon ten="menu" /></button><OTim />
    <nav aria-label="Chính">{coNuoc && <Link href="/nuoc">Menu nước</Link>}<a href={`tel:${sdt}`}>Gọi mua hộ</a></nav>
    <Link className="w-hai" href="/tai-khoan"><Icon ten="nguoi" /><span><small>{khach ? 'Xin chào' : 'Đăng nhập'}</small><b>Tài khoản</b></span></Link><Link className="w-hai" href="/tai-khoan#don"><Icon ten="don" /><span><small>Mua lại</small><b>Đơn hàng</b></span></Link>{gio}</div>
    <div className="w-dau-2"><NoiNhan />{coDiem && <Link className="w-the-nho" href="/tai-khoan"><span className="w-tron"><Icon ten="diem" co={20} /></span><span><b>{khach?.verified ? `${so(khach.points)} điểm` : 'Tích điểm'}</b><small>{khach ? 'Xem ưu đãi của bạn' : 'Đăng nhập để xem điểm'}</small></span></Link>}<a className="w-the-nho" href={`tel:${sdt}`}><span className="w-tron"><Icon ten="goi" co={20} /></span><span><b>{sdt.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3')}</b><small>Gọi hoặc nhắn Zalo</small></span></a></div></header>
    {mo && <div className="w-ngan" role="dialog" aria-modal="true" aria-label="Danh mục hàng" onKeyDown={(e) => e.key === 'Escape' && setMo(false)}><button type="button" className="w-man" aria-label="Đóng danh mục" onClick={() => setMo(false)} /><div><div className="hang giua"><h2>Danh mục</h2><button type="button" autoFocus className="nut vien nho" onClick={() => setMo(false)}>Đóng</button></div><DanhMuc nhoms={nhoms} coKm={coKm} coNuoc={coNuoc} dong={() => setMo(false)} /></div></div>}
    <nav className="w-day" aria-label="Chuyển trang">{DAY.map(([h, t, i]) => <Link key={h} href={h} aria-current={(h === '/' ? p === h : h.includes('km=') ? p === '/cho' && km : p.startsWith(h)) ? 'page' : undefined}><span><Icon ten={i} />{h === '/gio' && g.so > 0 && <b>{g.so}</b>}</span>{t}</Link>)}</nav></>;
}
