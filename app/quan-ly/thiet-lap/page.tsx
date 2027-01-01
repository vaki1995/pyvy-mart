/* eslint-disable @next/next/no-img-element */
import { redirect } from 'next/navigation';
import { thietLap } from '@/app/actions';
import { Form } from '@/components/form';
import { getDb } from '@/lib/db';
import { coMayChu } from '@/lib/moi-truong';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tạo tài khoản chủ tiệm' };
export default async function Page() {
  if ((await (await getDb()).q('select 1 from users limit 1')).length) redirect('/quan-ly/dang-nhap');
  return <div className="cua"><div className="o"><img src="/brand/logo4.svg" alt="PyVy's Mart" style={{ width: 210 }} /><h1>Tạo tài khoản chủ tiệm</h1>
    <Form action={thietLap} nut="Tạo và vào tiệm"><label className="f">Tên của bạn<input name="name" required /></label><label className="f">Tên đăng nhập<input name="username" autoComplete="username" required /></label><label className="f">Mật khẩu<input name="password" type="password" minLength={8} autoComplete="new-password" required /><small>Ít nhất 8 ký tự</small></label>
      {coMayChu() && <label className="f">Mã thiết lập<input name="key" type="password" required /></label>}</Form></div></div>;
}
