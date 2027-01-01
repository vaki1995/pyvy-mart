import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LoiNghiepVu } from './nghiep-vu';

/** Ảnh hàng hóa nằm ngoài mã nguồn. Khi lên mạng, đổi ANH_URL thành địa chỉ bucket công khai của Supabase Storage. */
export const THU_MUC_ANH = path.join(/*turbopackIgnore: true*/ process.cwd(), '.data', 'anh');
export const tenAnhHopLe = (t: string) => /^[a-z0-9-]+\.(webp|jpg|png)$/.test(t);

const loaiAnh = (b: Buffer) => (b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg' : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null);
/** Lưu một ảnh tải lên, trả về đường dẫn để ghi vào món hàng. */
export async function luuAnh(file: File): Promise<string> {
  if (process.env.ANH_URL) throw new LoiNghiepVu('Kho ảnh trên mạng chưa nối phần tải lên. Dùng ô Link ảnh.');
  if (file.size > 8 * 1024 * 1024) throw new LoiNghiepVu('Ảnh lớn hơn 8 MB.');
  const b = Buffer.from(await file.arrayBuffer()), loai = loaiAnh(b);
  if (!loai) throw new LoiNghiepVu('Dùng ảnh JPG, PNG hoặc WebP.');
  const ten = `${randomBytes(12).toString('hex')}.${loai}`;
  await mkdir(THU_MUC_ANH, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ THU_MUC_ANH, ten), b);
  return `/anh/${ten}`;
}
