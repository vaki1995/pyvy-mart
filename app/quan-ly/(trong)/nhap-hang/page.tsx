import Link from 'next/link';
import { getDb } from '@/lib/db';
import { luc, PN, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Nhập hàng' };
export default async function Page() {
  await trangChuTiem();
  const db = await getDb();
  const [ds, no] = await Promise.all([db.q(`select p.*, s.name ncc, (select count(*)::int from purchase_items i where i.purchase_id=p.id) mon from purchases p join suppliers s on s.id=p.supplier_id order by p.id desc limit 100`), db.q(`select s.name, sum(p.total - p.paid)::bigint no from purchases p join suppliers s on s.id=p.supplier_id where p.status='da_nhan' group by s.id having sum(p.total-p.paid) > 0 order by 2 desc`)]);
  return <><div className="hang giua"><h1>Nhập hàng</h1><Link className="nut" href="/quan-ly/nhap-hang/moi">Tạo phiếu nhập</Link></div>
    <div className="hai"><div className="bang">{ds.length ? <table><thead><tr><th>Phiếu</th><th>Nhà cung cấp</th><th>Trạng thái</th><th className="p">Tổng tiền</th><th className="p">Còn nợ</th></tr></thead><tbody>{ds.map((p) => <tr key={p.id}><th><Link href={`/quan-ly/nhap-hang/${p.id}`}>Phiếu {p.id}</Link><br /><span className="phu nho">{luc(p.created_at)}, {p.mon} món</span></th><td>{p.ncc}</td><td><span className={`nhan ${PN[p.status].lop}`}>{PN[p.status].ten}</span></td><td className="p dam">{tien(p.total)}</td><td className="p">{p.status === 'da_nhan' && p.total > p.paid ? tien(p.total - p.paid) : ''}</td></tr>)}</tbody></table> : <p className="trong">Chưa có phiếu nhập nào.</p>}</div>
      <section className="o"><h2>Tiệm đang nợ</h2>{no.length ? no.map((n) => <div className="dong" key={n.name}><span>{n.name}</span><b>{tien(n.no)}</b></div>) : <p className="phu">Không nợ nhà cung cấp nào.</p>}</section></div></>;
}
