import { randomBytes, scrypt as _s, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(_s) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export async function bam(mk: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(mk, salt, 32)).toString('hex')}`;
}
export async function dung(mk: string, luu: string) {
  const [s, h] = luu.split(':');
  return timingSafeEqual(await scrypt(mk, Buffer.from(s, 'hex'), 32), Buffer.from(h, 'hex'));
}
