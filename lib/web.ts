import 'server-only';
import { headers } from 'next/headers';
import { cache } from 'react';
import { getDb } from './db';
import { cumTu, tuKhoa, xepTim, xepViTri } from './doc-bang';
import { DANG_KM, docTuyChon, GIA_BAN, QUA_HAN, type NhomTuyChon } from './nghiep-vu';
import { soatTrangChu } from './trang-chu';

export type MonWeb = { id: number; name: string; unit: string; price: number; goc: number | null; stock: number; image_url: string; kind: 'hang' | 'nuoc'; nhom: string | null; tuyChon: NhomTuyChon[] };
/** Món khách được thấy: đã bật trên web, còn bán; hàng tạp hóa phải còn hàng chưa quá hạn. */
export const BAN_WEB = `p.active and p.online and (p.kind='nuoc' or (p.kind='hang' and p.stock > ${QUA_HAN}))`;
/** Bia rượu. So chữ có dấu, để "Bìa hồ sơ" không bị coi là bia. */
export const RUOU = `(lower(normalize(p.name, NFC)) ~ '(^|[ ,(])(bia|rượu|soju|sake|vodka|whisky|whiskey|strongbow)([ ,)]|$)' or lower(normalize(p.subgroup, NFC)) in ('bia', 'rượu', 'đồ uống có cồn') or exists (select 1 from categories r where r.id=p.category_id and lower(normalize(r.name, NFC)) ~ '^(bia|rượu)((,| và| &)? *(bia|rượu))?$'))`;
/** App tải từ Google Play và App Store không bày bia rượu, để app hợp với mọi độ tuổi. Website vẫn bán như thường. */
export const banWeb = cache(async () => ((await headers()).get('user-agent')?.includes('PyVyApp/khach') ? `${BAN_WEB} and not ${RUOU}` : BAN_WEB));
const COT = `p.id, p.name, p.unit, ${GIA_BAN} price, case when ${DANG_KM} then p.price end goc, least(p.stock - ${QUA_HAN}, 99) stock, p.image_url, p.kind, c.name nhom`;
const BAN = `left join (select i.product_id, sum(i.qty) n from order_items i join orders o on o.id=i.order_id where o.created_at > now() - interval '30 days' and o.status<>'huy' group by 1) b on b.product_id=p.id`;
export const SAP = { ban: 'Mua nhiều', re: 'Giá thấp đến cao', dat: 'Giá cao đến thấp' } as const;
export type Sap = keyof typeof SAP;
async function kem(r: MonWeb[]) {
  const n = r.filter((m) => m.kind === 'nuoc').map((m) => m.id), tc = n.length ? await docTuyChon(await getDb(), n) : null;
  return r.map((m) => ({ ...m, tuyChon: tc?.get(m.id) ?? [] }));
}
export async function dsMon({ q = '', nhom = null, con = '', kind = 'hang', km = false, sap = null, trang = 1, moi = 48 }: { q?: string; nhom?: number | null; con?: string; kind?: 'hang' | 'nuoc' | null; km?: boolean; sap?: Sap | null; trang?: number; moi?: number }) {
  const db = await getDb(), k = q.trim().slice(0, 80), p = [k, nhom, tuKhoa(k), kind, con];
  const dk = `where ${await banWeb()} and ($1='' or p.name_search like all ($3::text[])) and ($2::int is null or p.category_id=$2) and ($4::text is null or p.kind=$4) and ($5='' or p.subgroup=$5)${km ? ` and ${DANG_KM}` : ''}`;
  const xep = sap === 're' ? `${GIA_BAN}, ` : sap === 'dat' ? `${GIA_BAN} desc, ` : sap === 'ban' ? 'b.n desc nulls last, ' : k ? `${xepTim(8, 'p.name_search')}, ${xepViTri(8, 'p.name_search')}, ` : km ? `p.sale_price::float / greatest(p.price, 1), ` : '';
  const timKem = k && !sap ? [cumTu(k)] : [];
  const [ds, [{ n }]] = await Promise.all([
    db.q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id ${BAN} ${dk} order by ${xep}case when p.kind='nuoc' then c.sort end, case when p.kind='nuoc' then p.sort end, b.n desc nulls last, ${k || nhom ? '' : `row_number() over (partition by p.category_id, b.n is null order by p.name), `}p.name limit $6 offset $7`, [...p, moi, (trang - 1) * moi, ...timKem]),
    db.q<{ n: number }>(`select count(*)::int n from products p ${dk}`, p),
  ]);
  return { ds: await kem(ds), n };
}
export type NhomWeb = { id: number; name: string; n: number; anh: string; con: { ten: string; n: number; anh: string }[] };
/** Nhóm hàng đang có món trên web, kèm nhóm con. Ảnh đại diện lấy từ một món trong nhóm. */
export const dsNhom = cache(async (): Promise<NhomWeb[]> => {
  const r = await (await getDb()).q<{ id: number; name: string; con: string; n: number; anh: string | null }>(`select c.id, c.name, p.subgroup con, count(*)::int n, (array_agg(p.image_url order by p.stock desc, p.id) filter (where p.image_url <> ''))[1] anh from categories c join products p on p.category_id=c.id where ${await banWeb()} and p.kind='hang' group by c.id, p.subgroup order by c.sort, c.name, n desc`);
  const m = new Map<number, NhomWeb>();
  for (const x of r) {
    const g = m.get(x.id) ?? { id: x.id, name: x.name, n: 0, anh: '', con: [] };
    g.n += x.n; g.anh ||= x.anh ?? '';
    if (x.con) g.con.push({ ten: x.con, n: x.n, anh: x.anh ?? '' });
    m.set(x.id, g);
  }
  return [...m.values()];
});
/** Vài món đầu của từng nhóm, đọc một lần cho cả trang chủ. */
export async function dauNhom(ids: number[], moi = 12) {
  if (!ids.length) return new Map<number, MonWeb[]>();
  const r = await (await getDb()).q<MonWeb & { nid: number }>(`select * from (select ${COT}, p.category_id nid, row_number() over (partition by p.category_id order by b.n desc nulls last, ${DANG_KM} desc, p.stock desc, p.name) rn from products p left join categories c on c.id=p.category_id ${BAN} where ${await banWeb()} and p.kind='hang' and p.category_id = any($1::int[])) x where rn <= $2 order by nid, rn`, [ids, moi]);
  const m = new Map<number, MonWeb[]>();
  for (const x of r) m.set(x.nid, [...(m.get(x.nid) ?? []), { ...x, tuyChon: [] }]);
  return m;
}
/** Hàng mới nhập kho gần đây. */
export const moiVe = async (moi = 12) => kem(await (await getDb()).q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id join (select product_id, max(id) m from stock_moves where kind='nhap' and created_at > now() - interval '21 days' group by 1) s on s.product_id=p.id where ${await banWeb()} and p.kind='hang' order by s.m desc limit $1`, [moi]));
/** Mua nhiều trong 30 ngày, chỉ lấy món đã có người mua. */
export const banChay = async (moi = 12) => kem(await (await getDb()).q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id ${BAN} where ${await banWeb()} and b.n > 0 order by b.n desc, p.name limit $1`, [moi]));
export async function motMon(id: number) {
  const [m] = await (await getDb()).q<MonWeb & { description: string; brand: string; category_id: number | null; subgroup: string }>(`select ${COT}, p.description, p.brand, p.category_id, p.subgroup from products p left join categories c on c.id=p.category_id where p.id=$1 and ${await banWeb()}`, [id]);
  return m ? { ...m, tuyChon: (await kem([m]))[0].tuyChon } : null;
}
export const theoId = async (ids: number[]) => kem(await (await getDb()).q<MonWeb>(`select ${COT} from products p left join categories c on c.id=p.category_id where p.id = any($1::int[]) and ${await banWeb()} order by array_position($1::int[], p.id)`, [ids]));
export const docTrangChu = async () => soatTrangChu((await (await getDb()).q(`select value from settings where key='trang_chu'`))[0]?.value);
