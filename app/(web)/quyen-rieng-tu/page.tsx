import Link from 'next/link';
import { docThongTin } from '@/lib/don-in';
export const metadata = { title: 'Quyền riêng tư' };
export default async function Page() {
  const tt = await docThongTin();
  return <main className="w-hop w-khu"><h1>Quyền riêng tư</h1><section className="o"><p>Trang này nói về website và app của {tt.ten}, {tt.diaChi}.</p>
    <h2>Tiệm lưu gì</h2><ul><li>Khi bạn đặt hàng: tên, số điện thoại, block, căn hộ, lời nhắn và các món đã mua.</li><li>Khi bạn tạo tài khoản: tên, số điện thoại, mật khẩu đã mã hóa một chiều, điểm và các đơn đã mua.</li><li>Trên máy của bạn: giỏ hàng, nơi nhận hàng và phiên đăng nhập.</li></ul>
    <h2>Dùng để làm gì</h2><p>Soạn và giao đơn, gọi lại khi cần, tính điểm, và làm sổ sách của tiệm. Tiệm không bán thông tin này, không dùng cho quảng cáo, và app không theo dõi bạn ở nơi khác.</p>
    <h2>Ai xem được</h2><p>Chủ tiệm và nhân viên của tiệm. Dữ liệu được đặt trên máy của tiệm hoặc trên dịch vụ máy chủ mà tiệm thuê để chạy website. Khi bạn chuyển khoản, ngân hàng của bạn xử lý khoản tiền đó, tiệm không thấy số thẻ hay mật khẩu ngân hàng.</p>
    <h2>Giữ bao lâu và cách xóa</h2><p>Tiệm giữ thông tin tới khi bạn yêu cầu xóa. Có tài khoản thì bạn tự xóa ở trang <Link href="/tai-khoan/xoa">Xóa tài khoản</Link>. Nếu không có tài khoản, gọi <a href={`tel:${tt.sdt}`}>{tt.sdt}</a> để tiệm xóa. Đơn đã bán chỉ còn món và số tiền để làm sổ sách.</p>
    <h2>Liên hệ</h2><p><a href={`tel:${tt.sdt}`}>{tt.sdt}</a>, {tt.diaChi}</p></section></main>;
}
