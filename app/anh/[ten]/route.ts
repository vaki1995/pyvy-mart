import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { linkAnh, LOAI, tenAnhHopLe, THU_MUC_ANH } from '@/lib/kho-anh';

export async function GET(_: Request, { params }: { params: Promise<{ ten: string }> }) {
  const { ten } = await params;
  if (!tenAnhHopLe(ten)) return new Response(null, { status: 404 });
  const link = linkAnh(ten);
  if (link) return new Response(null, { status: 302, headers: { location: link, 'cache-control': 'public, max-age=86400' } });
  try {
    return new Response(new Uint8Array(await readFile(path.join(/*turbopackIgnore: true*/ THU_MUC_ANH, ten))), { headers: { 'content-type': LOAI[ten.split('.')[1]], 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff' } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
