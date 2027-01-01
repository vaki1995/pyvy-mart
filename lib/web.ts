import 'server-only';
import { getDb } from './db';
import { cumTu, tuKhoa, xepTim, xepViTri } from './doc-bang';
import { docTuyChon, QUA_HAN, type NhomTuyChon } from './nghiep-vu';

export type MonWeb = { id: number; name: string; unit: string; price: number; stock: number; image_url: string; kind: 'hang' | 'nuoc'; nhom: string | null; tuyChon: NhomTuyChon[] };
/** Món khách được thấy: đã bật trên web, còn bán; hàng tạp hóa phải còn hàng chưa quá hạn. */
export const BAN_WEB = `p.active and p.online and (p.kind='nuoc' or (p.kind='hang' and p.stock > ${QUA_HAN}))`;
const COT = `p.id, p.name, p.unit, p.price, least(p.stock - ${QUA_HAN}, 99) stock, p.image_url, p.kind, c.name nhom`;
async function kem(r: MonWeb[]) {
  const n = r.filter((m) => m.kind === 'nuoc').map((m) => m.id), tc = n.length ? await docTuyChon(await getDb(), n) : null;
  return r.map((m) => ({ ...m, tuyChon: tc?.get(m.id) ?? [] }));
}
export async function dsMon({ q = '', nhom = null, kind = 'hang', trang = 1, moi = 48 }: { q?: string; nhom?: number | null; kind?: 'hang' | 'nuoc' | null; trang?: number; moi?: number }) {
  const db = await getDb(), k = q.trim().slice(0, 80), p = [k, nhom, tuKhoa(k), kind];
  const dk = `where ${BAN_WEB} and ($1='' or p.name_search like all ($3::text[])) and ($2::int is null or p.category_id=$2) and ($4::text is null or p.kind=$4)`;
  const [ds, [{ n }]] = await Promise.all([
    db.q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id left join (select i.product_id, sum(i.qty) n from order_items i join orders o on o.id=i.order_id where o.created_at > now() - interval '30 days' and o.status<>'huy' group by 1) b on b.product_id=p.id ${dk} order by ${k ? `${xepTim(7, 'p.name_search')}, ${xepViTri(7, 'p.name_search')}, ` : ''}case when p.kind='nuoc' then c.sort end, case when p.kind='nuoc' then p.sort end, b.n desc nulls last, ${k || nhom ? '' : `row_number() over (partition by p.category_id, b.n is null order by p.name), `}p.name limit $5 offset $6`, [...p, moi, (trang - 1) * moi, ...(k ? [cumTu(k)] : [])]),
    db.q<{ n: number }>(`select count(*)::int n from products p ${dk}`, p),
  ]);
  return { ds: await kem(ds), n };
}
export async function dsNhom() {
  return (await getDb()).q<{ id: number; name: string; n: number }>(`select c.id, c.name, count(*)::int n from categories c join products p on p.category_id=c.id where ${BAN_WEB} and p.kind='hang' group by c.id order by c.sort, c.name`);
}
export async function motMon(id: number) {
  const [m] = await (await getDb()).q<MonWeb & { description: string; brand: string; category_id: number | null }>(`select ${COT}, p.description, p.brand, p.category_id from products p left join categories c on c.id=p.category_id where p.id=$1 and ${BAN_WEB}`, [id]);
  return m ? { ...m, tuyChon: (await kem([m]))[0].tuyChon } : null;
}
export const theoId = async (ids: number[]) => kem(await (await getDb()).q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id where p.id = any($1::int[]) and ${BAN_WEB}`, [ids]));
