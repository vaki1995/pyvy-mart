'use server';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { chay, moi, type KQ } from '@/lib/hanh-dong';
import { dongPhienKhach, khachWeb } from '@/lib/khach-phien';
import { dung } from '@/lib/mat-khau';
import { LoiNghiepVu } from '@/lib/nghiep-vu';
import { xoaKhach } from '@/lib/xoa-khach';

export async function xoaTaiKhoan(_: KQ, f: FormData): Promise<KQ> {
  const r = await chay(async () => {
    const k = await khachWeb(), db = await getDb();
    if (!k) throw new LoiNghiepVu('Bạn cần đăng nhập trước.');
    const khoa = `xoa:${k.id}`;
    if ((await db.q('select 1 from login_attempts where username=$1 and locked_until > now()', [khoa])).length) throw new LoiNghiepVu('Sai quá nhiều lần. Thử lại sau 10 phút.');
    const [m] = await db.q<{ password_hash: string | null }>('select password_hash from customers where id=$1', [k.id]);
    if (!m?.password_hash || !(await dung(String(f.get('password') ?? '').slice(0, 200), m.password_hash))) {
      await db.q(`insert into login_attempts (username, failed) values ($1, 1) on conflict (username) do update set failed = case when login_attempts.failed >= 5 then 1 else login_attempts.failed + 1 end, locked_until = case when login_attempts.failed + 1 = 5 then now() + interval '10 minutes' else null end`, [khoa]);
      throw new LoiNghiepVu('Mật khẩu chưa đúng.');
    }
    await xoaKhach(db, k.id);
    await db.q('delete from login_attempts where username=$1', [khoa]);
    await dongPhienKhach();
    moi();
  });
  if (r.loi) return r;
  redirect('/tai-khoan/xoa?xong=1');
}
