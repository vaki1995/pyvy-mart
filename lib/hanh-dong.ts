import { revalidatePath } from 'next/cache';
import { LoiNghiepVu } from './nghiep-vu';

export type KQ = { loi?: string; ok?: string };
export const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
/** "12.000đ" → 12000. Ô trống → null. */
export const soN = (f: FormData, k: string) => { const t = s(f, k).replace(/[.\s,đ]/g, ''); if (!t) return null; const n = Number(t); if (!Number.isInteger(n)) throw new LoiNghiepVu('Có ô số chưa đúng.'); return n; };
export async function chay(fn: () => Promise<string | void>): Promise<KQ> {
  try { return { ok: (await fn()) || 'Đã lưu.' }; } catch (e) { if (e instanceof LoiNghiepVu) return { loi: e.message }; throw e; }
}
export const moi = () => revalidatePath('/', 'layout');
