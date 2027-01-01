import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Anh } from '@/components/anh';
import { CongThuc, type NL } from '@/components/cong-thuc';
import { FormHang } from '@/components/form-hang';
import { OKhuyenMai } from '@/components/khuyen-mai';
import { KhoMotMon } from '@/components/lo-hang';
import { getDb } from '@/lib/db';
import { docCaiDat } from '@/lib/nghiep-vu';
import { ngayVao, so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Đồ uống' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await canDangNhap(), db = await getDb(), chu = u.role === 'owner';
  const [p] = Number.isInteger(id) ? await db.q('select * from products where id=$1', [id]) : [];
  if (!p) notFound();
  if (p.kind === 'hang') redirect(`/quan-ly/hang-hoa/${id}`);
  const dau = <div><Link href="/quan-ly/do-uong">Tất cả đồ uống</Link><div className="hang" style={{ gap: 18, marginTop: 8 }}>{p.image_url && <Anh src={p.image_url} lon />}<div><h1>{p.name}</h1><p className="phu">{p.kind === 'nuoc' ? p.unit : `Nguyên liệu, đong bằng ${p.unit}`}</p></div></div></div>;
  const form = async () => chu && <section className="o"><h2>{p.kind === 'nuoc' ? 'Thông tin món' : 'Thông tin nguyên liệu'}</h2><FormHang p={p} nhoms={await db.q(`select id, name from categories where kind='nuoc' order by sort, name`)} /></section>;
  if (p.kind === 'nguyen_lieu') {
    const [cd, mon] = await Promise.all([docCaiDat(db), db.q('select p.id, p.name, r.qty from recipes r join products p on p.id=r.product_id where r.ingredient_id=$1 order by p.name', [id])]);
    return <>{dau}<div className="hai"><div className="cot">{await form()}<section className="o"><h2>Dùng trong món</h2>{mon.length ? mon.map((m) => <div className="dong" key={m.id}><Link href={`/quan-ly/do-uong/${m.id}`}>{m.name}</Link><span>{so(m.qty)} {p.unit} một ly</span></div>) : <p className="phu">Chưa món nào dùng nguyên liệu này.</p>}</section></div><div className="cot"><KhoMotMon db={db} p={p as any} chu={chu} bao={cd.baoHan} /></div></div></>;
  }
  const [nhoms, chon, ct, nl, mau] = await Promise.all([
    db.q<{ id: number; name: string }>('select id, name from option_groups order by sort, id'),
    db.q<{ id: number }>('select group_id id from product_options where product_id=$1', [id]),
    db.q<{ id: number; qty: number }>('select r.ingredient_id id, r.qty from recipes r join products n on n.id=r.ingredient_id where r.product_id=$1 order by n.name', [id]),
    db.q<NL>(`select id, name, unit, cost from products where kind='nguyen_lieu' and (active or id in (select ingredient_id from recipes where product_id=$1)) order by name`, [id]),
    db.q<{ id: number; name: string; ct: { id: number; qty: number }[] }>(`select p.id, p.name, json_agg(json_build_object('id', r.ingredient_id, 'qty', r.qty) order by n.name) ct from products p join recipes r on r.product_id=p.id join products n on n.id=r.ingredient_id and n.active where p.id<>$1 group by p.id order by p.name`, [id]),
  ]);
  if (!chu) return <>{dau}<section className="o" style={{ maxWidth: 640 }}><div className="so">{tien(p.price)}</div><h2>Công thức một ly</h2>{ct.length ? ct.map((c) => { const m = nl.find((x) => x.id === c.id); return <div className="dong" key={c.id}><span>{m?.name}</span><b>{so(c.qty)} {m?.unit}</b></div>; }) : <p className="phu">Chủ tiệm chưa viết công thức.</p>}{p.method && <p style={{ whiteSpace: 'pre-wrap' }}>{p.method}</p>}</section></>;
  return <>{dau}<div className="hai"><div className="cot"><CongThuc id={id} gia={p.price} nhoms={nhoms} dauNhom={chon.map((x) => x.id)} dauCt={ct} dauCach={p.method} dauNl={nl} mau={mau} /></div><div className="cot">{await form()}<section className="o"><h2>Khuyến mãi</h2><OKhuyenMai id={id} gia={p.price} von={p.cost} dau={{ gia: p.sale_price, tu: ngayVao(p.sale_from), den: ngayVao(p.sale_to) }} key={`${p.sale_price}${p.sale_to}`} /></section></div></div></>;
}
