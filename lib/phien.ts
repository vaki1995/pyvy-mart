import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getDb } from './db';
import { coMayChu } from './moi-truong';
import { LoiNghiepVu } from './nghiep-vu';

const COOKIE = 'pyvy_phien', NGAY = 30;
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
export type NguoiDung = { id: number; name: string; username: string; role: 'owner' | 'staff' };

export async function moPhien(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const db = await getDb();
  await db.q('delete from sessions where expires_at < now()');
  await db.q(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [hash(token), userId, NGAY]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: coMayChu(), path: '/', maxAge: NGAY * 86400 });
}
export async function dongPhien() {
  const c = await cookies(), t = c.get(COOKIE)?.value;
  if (t) await (await getDb()).q('delete from sessions where token_hash=$1', [hash(t)]);
  c.delete(COOKIE);
}
export const nguoiDung = cache(async (): Promise<NguoiDung | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const r = await (await getDb()).q<NguoiDung>('select u.id, u.name, u.username, u.role from sessions s join users u on u.id = s.user_id where s.token_hash=$1 and s.expires_at > now() and u.active', [hash(t)]);
  return r[0] ?? null;
});
export async function canDangNhap(): Promise<NguoiDung> {
  const u = await nguoiDung();
  if (u) return u;
  const [{ n }] = await (await getDb()).q<{ n: number }>('select count(*)::int n from users');
  redirect(n ? '/quan-ly/dang-nhap' : '/quan-ly/thiet-lap');
}
export async function canChuTiem() {
  const u = await canDangNhap();
  if (u.role !== 'owner') throw new LoiNghiepVu('Việc này cần tài khoản chủ tiệm.');
  return u;
}
/** Dùng cho trang: nhân viên mở trang của chủ tiệm thì quay về trang đầu. */
export async function trangChuTiem() {
  const u = await canDangNhap();
  if (u.role !== 'owner') redirect('/quan-ly');
  return u;
}
