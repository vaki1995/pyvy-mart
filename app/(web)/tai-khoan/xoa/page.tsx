import Link from 'next/link';
import { xoaTaiKhoan } from '@/app/(web)/xoa-tai-khoan';
import { Form } from '@/components/form';
import { docThongTin } from '@/lib/don-in';
import { khachWeb } from '@/lib/khach-phien';
import { so } from '@/lib/nhan';
export const metadata = { title: 'Xóa tài khoản' };
export default async function Page({ searchParams }: { searchParams: Promise<{ xong?: string }> }) {
  const [k, tt, { xong }] = await Promise.all([khachWeb(), docThongTin(), searchParams]);
  if (xong && !k) return <main className="w-hop w-khu"><section className="o"><h1>Đã xóa tài khoản</h1><p>Tên, số điện thoại, căn hộ và điểm của bạn không còn trong sổ của tiệm. Bạn vẫn đặt hàng được mà không cần tài khoản.</p><div><Link className="nut" href="/">Về trang chủ</Link></div></section></main>;
  return <main className="w-hop w-khu"><h1>Xóa tài khoản</h1><section className="o"><p>Xóa rồi thì không lấy lại được:</p><ul><li>Tên, số điện thoại, căn hộ và mật khẩu bị xóa khỏi sổ của tiệm.</li><li>{k && k.points > 0 ? `${so(k.points)} điểm của bạn mất hết.` : 'Điểm tích lũy mất hết.'}</li><li>Đơn cũ chỉ còn món và số tiền để tiệm làm sổ sách, không còn tên, số điện thoại và địa chỉ của bạn.</li></ul>
    {k ? <Form action={xoaTaiKhoan} nut="Xóa tài khoản của tôi"><label className="f">Nhập mật khẩu để xác nhận<input name="password" type="password" autoComplete="current-password" required /></label></Form>
      : <><p>Bạn cần <Link href="/tai-khoan">đăng nhập</Link> trước. Nếu quên mật khẩu, gọi <a href={`tel:${tt.sdt}`}>{tt.sdt}</a> từ số điện thoại đã đăng ký để tiệm xóa giúp.</p></>}<p><Link href="/tai-khoan">Giữ tài khoản, quay lại</Link></p></section></main>;
}
