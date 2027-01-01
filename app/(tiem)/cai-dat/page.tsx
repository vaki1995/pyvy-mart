import { batTatNhanVien, themNhanVien } from '@/app/actions';
import { Form } from '@/components/form';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Nhân viên' };
export default async function Page() {
  await trangChuTiem();
  const ds = await (await getDb()).q('select id, name, username, role, active from users order by id');
  return <><h1>Nhân viên</h1><div className="hai"><div className="bang"><table><thead><tr><th>Tên</th><th>Quyền</th><th>Trạng thái</th><th></th></tr></thead><tbody>{ds.map((u) => <tr key={u.id}><th>{u.name}<br /><span className="phu nho">{u.username}</span></th><td>{u.role === 'owner' ? 'Chủ tiệm' : 'Bán hàng, đơn hàng, kiểm kho, khách'}</td><td><span className={`nhan ${u.active ? 'xanh' : 'xam'}`}>{u.active ? 'Đang dùng' : 'Đã khóa'}</span></td><td>{u.role === 'staff' && <form action={batTatNhanVien}><input type="hidden" name="id" value={u.id} /><button className="nut nhe">{u.active ? 'Khóa' : 'Mở lại'}</button></form>}</td></tr>)}</tbody></table></div>
    <section className="o"><h2>Thêm nhân viên</h2><p className="phu">Nhân viên không thấy giá vốn, lãi, nhập hàng, voucher và cách tính điểm.</p><Form action={themNhanVien} nut="Thêm nhân viên" key={ds.length}><label className="f">Tên<input name="name" required /></label><label className="f">Tên đăng nhập<input name="username" autoComplete="off" required /></label><label className="f">Mật khẩu<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label></Form></section></div></>;
}
