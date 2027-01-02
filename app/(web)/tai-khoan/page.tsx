import Link from 'next/link';
import { dangKy, dangNhapKhach, dangXuatKhach } from '@/app/(web)/hanh-dong';
import { Form } from '@/components/form';
import { CaiApp } from '@/components/web/cai-app';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { khachWeb } from '@/lib/khach-phien';
import { docCaiDat, xepHang } from '@/lib/nghiep-vu';
import { luc, so, tien, TT } from '@/lib/nhan';
export const metadata = { title: 'Tài khoản', robots: { index: false } };
export default async function Page() {
  const k = await khachWeb(), db = await getDb(), [cd, tt] = await Promise.all([docCaiDat(db), docThongTin()]), d = cd.tichDiem;
  if (!k) return <main className="w-hop w-khu"><div><h1>Tài khoản</h1>{d.bat && <p>Mua {tien(d.dongMoiDiem)} được 1 điểm, 1 điểm đổi được {tien(d.giaTriDiem)}. Đăng nhập để xem điểm và mua lại đơn cũ.</p>}</div><div className="luoi"><section className="o"><h2>Đăng nhập</h2><Form action={dangNhapKhach} nut="Đăng nhập"><label className="f">Số điện thoại<input name="phone" type="tel" inputMode="tel" autoComplete="username" required /></label><label className="f">Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label></Form><p className="phu nho">Quên mật khẩu? Gọi <a href={`tel:${tt.sdt}`}>tiệm</a> để tạo lại.</p></section>
    <section className="o kem"><h2>Tạo tài khoản</h2><Form action={dangKy} nut="Tạo tài khoản" lop="den"><label className="f">Tên<input name="name" autoComplete="name" required /></label><label className="f">Số điện thoại<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></label><label className="f">Mật khẩu<input name="password" type="password" minLength={8} autoComplete="new-password" required /><small>Ít nhất 8 ký tự</small></label></Form></section></div></main>;
  const dons = k.verified ? await db.q('select id, token, status, total, created_at from orders where customer_id=$1 order by id desc limit 20', [k.id]) : [], h = xepHang(k.spent, d.hang), sau = d.hang.find((x) => x.tu > k.spent);
  return <main className="w-hop w-khu"><div className="hang giua"><h1>{k.verified ? `Chào ${k.name}` : 'Tài khoản của bạn'}</h1><form action={dangXuatKhach}><button className="nut nhe">Đăng xuất</button></form></div>
    {!k.verified ? <section className="o kem"><h2>Chờ tiệm xác nhận số {k.phone}</h2><p>Tiệm sẽ gọi hoặc hỏi bạn khi giao đơn đầu tiên. Xong bước này bạn xem được điểm và đơn cũ. Trong lúc chờ, bạn vẫn đặt hàng và tích điểm bình thường.</p><div className="hang"><Link className="nut" href="/">Mua hàng</Link><a className="nut vien" href={`tel:${tt.sdt}`}>Gọi tiệm</a></div></section>
      : <><div className="luoi"><section className="o do"><span>Điểm của bạn</span><div className="so">{so(k.points)}</div><span>{k.points >= d.doiToiThieu ? `Giảm được ${tien(k.points * d.giaTriDiem)} khi đặt hàng` : `Từ ${d.doiToiThieu} điểm là đổi được`}</span></section><section className="o"><span className="phu">Hạng</span><div className="so">{h.ten}</div>{sau && <span>Mua thêm {tien(sau.tu - k.spent)} để lên {sau.ten}</span>}</section></div>
        <section className="o" id="don"><h2>Đơn gần đây</h2>{dons.map((o) => <div className="dong" key={o.id}><span>{o.token ? <Link href={`/don/${o.token}`}>Đơn {o.id}</Link> : <b>Đơn {o.id}, mua tại tiệm</b>}<br /><span className="phu nho">{luc(o.created_at)}</span></span><span className="p"><b>{tien(o.total)}</b><br /><span className={`nhan ${TT[o.status].lop}`}>{TT[o.status].ten}</span></span></div>)}{!dons.length && <p className="phu">Chưa có đơn nào.</p>}</section></>}<p className="phu"><Link href="/quyen-rieng-tu">Quyền riêng tư</Link>, <Link href="/tai-khoan/xoa">xóa tài khoản</Link></p><CaiApp /></main>;
}
