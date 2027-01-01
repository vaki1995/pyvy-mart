import Link from 'next/link';
import { Anh } from '@/components/anh';
import { PhanTrang } from '@/components/phan-trang';
import { cumTu, tuKhoa, xepTim, xepViTri } from '@/lib/doc-bang';
import { getDb } from '@/lib/db';
import { so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Hàng hóa' };
const MOI = 40;
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; nhom?: string; trang?: string }> }) {
  const sp = await searchParams, u = await canDangNhap(), db = await getDb();
  const q = (sp.q ?? '').trim(), nhom = Number(sp.nhom) || null, trang = Math.max(1, Number(sp.trang) || 1);
  const dk = `where ($1 = '' or p.name_search like all ($3::text[]) or p.barcode = $1) and ($2::int is null or p.category_id = $2)`;
  const [ds, [{ n }], nhoms] = await Promise.all([
    db.q(`select p.*, c.name nhom from products p left join categories c on c.id=p.category_id ${dk} order by p.active desc, ${q ? `${xepTim(5, 'p.name_search')}, ${xepViTri(5, 'p.name_search')}, ` : ''}p.name limit ${MOI} offset $4`, [q, nhom, tuKhoa(q), (trang - 1) * MOI, ...(q ? [cumTu(q)] : [])]),
    db.q<{ n: number }>(`select count(*)::int n from products p ${dk}`, [q, nhom, tuKhoa(q)]),
    db.q(`select c.id, c.name, count(p.id)::int n from categories c join products p on p.category_id=c.id group by c.id order by c.sort, c.name`),
  ]);
  const link = (o: Record<string, string | number | null>) => '/hang-hoa?' + new URLSearchParams(Object.entries({ q, nhom, ...o }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  return <>
    <div className="hang giua"><div><h1>Hàng hóa</h1><span className="phu">{so(n)} món</span></div>{u.role === 'owner' && <div className="hang"><Link className="nut vien" href="/nhap-file">Nhập từ file</Link><Link className="nut" href="/hang-hoa/them">Thêm món</Link></div>}</div>
    <form className="hang"><input name="q" defaultValue={q} placeholder="Tên hàng hoặc mã vạch" aria-label="Tìm hàng" style={{ width: 300 }} /><select name="nhom" defaultValue={nhom ?? ''} aria-label="Nhóm hàng" style={{ width: 240 }}><option value="">Tất cả nhóm</option>{nhoms.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.n})</option>)}</select><button className="nut den">Tìm</button></form>
    <div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th>Nhóm</th><th className="p">Giá bán</th>{u.role === 'owner' && <th className="p">Giá vốn</th>}<th className="p">Còn</th><th>Bán ở đâu</th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}><th><span className="mon"><Anh src={p.image_url} /><span><Link href={`/hang-hoa/${p.id}`}>{p.name}</Link><br /><span className="phu nho">{[p.unit, p.barcode].filter(Boolean).join(', ')}</span></span></span></th><td>{p.nhom}</td><td className="p dam">{tien(p.price)}</td>{u.role === 'owner' && <td className="p">{p.cost ? tien(p.cost) : 'Chưa có'}</td>}<td className="p"><span className={p.stock <= p.min_stock ? 'nhan hong' : ''}>{so(p.stock)}</span></td><td>{!p.active ? <span className="nhan xam">Ngừng bán</span> : p.online ? 'App, website, quầy' : 'Tại quầy'}</td></tr>)}</tbody></table> : <p className="trong">Không có món nào khớp.</p>}</div>
    <PhanTrang trang={trang} tong={n} moi={MOI} link={(t) => link({ trang: t })} /></>;
}
