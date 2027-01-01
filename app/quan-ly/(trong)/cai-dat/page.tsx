import { batTatNhanVien, luuCachBan, luuTaiKhoan, themNhanVien } from '@/app/actions';
import { Form } from '@/components/form';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { docCaiDat, docTaiKhoan } from '@/lib/nghiep-vu';
import { so } from '@/lib/nhan';
import { NGAN_HANG } from '@/lib/vietqr';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Cài đặt' };
export default async function Page() {
  await trangChuTiem();
  const db = await getDb(), [tk, c, tt] = await Promise.all([docTaiKhoan(db), docCaiDat(db), docThongTin()]);
  const ds = await db.q('select id, name, username, role, active from users order by id');
  return <><h1>Cài đặt</h1>
    <section className="o" style={{ maxWidth: 820 }}><h2>Tiệm và cách bán</h2><Form action={luuCachBan} nut="Lưu cài đặt">
      <div className="doi"><label className="f">Tên tiệm<input name="ten" defaultValue={tt.ten} required /></label><label className="f">Địa chỉ<input name="diaChi" defaultValue={tt.diaChi} /></label><label className="f">Số điện thoại tiệm<input name="sdt" inputMode="tel" defaultValue={tt.sdt} required /></label><label className="f">Số gọi đặt nước<input name="sdtNuoc" inputMode="tel" defaultValue={tt.sdtNuoc} /></label>
        <label className="f">Phí giao trong khu<input name="phiGiao" inputMode="numeric" defaultValue={so(c.phiGiao)} /></label><label className="f">Miễn phí giao cho đơn từ<input name="mienPhiTu" inputMode="numeric" defaultValue={so(c.mienPhiTu)} /><small>Nhập 0 nếu luôn tính phí giao</small></label>
        <label className="f">Giờ mở cửa tiệm<span className="hang" style={{ flexWrap: 'nowrap' }}><input type="time" name="moTiem" defaultValue={c.gioTiem[0]} required /><input type="time" name="dongTiem" aria-label="Giờ đóng cửa tiệm" defaultValue={c.gioTiem[1]} required /></span></label><label className="f">Giờ bán nước<span className="hang" style={{ flexWrap: 'nowrap' }}><input type="time" name="moNuoc" defaultValue={c.gioNuoc[0]} required /><input type="time" name="dongNuoc" aria-label="Giờ nghỉ bán nước" defaultValue={c.gioNuoc[1]} required /></span></label></div>
      <label className="tick"><input type="checkbox" name="nhanDonWeb" defaultChecked={c.nhanDonWeb} />Nhận đơn từ website và app</label><label className="tick"><input type="checkbox" name="banAm" defaultChecked={c.banAm} />Quầy vẫn bán được khi máy báo hết hàng</label><label className="tick"><input type="checkbox" name="nvGiamGia" defaultChecked={c.nvGiamGia} />Nhân viên được sửa giá và chiết khấu</label></Form></section>
    <h2>Nhân viên</h2><div className="hai"><div className="bang"><table><thead><tr><th>Tên</th><th>Quyền</th><th>Trạng thái</th><th></th></tr></thead><tbody>{ds.map((u) => <tr key={u.id}><th>{u.name}<br /><span className="phu nho">{u.username}</span></th><td>{u.role === 'owner' ? 'Chủ tiệm' : 'Bán hàng, đơn hàng, kiểm kho, khách'}</td><td><span className={`nhan ${u.active ? 'xanh' : 'xam'}`}>{u.active ? 'Đang dùng' : 'Đã khóa'}</span></td><td>{u.role === 'staff' && <form action={batTatNhanVien}><input type="hidden" name="id" value={u.id} /><button className="nut nhe">{u.active ? 'Khóa' : 'Mở lại'}</button></form>}</td></tr>)}</tbody></table></div>
    <section className="o"><h2>Thêm nhân viên</h2><p className="phu">Nhân viên không thấy giá vốn, lãi, nhập hàng, voucher và cách tính điểm.</p><Form action={themNhanVien} nut="Thêm nhân viên" key={ds.length}><label className="f">Tên<input name="name" required /></label><label className="f">Tên đăng nhập<input name="username" autoComplete="off" required /></label><label className="f">Mật khẩu<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label></Form></section></div>
    <section className="o" style={{ maxWidth: 560 }}><h2>Tài khoản nhận chuyển khoản</h2><p className="phu">Dùng để tạo mã VietQR đúng số tiền của từng đơn. Kiểm tra kỹ số tài khoản, rồi chuyển thử một khoản nhỏ.</p><Form action={luuTaiKhoan} nut="Lưu tài khoản"><label className="f">Ngân hàng<select name="bin" defaultValue={tk?.bin ?? ''} required><option value="">Chọn ngân hàng</option>{NGAN_HANG.map(([b, t]) => <option key={b} value={b}>{t}</option>)}</select></label><label className="f">Số tài khoản<input name="so" defaultValue={tk?.so} autoComplete="off" required /></label><label className="f">Tên chủ tài khoản<input name="ten" defaultValue={tk?.ten} autoComplete="off" required /></label></Form></section></>;
}
