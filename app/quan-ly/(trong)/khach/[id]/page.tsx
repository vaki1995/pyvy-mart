import Link from 'next/link';
import { notFound } from 'next/navigation';
import { chinhDiem, xacNhanKhach, xoaMatKhauKhach } from '@/app/actions';
import { xoaThongTinKhach } from '@/app/quan-ly/xoa-khach';
import { Form } from '@/components/form';
import { FormKhach } from '@/components/form-khach';
import { getDb } from '@/lib/db';
import { docCaiDat, xepHang } from '@/lib/nghiep-vu';
import { DIEM, luc, so, tien, TT } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Hồ sơ khách' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await canDangNhap(), db = await getDb();
  const [k] = Number.isInteger(id) ? await db.q('select * from customers where id=$1', [id]) : [];
  if (!k) notFound();
  const [dons, diem, cd] = await Promise.all([db.q('select id, status, total, created_at from orders where customer_id=$1 order by id desc limit 20', [id]), db.q('select * from point_moves where customer_id=$1 order by id desc limit 30', [id]), docCaiDat(db)]);
  const h = xepHang(k.spent, cd.tichDiem.hang), sau = cd.tichDiem.hang.find((x) => x.tu > k.spent);
  return <><div><h1>{k.name}</h1><span className="phu">{[k.block && `${k.block}-${k.apartment}`, k.phone].filter(Boolean).join(', ')}</span></div>
    {!k.verified && <section className="o kem"><h2>Chưa xác nhận số điện thoại</h2><p>{k.password_hash ? 'Khách đã tự tạo tài khoản trên website.' : 'Khách đặt trên website, chưa tạo tài khoản.'} Gọi {k.phone} hoặc gặp khách để chắc đúng người. Xác nhận xong khách mới xem được lịch sử cũ và đổi điểm trên mạng.</p><Form action={xacNhanKhach.bind(null, id)} nut="Đúng số của khách" /></section>}
    <div className="luoi"><div className="o do" style={{ gap: 2 }}><span>Điểm đang có</span><span className="so">{so(k.points)}</span><span>Đổi được {tien(k.points * cd.tichDiem.giaTriDiem)}</span></div><div className="o kem" style={{ gap: 2 }}><span>Hạng</span><span className="so">{h.ten}</span><span>{sau ? `Mua thêm ${tien(sau.tu - k.spent)} để lên ${sau.ten}` : 'Hạng cao nhất'}</span></div><div className="o" style={{ gap: 2 }}><span className="phu">Đã mua</span><span className="so">{tien(k.spent)}</span></div></div>
    <div className="luoi"><section className="o"><h2>Thông tin</h2><FormKhach k={k} />{k.password_hash && <details><summary>Khách quên mật khẩu website</summary><Form action={xoaMatKhauKhach.bind(null, id)} nut="Xóa mật khẩu cũ" lop="vien"><p className="phu">Chỉ làm khi chắc đúng chủ số điện thoại. Khách sẽ tạo lại mật khẩu, rồi tiệm xác nhận lần nữa.</p></Form></details>}{u.role === 'owner' && <details><summary>Khách nhờ xóa thông tin</summary><Form action={xoaThongTinKhach.bind(null, id)} nut="Xóa thông tin khách" lop="vien"><p className="phu">Xóa tên, số điện thoại, căn hộ, điểm và mật khẩu, không lấy lại được. Đơn cũ chỉ còn món và số tiền.</p></Form></details>}</section>
      <section className="o"><h2>Lịch sử điểm</h2>{diem.length ? diem.map((d) => <div className="dong" key={d.id}><span><b>{DIEM[d.kind]}</b> {d.order_id && <Link href={`/quan-ly/don-hang/${d.order_id}`}>đơn {d.order_id}</Link>}<br /><span className="phu nho">{[luc(d.created_at), d.note].filter(Boolean).join(', ')}</span></span><span className="p"><b>{d.points > 0 ? '+' : ''}{d.points}</b><br /><span className="phu nho">còn {d.balance}</span></span></div>) : <p className="phu">Chưa có điểm.</p>}{u.role === 'owner' && <details><summary style={{ cursor: 'pointer' }}>Chỉnh điểm bằng tay</summary><Form action={chinhDiem.bind(null, id)} nut="Chỉnh điểm" lop="vien"><div className="doi"><label className="f">Cộng hoặc trừ<input name="points" placeholder="50 hoặc -50" required /></label><label className="f">Lý do<input name="note" required /></label></div></Form></details>}</section>
      <section className="o"><h2>Đơn gần đây</h2>{dons.length ? dons.map((o) => <div className="dong" key={o.id}><span><Link href={`/quan-ly/don-hang/${o.id}`}>Đơn {o.id}</Link><br /><span className="phu nho">{luc(o.created_at)}</span></span><span className="p"><b>{tien(o.total)}</b><br /><span className={`nhan ${TT[o.status].lop}`}>{TT[o.status].ten}</span></span></div>) : <p className="phu">Chưa có đơn.</p>}</section></div></>;
}
