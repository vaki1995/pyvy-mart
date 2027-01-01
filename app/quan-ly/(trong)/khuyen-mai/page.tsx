import Link from 'next/link';
import { boKhuyenMai } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { ThemKhuyenMai } from '@/components/khuyen-mai';
import { getDb } from '@/lib/db';
import { ngay, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Khuyến mãi' };
export default async function Page({ searchParams }: { searchParams: Promise<{ mon?: string }> }) {
  await trangChuTiem();
  const db = await getDb(), id = Number((await searchParams).mon) || 0;
  const [ds, [m]] = await Promise.all([db.q(`select p.id, p.name, p.image_url, p.price, p.cost, p.sale_price, p.sale_from, p.sale_to, p.online, p.stock, p.kind, case when p.sale_to <= now() then 'xong' when p.sale_from > now() then 'cho' else 'chay' end tt from products p where p.sale_price is not null and p.active order by (p.sale_to is not null and p.sale_to <= now()), p.sale_to nulls last, p.name limit 300`), db.q(`select id, name, image_url, price, cost from products where id=$1 and active and kind<>'nguyen_lieu'`, [id])]);
  const TT: Record<string, [string, string]> = { chay: ['Đang chạy', 'xanh'], cho: ['Chưa tới ngày', 'kem'], xong: ['Đã hết', 'xam'] };
  return <><div><h1>Khuyến mãi</h1><p className="phu">Giá khuyến mãi áp dụng cho cả quầy, website và app. Hết ngày, giá tự về như cũ.</p></div>
    <div className="hai"><div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th className="p">Giá thường</th><th className="p">Khuyến mãi</th><th>Thời gian</th><th></th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}><th><span className="mon"><Anh src={p.image_url} /><span><Link href={`/quan-ly/${p.kind === 'nuoc' ? 'do-uong' : 'hang-hoa'}/${p.id}`}>{p.name}</Link>{(!p.online || (p.kind === 'hang' && p.stock <= 0)) && <><br /><span className="phu nho">{p.online ? 'Hết hàng, web chưa hiện' : 'Chưa bật trên web'}</span></>}</span></span></th><td className="p">{tien(p.price)}</td><td className="p"><b>{tien(p.sale_price)}</b><br /><span className={p.sale_price < p.cost ? 'nhan do' : 'phu nho'}>{p.sale_price < p.cost ? 'Dưới giá vốn' : `giảm ${Math.round((1 - p.sale_price / p.price) * 100)}%`}</span></td><td><span className={`nhan ${TT[p.tt][1]}`}>{TT[p.tt][0]}</span><br /><span className="phu nho">{[p.sale_from && `từ ${ngay(p.sale_from)}`, p.sale_to ? `đến ${ngay(p.sale_to)}` : 'không hạn'].filter(Boolean).join(' ')}</span></td><td><Form action={boKhuyenMai.bind(null, p.id)} nut="Bỏ" lop="nhe" /></td></tr>)}</tbody></table> : <p className="trong">Chưa có món nào khuyến mãi. Tìm món ở bên cạnh để đặt giá.</p>}</div><ThemKhuyenMai dau={(m as any) ?? null} key={m?.id} /></div></>;
}
