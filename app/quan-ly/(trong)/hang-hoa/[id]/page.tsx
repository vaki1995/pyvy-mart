import { notFound, redirect } from 'next/navigation';
import { Anh } from '@/components/anh';
import { FormHang } from '@/components/form-hang';
import { OKhuyenMai } from '@/components/khuyen-mai';
import { KhoMotMon } from '@/components/lo-hang';
import { getDb } from '@/lib/db';
import { docCaiDat } from '@/lib/nghiep-vu';
import { ngayVao, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Món hàng' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await canDangNhap(), db = await getDb();
  const [p] = Number.isInteger(id) ? await db.q('select * from products where id=$1', [id]) : [];
  if (!p) notFound();
  if (p.kind !== 'hang') redirect(`/quan-ly/do-uong/${id}`);
  const chu = u.role === 'owner', [nhoms, cd] = await Promise.all([db.q(`select id, name from categories where kind='hang' order by sort, name`), docCaiDat(db)]);
  return <>
    <div className="hang" style={{ gap: 18 }}><Anh src={p.image_url} lon /><div><h1>{p.name}</h1><p className="phu">{p.unit}</p>{p.source_url && /^https:\/\//.test(p.source_url) && <a href={p.source_url} target="_blank" rel="noreferrer">Xem trang nguồn</a>}</div></div>
    <div className="hai"><div className="cot">{chu ? <section className="o"><FormHang p={p} nhoms={nhoms} /></section> : <section className="o"><div className="so">{tien(p.price)}</div><p>{p.description}</p></section>}{chu && <section className="o"><h2>Khuyến mãi</h2><OKhuyenMai id={id} gia={p.price} von={p.cost} dau={{ gia: p.sale_price, tu: ngayVao(p.sale_from), den: ngayVao(p.sale_to) }} key={`${p.sale_price}${p.sale_to}`} /></section>}</div>
      <div className="cot"><KhoMotMon db={db} p={p as any} chu={chu} bao={cd.baoHan} /></div></div></>;
}
