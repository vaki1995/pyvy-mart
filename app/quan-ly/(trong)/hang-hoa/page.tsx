import Link from 'next/link';
import { hienTheoNhom } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { HienNhieu } from '@/components/hien-nhieu';
import { PhanTrang } from '@/components/phan-trang';
import { cumTu, tuKhoa, xepTim, xepViTri } from '@/lib/doc-bang';
import { getDb } from '@/lib/db';
import { so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Hàng hóa' };
const MOI = 40, LOAI: Record<string, string> = { hang: 'Tạp hóa', nuoc: 'Nước, cà phê', nguyen_lieu: 'Nguyên liệu' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; nhom?: string; trang?: string; loai?: string; web?: string }> }) {
  const sp = await searchParams, u = await canDangNhap(), db = await getDb();
  const q = (sp.q ?? '').trim(), nhom = Number(sp.nhom) || null, loai = Object.hasOwn(LOAI, sp.loai ?? '') ? sp.loai! : '', web = sp.web === '1' || sp.web === '0' ? sp.web : '', trang = Math.max(1, Number(sp.trang) || 1);
  const dk = `where ($1 = '' or p.name_search like all ($3::text[]) or p.barcode = $1) and ($2::int is null or p.category_id = $2)${loai ? ` and p.kind='${loai}'` : ''}${web ? ` and p.online is ${web === '1'}` : ''}`, chu = u.role === 'owner';
  const [ds, [{ n }], nhoms] = await Promise.all([
    db.q(`select p.*, c.name nhom from products p left join categories c on c.id=p.category_id ${dk} order by p.active desc, ${q ? `${xepTim(5, 'p.name_search')}, ${xepViTri(5, 'p.name_search')}, ` : ''}p.name limit ${MOI} offset $4`, [q, nhom, tuKhoa(q), (trang - 1) * MOI, ...(q ? [cumTu(q)] : [])]),
    db.q<{ n: number }>(`select count(*)::int n from products p ${dk}`, [q, nhom, tuKhoa(q)]),
    db.q(`select c.id, c.name, c.kind, count(p.id)::int n from categories c join products p on p.category_id=c.id group by c.id order by c.sort, c.name`),
  ]);
  const link = (o: Record<string, string | number | null>) => '/quan-ly/hang-hoa?' + new URLSearchParams(Object.entries({ q, nhom, loai, web, ...o }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  return <>
    <div className="hang giua"><div><h1>Hàng hóa</h1><span className="phu">{so(n)} món</span></div>{u.role === 'owner' && <div className="hang"><Link className="nut vien" href="/quan-ly/nhap-file">Nhập từ file</Link><Link className="nut" href="/quan-ly/hang-hoa/them">Thêm món</Link></div>}</div>
    <form className="hang"><input name="q" defaultValue={q} placeholder="Tên hàng hoặc mã vạch" aria-label="Tìm hàng" style={{ width: 300 }} /><select name="nhom" defaultValue={nhom ?? ''} aria-label="Nhóm hàng" style={{ width: 240 }}><option value="">Tất cả nhóm</option>{nhoms.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.n})</option>)}</select><select name="web" defaultValue={web} aria-label="Hiện trên web" style={{ width: 190 }}><option value="">Web và quầy</option><option value="1">Đang hiện trên web</option><option value="0">Chưa hiện trên web</option></select>{loai && <input type="hidden" name="loai" value={loai} />}<button className="nut den">Tìm</button></form>
    <div className="hang"><Link className="chip" href={link({ loai: null, trang: null })} aria-current={!loai ? 'page' : undefined}>Tất cả</Link>{Object.entries(LOAI).map(([k, t]) => <Link key={k} className="chip" href={link({ loai: k, trang: null })} aria-current={loai === k ? 'page' : undefined}>{t}</Link>)}</div>
    {chu && <details className="o"><summary>Đưa nhiều món lên website và app</summary><div className="hai" style={{ paddingTop: 12 }}><p>Website chỉ hiện món đã bật và còn hàng trong kho. Tick từng món trong bảng rồi bấm Hiện, hoặc bật cả nhóm hàng ở đây. Bật cả nhóm chỉ áp dụng cho món đang còn hàng. “Tất cả” không gồm rượu bia và thuốc lá, vì bán trên mạng có quy định riêng.</p><Form action={hienTheoNhom} nut="Áp dụng" lop="den"><div className="doi"><label className="f">Nhóm<select name="nhom" defaultValue={nhom ?? ''}><option value="">Tất cả hàng tạp hóa</option>{nhoms.filter((c) => c.kind === 'hang').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="f">Việc<select name="viec"><option value="hien">Hiện trên web</option><option value="an">Ẩn khỏi web</option></select></label></div></Form></div></details>}
    {chu && <HienNhieu />}
    <div className="bang">{ds.length ? <table><thead><tr>{chu && <th><span className="an">Chọn</span></th>}<th>Món</th><th>Nhóm</th><th className="p">Giá bán</th>{u.role === 'owner' && <th className="p">Giá vốn</th>}<th className="p">Còn</th><th>Bán ở đâu</th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}>{chu && <td>{p.kind !== 'nguyen_lieu' && <input type="checkbox" name="chon" value={p.id} aria-label={`Chọn ${p.name}`} />}</td>}<th><span className="mon"><Anh src={p.image_url} /><span><Link href={`/quan-ly/hang-hoa/${p.id}`}>{p.name}</Link><br /><span className="phu nho">{[p.unit, p.barcode].filter(Boolean).join(', ')}</span></span></span></th><td>{p.nhom}</td><td className="p dam">{tien(p.price)}</td>{u.role === 'owner' && <td className="p">{p.cost ? tien(p.cost) : 'Chưa có'}</td>}<td className="p">{p.kind === 'nuoc' ? <span className="phu">Pha tại chỗ</span> : <span className={p.stock <= p.min_stock ? 'nhan hong' : ''}>{so(p.stock)}</span>}</td><td>{!p.active ? <span className="nhan xam">Ngừng bán</span> : p.online ? 'App, website, quầy' : 'Tại quầy'}</td></tr>)}</tbody></table> : <p className="trong">Không có món nào khớp.</p>}</div>
    <PhanTrang trang={trang} tong={n} moi={MOI} link={(t) => link({ trang: t })} /></>;
}
