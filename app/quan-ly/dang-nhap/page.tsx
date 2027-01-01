/* eslint-disable @next/next/no-img-element */
import { redirect } from 'next/navigation';
import { dangNhap } from '@/app/actions';
import { Form } from '@/components/form';
import { nguoiDung } from '@/lib/phien';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Đăng nhập' };
export default async function Page() {
  if (await nguoiDung()) redirect('/quan-ly');
  return <div className="cua"><div className="o"><img src="/brand/logo4.svg" alt="PyVy's Mart" style={{ width: 210 }} /><h1>Mở tiệm thôi</h1>
    <Form action={dangNhap} nut="Đăng nhập"><label className="f">Tên đăng nhập<input name="username" autoComplete="username" required /></label><label className="f">Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label></Form></div></div>;
}
