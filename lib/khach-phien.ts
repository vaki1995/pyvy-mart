import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getDb } from './db';
import { coMayChu } from './moi-truong';

const COOKIE = 'pyvy_khach', NGAY = 180, hash = (t: string) => createHash('sha256').update(t).digest('hex');
export type KhachWeb = { id: number; name: string; phone: string; block: string; apartment: string; points: number; spent: number; verified: boolean };
export async function moPhienKhach(id: number) {
  const t = randomBytes(32).toString('base64url'), db = await getDb();
  await db.q('delete from customer_sessions where expires_at < now()');
  await db.q('insert into customer_sessions (token_hash, customer_id, expires_at) values ($1,$2, now() + make_interval(days => $3))', [hash(t), id, NGAY]);
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'lax', secure: coMayChu(), path: '/', maxAge: NGAY * 86400 });
}
export async function dongPhienKhach() {
  const c = await cookies(), t = c.get(COOKIE)?.value;
  if (t) await (await getDb()).q('delete from customer_sessions where token_hash=$1', [hash(t)]);
  c.delete(COOKIE);
}
/** Tài khoản chưa xác nhận chỉ biết số điện thoại của chính nó: không lộ tên, căn hộ hay điểm đã có trong sổ của tiệm. */
export const khachWeb = cache(async (): Promise<KhachWeb | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [k] = await (await getDb()).q<KhachWeb>('select k.id, k.name, k.phone, k.block, k.apartment, k.points, k.spent, k.verified from customer_sessions s join customers k on k.id=s.customer_id where s.token_hash=$1 and s.expires_at > now()', [hash(t)]);
  return !k ? null : k.verified ? k : { ...k, name: '', block: '', apartment: '', points: 0, spent: 0 };
});
