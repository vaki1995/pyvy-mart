import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { TREN_WORKERS } from './moi-truong';
import { LoiNghiepVu } from './nghiep-vu';

/** Ảnh hàng hóa nằm ngoài mã nguồn: trong .data/anh khi chạy trên máy, trong bucket công khai "anh" của Supabase Storage khi có SUPABASE_URL. */
export const THU_MUC_ANH = path.join(/*turbopackIgnore: true*/ process.cwd(), '.data', 'anh');
export const LOAI: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
export const tenAnhHopLe = (t: string) => /^[a-z0-9-]+\.(webp|jpg|png)$/.test(t);

const loaiAnh = (b: Buffer) => (b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg' : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null);
const goc = () => process.env.SUPABASE_URL?.replace(/\/$/, '');
/** Địa chỉ công khai của ảnh trên Supabase, hoặc null khi ảnh nằm trên máy. */
export const linkAnh = (ten: string) => (goc() ? `${goc()}/storage/v1/object/public/anh/${ten}` : null);
export async function ghiAnh(ten: string, b: Buffer) {
  if (!goc()) {
    if (TREN_WORKERS) throw new LoiNghiepVu('Chưa nối kho ảnh. Dùng ô Link ảnh.');
    await mkdir(THU_MUC_ANH, { recursive: true });
    await writeFile(path.join(/*turbopackIgnore: true*/ THU_MUC_ANH, ten), b);
    return;
  }
  const r = await fetch(`${goc()}/storage/v1/object/anh/${ten}`, { method: 'POST', headers: { apikey: process.env.SUPABASE_SECRET_KEY ?? '', 'content-type': LOAI[ten.split('.')[1]], 'cache-control': 'max-age=604800', 'x-upsert': 'true' }, body: new Uint8Array(b) });
  if (!r.ok) { console.error('Supabase Storage', r.status, await r.text()); throw new LoiNghiepVu('Kho ảnh không nhận ảnh này. Thử lại sau ít phút.'); }
}
/** Lưu một ảnh tải lên, trả về đường dẫn để ghi vào món hàng. */
export async function luuAnh(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) throw new LoiNghiepVu('Ảnh lớn hơn 8 MB.');
  const b = Buffer.from(await file.arrayBuffer()), loai = loaiAnh(b);
  if (!loai) throw new LoiNghiepVu('Dùng ảnh JPG, PNG hoặc WebP.');
  const ten = `${randomBytes(12).toString('hex')}.${loai}`;
  await ghiAnh(ten, b);
  return `/anh/${ten}`;
}
