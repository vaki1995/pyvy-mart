import Link from 'next/link';
import { getDb } from '@/lib/db';
import { docCaiDat, xepHang } from '@/lib/nghiep-vu';
import { so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Khách' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await canDangNhap();
  const q = ((await searchParams).q ?? '').trim(), db = await getDb(), cd = await docCaiDat(db);
  const ds = await db.q(`select k.*, (select count(*)::int from orders o where o.customer_id=k.id and o.status<>'huy') don from customers k where $1='' or strpos(phone,$1)>0 or strpos(lower(name),lower($1))>0 or strpos(lower(block||'-'||apartment),lower($1))>0 order by spent desc, id desc limit 100`, [q]);
  return <><div className="hang giua"><h1>Khách</h1><Link className="nut" href="/khach/them">Thêm khách</Link></div><form className="hang"><input name="q" defaultValue={q} placeholder="Tên, số điện thoại hoặc căn hộ" aria-label="Tìm khách" style={{ width: 320 }} /><button className="nut den">Tìm</button></form>
    <div className="bang">{ds.length ? <table><thead><tr><th>Khách</th><th>Căn hộ</th><th>Hạng</th><th className="p">Điểm</th><th className="p">Đơn</th><th className="p">Đã mua</th><th>Cần nhớ</th></tr></thead><tbody>{ds.map((k) => <tr key={k.id}><th><Link href={`/khach/${k.id}`}>{k.name}</Link><br /><span className="phu nho">{k.phone}</span></th><td>{k.block && `${k.block}-${k.apartment}`}</td><td>{xepHang(k.spent, cd.tichDiem.hang).ten}</td><td className="p dam">{so(k.points)}</td><td className="p">{k.don}</td><td className="p">{tien(k.spent)}</td><td>{k.note}</td></tr>)}</tbody></table> : <p className="trong">{q ? 'Không có khách nào khớp.' : 'Chưa có khách nào.'}</p>}</div></>;
}
