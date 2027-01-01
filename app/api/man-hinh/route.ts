import { getDb } from '@/lib/db';
import { nguoiDung } from '@/lib/phien';

const hopLe = (k: string | null): k is string => !!k && /^[a-z0-9]{20,40}$/.test(k);
const khong = { 'cache-control': 'no-store' };
/** Màn hình khách đọc bằng mã riêng, không cần đăng nhập, và chỉ thấy nội dung đơn đang bán. */
export async function GET(r: Request) {
  const k = new URL(r.url).searchParams.get('ma');
  if (!hopLe(k)) return new Response(null, { status: 404 });
  const [d] = await (await getDb()).q(`select case when at > now() - interval '30 minutes' then data else '{}'::jsonb end data from displays where key=$1`, [k]);
  return d ? Response.json(d.data, { headers: khong }) : new Response(null, { status: 404, headers: khong });
}
export async function POST(r: Request) {
  if (!(await nguoiDung())) return new Response(null, { status: 401 });
  const k = new URL(r.url).searchParams.get('ma'), t = await r.text();
  if (!hopLe(k) || t.length > 100_000) return new Response(null, { status: 400 });
  try { JSON.parse(t); } catch { return new Response(null, { status: 400 }); }
  const x = await (await getDb()).q('update displays set data=$2, at=now() where key=$1 returning key', [k, t]);
  return new Response(null, { status: x.length ? 204 : 404 });
}
