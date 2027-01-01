import Link from 'next/link';
import { traTienPhieuDoi } from '@/app/actions';
import { Form } from '@/components/form';
import { NutDoiTra } from '@/components/nut-doi-tra';
import { getDb } from '@/lib/db';
import { HOAN, luc, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Đổi trả' };
export default async function Page() {
  await canDangNhap();
  const ds = await (await getDb()).q(`select r.*, u.name nguoi, (select string_agg(x.qty || ' ' || i.name, ', ') from return_items x join order_items i on i.id=x.order_item_id where x.return_id=r.id) mon from returns r left join users u on u.id=r.user_id order by r.id desc limit 100`);
  return <><div className="hang giua"><h1>Đổi trả</h1><NutDoiTra chu="Nhận hàng trả" /></div>
    <div className="bang">{ds.length ? <table><thead><tr><th>Phiếu</th><th>Món trả</th><th>Lý do</th><th>Cách hoàn</th><th className="p">Số tiền</th></tr></thead><tbody>{ds.map((r) => <tr key={r.id}><th>Phiếu {r.id}<br /><span className="phu nho">{luc(r.created_at)}, {r.nguoi}</span></th><td>{r.mon}<br /><Link href={`/quan-ly/don-hang/${r.order_id}`}>Đơn {r.order_id}</Link></td><td>{r.reason}</td><td>{HOAN[r.method]}{r.used_order_id && <><br /><Link href={`/quan-ly/don-hang/${r.used_order_id}`}>Đơn {r.used_order_id}</Link></>}{r.method === 'doi_hang' && !r.used_order_id && <><br /><span className="nhan hong">Chưa lấy món khác</span><Form action={traTienPhieuDoi.bind(null, r.id, 'tien_mat')} nut="Trả tiền mặt thay" lop="nhe" /></>}</td><td className="p dam">{tien(r.refund)}</td></tr>)}</tbody></table> : <p className="trong">Chưa có lần đổi trả nào.</p>}</div></>;
}
