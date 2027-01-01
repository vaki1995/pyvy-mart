import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { tenAnhHopLe, THU_MUC_ANH } from '@/lib/kho-anh';

const LOAI: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
export async function GET(_: Request, { params }: { params: Promise<{ ten: string }> }) {
  const { ten } = await params;
  if (!tenAnhHopLe(ten)) return new Response(null, { status: 404 });
  const goc = process.env.ANH_URL;
  if (goc) return Response.redirect(`${goc.replace(/\/$/, '')}/${ten}`, 302);
  try {
    return new Response(new Uint8Array(await readFile(path.join(/*turbopackIgnore: true*/ THU_MUC_ANH, ten))), { headers: { 'content-type': LOAI[ten.split('.')[1]], 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff' } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
