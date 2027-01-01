import type { Db, Tx } from './db';
import { tenNganHang, type TaiKhoan } from './vietqr';

/** Lỗi do người dùng nhập hoặc do tình trạng hàng hóa; nội dung hiện thẳng lên màn hình. */
export class LoiNghiepVu extends Error {}
const loi = (m: string): never => {
  throw new LoiNghiepVu(m);
};
export const tien = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';

// ---------- Cài đặt ----------
export type Hang = { ten: string; tu: number; heSo: number };
export type CaiDat = {
  phiGiao: number;
  /** Đơn từ mức này được miễn phí giao; 0 là không miễn. */
  mienPhiTu: number;
  /** Quầy vẫn bán được khi số tồn trong máy đã hết (hàng chưa kịp nhập phiếu). Website thì luôn chặn. */
  banAm: boolean;
  /** Nhân viên được sửa giá và chiết khấu. */
  nvGiamGia: boolean;
  gioTiem: [string, string];
  gioNuoc: [string, string];
  nhanDonWeb: boolean;
  /** Báo trước bao nhiêu ngày khi có lô sắp hết hạn. */
  baoHan: number;
  tichDiem: { bat: boolean; dongMoiDiem: number; giaTriDiem: number; doiToiThieu: number; toiDaPhanTram: number; hang: Hang[] };
};
export const MAC_DINH: CaiDat = {
  phiGiao: 5000,
  mienPhiTu: 0,
  banAm: true,
  nvGiamGia: false,
  gioTiem: ['08:00', '21:00'],
  gioNuoc: ['08:00', '21:00'],
  nhanDonWeb: true,
  baoHan: 10,
  tichDiem: {
    bat: true,
    dongMoiDiem: 10000,
    giaTriDiem: 100,
    doiToiThieu: 50,
    toiDaPhanTram: 50,
    hang: [
      { ten: 'Thành viên', tu: 0, heSo: 1 },
      { ten: 'Bạc', tu: 3_000_000, heSo: 1.2 },
      { ten: 'Vàng', tu: 10_000_000, heSo: 1.5 },
    ],
  },
};
export async function docCaiDat(t: Tx): Promise<CaiDat> {
  const r = await t.q<{ value: Partial<CaiDat> }>(`select value from settings where key = 'tiem'`);
  const v = r[0]?.value ?? {};
  return { ...MAC_DINH, ...v, tichDiem: { ...MAC_DINH.tichDiem, ...v.tichDiem } };
}
export async function luuCaiDat(t: Tx, c: CaiDat) {
  const d = c.tichDiem;
  if (![c.phiGiao, c.mienPhiTu, d.dongMoiDiem, d.giaTriDiem, d.doiToiThieu, d.toiDaPhanTram].every((n) => Number.isInteger(n) && n >= 0)) loi('Các số phải là số nguyên không âm.');
  if (!Number.isInteger(c.baoHan) || c.baoHan < 1 || c.baoHan > 365) loi('Số ngày báo trước hạn dùng phải từ 1 đến 365.');
  if (d.dongMoiDiem < 1) loi('Số tiền để được 1 điểm phải lớn hơn 0.');
  if (d.toiDaPhanTram > 100) loi('Điểm chỉ trả được tối đa 100% đơn.');
  if (d.hang[0]?.tu !== 0) loi('Hạng đầu tiên phải bắt đầu từ 0đ.');
  d.hang.forEach((h, i) => {
    if (!h.ten.trim() || !(h.heSo > 0)) loi('Mỗi hạng cần có tên và hệ số lớn hơn 0.');
    if (i && h.tu <= d.hang[i - 1].tu) loi('Mức chi tiêu của các hạng phải tăng dần.');
  });
  for (const g of [c.gioTiem, c.gioNuoc]) if (!g.every((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)) || g[0] >= g[1]) loi('Giờ mở cửa phải trước giờ đóng cửa.');
  await ghiCaiDat(t, 'tiem', c);
}
export async function ghiCaiDat(t: Tx, key: string, value: unknown) {
  await t.q('insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [key, JSON.stringify(value)]);
}
/** Đang trong giờ mở cửa hay không, theo giờ Việt Nam. */
export function dangMo(gio: [string, string], luc = new Date()) {
  const g = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }).format(luc);
  return g >= gio[0] && g < gio[1];
}
/** Tài khoản nhận chuyển khoản, dùng để tạo mã VietQR. null khi tiệm chưa nhập. */
export async function docTaiKhoan(t: Tx): Promise<TaiKhoan | null> {
  return (await t.q<{ value: TaiKhoan }>(`select value from settings where key = 'tai_khoan'`))[0]?.value ?? null;
}
export async function luuTaiKhoan(t: Tx, k: TaiKhoan) {
  if (!tenNganHang(k.bin)) loi('Chọn ngân hàng.');
  if (!/^[A-Za-z0-9]{4,19}$/.test(k.so)) loi('Số tài khoản chưa đúng.');
  if (!k.ten) loi('Nhập tên chủ tài khoản.');
  await ghiCaiDat(t, 'tai_khoan', k);
}
export const xepHang = (chiTieu: number, hang: Hang[]) => [...hang].reverse().find((h) => chiTieu >= h.tu) ?? hang[0];

// ---------- Tồn kho ----------
type LoaiKho = 'nhap' | 'ban' | 'huy_don' | 'kiem_ke' | 'hao_hut' | 'dau_ky' | 'tra_hang';
export const HOM_NAY = `(now() at time zone 'Asia/Ho_Chi_Minh')::date`;
/** Món p đang trong thời gian khuyến mãi; GIA_BAN là giá khách trả lúc này. */
export const DANG_KM = `(p.sale_price is not null and p.sale_price < p.price and (p.sale_from is null or p.sale_from <= now()) and (p.sale_to is null or p.sale_to > now()))`;
export const GIA_BAN = `(case when ${DANG_KM} then p.sale_price else p.price end)`;
/** Số hàng đã quá hạn của món p. Website không bán phần này. */
export const QUA_HAN = `coalesce((select sum(l.qty) from lots l where l.product_id=p.id and l.qty > 0 and l.expires_on < ${HOM_NAY}),0)::int`;
/** han: nhập thành lô có hạn. lot: trừ đúng lô này. */
async function ghiKho(t: Tx, id: number, qty: number, kind: LoaiKho, o: { order?: number; purchase?: number; note?: string; user?: number | null; han?: string | null; lot?: number } = {}) {
  const [p] = await t.q<{ stock: number }>('update products set stock = stock + $2, updated_at = now() where id = $1 returning stock', [id, qty]);
  const [m] = await t.q<{ id: number }>('insert into stock_moves (product_id, qty, balance, kind, order_id, purchase_id, note, user_id) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', [id, qty, p.stock, kind, o.order ?? null, o.purchase ?? null, o.note ?? '', o.user ?? null]);
  const doiLo = async (lot: number, n: number) => { if (!n) return; await t.q('update lots set qty = qty + $2 where id=$1', [lot, n]); await t.q('insert into lot_moves (lot_id, move_id, qty) values ($1,$2,$3) on conflict (lot_id, move_id) do update set qty = lot_moves.qty + excluded.qty', [lot, m.id, n]); };
  if (o.lot) await doiLo(o.lot, qty);
  // Hàng chưa ghi hạn coi như về trước nên ra trước. Hết phần đó mới tới các lô, hạn gần ra trước; bán thì chừa lô đã quá hạn lại sau cùng.
  const lo = await t.q<{ id: number; qty: number }>(`select id, qty from lots where product_id=$1 and qty > 0 order by ${kind === 'ban' ? `expires_on < ${HOM_NAY}, ` : ''}expires_on, id`, [id]);
  let cho = Math.max(0, p.stock) - lo.reduce((a, l) => a + l.qty, 0);
  for (const l of lo) if (cho < 0) { const n = Math.min(l.qty, -cho); await doiLo(l.id, -n); cho += n; }
  if (qty <= 0) return;
  if (o.han) {
    const [l] = await t.q<{ id: number }>('insert into lots (product_id, purchase_id, expires_on, qty_in, qty) values ($1,$2,$3::date,$4,0) returning id', [id, o.purchase ?? null, o.han, qty]);
    await doiLo(l.id, Math.min(qty, cho));
  } else if (o.order) {
    let con = Math.min(qty, cho);
    for (const l of await t.q<{ id: number; n: number }>('select x.lot_id id, -sum(x.qty)::int n from lot_moves x join stock_moves s on s.id=x.move_id join lots l on l.id=x.lot_id where s.order_id=$1 and s.product_id=$2 group by x.lot_id, l.expires_on having sum(x.qty) < 0 order by l.expires_on, x.lot_id', [o.order, id])) { const n = Math.min(con, l.n); await doiLo(l.id, n); con -= n; }
  }
}
/** Khóa các món theo thứ tự id để hai đơn cùng lúc không bán quá số tồn và không khóa chéo nhau. */
async function khoaHang(t: Tx, ids: number[]) {
  const r = await t.q<{ id: number; name: string; price: number; cost: number; stock: number; active: boolean }>('select id, name, price, cost, stock, active from products where id = any($1::int[]) order by id for update', [ids]);
  return new Map(r.map((p) => [p.id, p]));
}
export function kiemKe(db: Db, id: number, thucTe: number, note: string, user: number | null) {
  if (!Number.isInteger(thucTe) || thucTe < 0) loi('Số đếm được phải là số nguyên không âm.');
  return db.tx(async (t) => {
    const p = (await khoaHang(t, [id])).get(id) ?? loi('Không tìm thấy món hàng.');
    const lech = thucTe - p.stock;
    if (lech) await ghiKho(t, id, lech, 'kiem_ke', { note, user });
    return lech;
  });
}
const TON_TAM = 'Tồn tạm', TON_TAM_WEB = 'Tồn tạm, bật web';
/** Đưa mọi món tạp hóa đang hết (hoặc chỉ còn hàng quá hạn) về n món bán được và bật lên web. Ghi sổ kho để bỏ lại được. */
export async function datTonTam(db: Db, n: number, user: number | null) {
  if (!Number.isInteger(n) || n < 1 || n > 1000) loi('Số lượng mỗi món từ 1 đến 1.000.');
  return db.tx(async (t) => {
    const [r] = await t.q<{ mon: number; web: number }>(`with c as materialized (select p.id, p.online, (p.category_id is null or p.category_id not in (select id from categories where name ~* 'thuốc lá')) duoc, p.stock - ${QUA_HAN} con, ${QUA_HAN} han from products p where p.kind='hang' and p.active and p.price > 0 order by p.id for update),
      u as (update products p set stock = case when c.con <= 0 then c.han + $1 else p.stock end, online = p.online or c.duoc, updated_at=now() from c where p.id=c.id and (c.con <= 0 or (c.duoc and not c.online)) returning p.id, p.stock, c.con, c.duoc and not c.online web),
      m as (insert into stock_moves (product_id, qty, balance, kind, note, user_id) select id, $1 - con, stock, 'kiem_ke', case when web then $3 else $2 end, $4 from u where con <= 0 returning 1)
      select (select count(*)::int from m) mon, (select count(*)::int from u where web) web`, [n, TON_TAM, TON_TAM_WEB, user]);
    return r;
  });
}
/** Trừ lại phần tồn tạm chưa bán. Hàng nhập thật sau đó giữ nguyên; món hết hàng thì tự ẩn khỏi web. */
export function boTonTam(db: Db, user: number | null) {
  return db.tx(async (t) => {
    const [r] = await t.q<{ mon: number }>(`with m as materialized (update stock_moves set note = note || ' (đã bỏ)' where kind='kiem_ke' and note in ($1,$2) returning product_id, qty, note),
      g as materialized (select product_id id, sum(qty)::int n, bool_or(note like $2 || '%') web from m group by 1),
      c as materialized (select p.id, g.web, least(g.n, greatest(0, p.stock - coalesce((select sum(l.qty) from lots l where l.product_id=p.id and l.qty > 0),0)::int)) n from products p join g on g.id=p.id order by p.id for update of p),
      u as (update products p set stock = p.stock - c.n, online = p.online and not (c.web and p.stock - c.n <= 0), updated_at=now() from c where p.id=c.id returning p.id, p.stock, c.n),
      x as (insert into stock_moves (product_id, qty, balance, kind, note, user_id) select id, -n, stock, 'kiem_ke', 'Bỏ tồn tạm', $3 from u where n > 0 returning 1)
      select count(*)::int mon from u`, [TON_TAM, TON_TAM_WEB, user]);
    return r.mon;
  });
}
export const soTonTam = async (db: Db) => (await db.q<{ n: number }>(`select count(distinct product_id)::int n from stock_moves where kind='kiem_ke' and note in ($1,$2)`, [TON_TAM, TON_TAM_WEB]))[0].n;
export function haoHut(db: Db, id: number, qty: number, note: string, user: number | null, lot?: number) {
  if (!Number.isInteger(qty) || qty <= 0) loi('Số lượng phải là số nguyên lớn hơn 0.');
  if (!note.trim()) loi('Ghi lý do: hết hạn, hư, vỡ…');
  return db.tx(async (t) => {
    const p = (await khoaHang(t, [id])).get(id) ?? loi('Không tìm thấy món hàng.');
    if (p.stock < qty) loi(`${p.name} chỉ còn ${p.stock}.`);
    if (lot) {
      const [l] = await t.q<{ qty: number }>('select qty from lots where id=$1 and product_id=$2', [lot, id]);
      if (!l || l.qty < qty) loi(`Lô này chỉ còn ${l?.qty ?? 0}.`);
    }
    await ghiKho(t, id, -qty, 'hao_hut', { note, user, lot });
  });
}
/** Hạn dùng dạng 2027-03-31. Trả về null khi để trống. */
function soatHan(h: string | null | undefined, quaDuoc = true) {
  if (!h) return null;
  const d = new Date(`${h}T00:00:00Z`);
  if (!/^20\d\d-\d\d-\d\d$/.test(h) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== h) loi('Hạn dùng chưa đúng ngày.');
  if (!quaDuoc && h < new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())) loi('Có món đã quá hạn dùng. Kiểm tra lại ngày, hoặc trả lại nhà cung cấp.');
  return h;
}
/** Ghi hạn cho hàng đang có trong tiệm mà lúc nhập chưa ghi. */
export function ghiHan(db: Db, id: number, qty: number, han: string) {
  const h = soatHan(han) ?? loi('Nhập hạn dùng.');
  if (!Number.isInteger(qty) || qty <= 0) loi('Số lượng phải là số nguyên lớn hơn 0.');
  return db.tx(async (t) => {
    const p = (await khoaHang(t, [id])).get(id) ?? loi('Không tìm thấy món hàng.');
    const [{ n }] = await t.q<{ n: number }>('select coalesce(sum(qty),0)::int n from lots where product_id=$1', [id]), con = Math.max(0, p.stock - n);
    if (qty > con) loi(con ? `Chỉ còn ${con} món chưa ghi hạn.` : 'Số hàng đang có đã ghi hạn hết rồi.');
    await t.q('insert into lots (product_id, expires_on, qty_in, qty) values ($1,$2::date,$3,$3)', [id, h, qty]);
  });
}
export async function suaHan(db: Db, lot: number, han: string) {
  const r = await db.q('update lots set expires_on=$2::date where id=$1 returning id', [lot, soatHan(han) ?? loi('Nhập hạn dùng.')]);
  if (!r.length) loi('Không tìm thấy lô này.');
}

// ---------- Hàng hóa ----------
export type MonHang = {
  barcode?: string | null; name: string; unit?: string; brand?: string; categoryId?: number | null; price: number; cost?: number;
  minStock?: number; imageUrl?: string; description?: string; online?: boolean; active?: boolean; kind?: Loai; subgroup?: string;
};
export type Loai = 'hang' | 'nuoc' | 'nguyen_lieu';
function soatHang(m: MonHang) {
  if (!m.name.trim()) loi('Món hàng cần có tên.');
  for (const n of [m.price, m.cost ?? 0, m.minStock ?? 0]) if (!Number.isInteger(n) || n < 0) loi('Giá và số lượng phải là số nguyên không âm.');
  if (m.imageUrl && !/^(https:\/\/|\/)/.test(m.imageUrl)) loi('Link ảnh phải bắt đầu bằng https://');
}
const trung = (e: any): never => (e?.code === '23505' ? loi('Mã vạch này đã có ở món khác.') : (() => { throw e; })());
export async function luuHang(db: Db, id: number | null, m: MonHang, tonDau: number, user: number | null): Promise<number> {
  soatHang(m);
  if (!Number.isInteger(tonDau) || tonDau < 0) loi('Tồn đầu phải là số nguyên không âm.');
  const v = [m.barcode?.trim() || null, m.name.trim(), m.unit ?? '', m.brand ?? '', m.categoryId ?? null, m.price, m.cost ?? 0, m.minStock ?? 5, m.imageUrl ?? '', m.description ?? '', (m.kind === 'nguyen_lieu' ? false : m.online) ?? false, m.active ?? true];
  return db.tx(async (t) => {
    if (id) {
      const r = await t.q('update products set barcode=$1,name=$2,unit=$3,brand=$4,category_id=$5,price=$6,cost=$7,min_stock=$8,image_url=$9,description=$10,online=$11,active=$12,updated_at=now() where id=$13 returning id', [...v, id]);
      if (!r.length) loi('Không tìm thấy món hàng.');
      if (m.subgroup !== undefined) await t.q('update products set subgroup=$2 where id=$1', [id, m.subgroup.trim().slice(0, 60)]);
      return id;
    }
    const [r] = await t.q<{ id: number }>('insert into products (barcode,name,unit,brand,category_id,price,cost,min_stock,image_url,description,online,active,kind) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id', [...v, m.kind ?? 'hang']);
    if (m.subgroup) await t.q('update products set subgroup=$2 where id=$1', [r.id, m.subgroup.trim().slice(0, 60)]);
    if (tonDau) await ghiKho(t, r.id, tonDau, 'dau_ky', { user });
    return r.id;
  }).catch(trung);
}

/** Đặt giá khuyến mãi. gia null là bỏ khuyến mãi. */
export async function datKhuyenMai(db: Db, id: number, gia: number | null, tu: Date | null, den: Date | null) {
  if (gia !== null && (!Number.isInteger(gia) || gia <= 0)) loi('Giá khuyến mãi phải lớn hơn 0.');
  if (gia !== null && den && den <= new Date()) loi('Ngày kết thúc đã qua.');
  if (gia !== null && tu && den && tu >= den) loi('Ngày kết thúc phải sau ngày bắt đầu.');
  return db.tx(async (t) => {
    const p = (await khoaHang(t, [id])).get(id) ?? loi('Không tìm thấy món hàng.');
    if (gia !== null && gia >= p.price) loi(`Giá khuyến mãi phải thấp hơn giá bán ${tien(p.price)}.`);
    await t.q('update products set sale_price=$2, sale_from=$3, sale_to=$4, updated_at=now() where id=$1', [id, gia, gia === null ? null : tu, gia === null ? null : den]);
  });
}

export type HangNhapNgoai = { sourceId: string; name: string; price: number; category?: string; barcode?: string; unit?: string; brand?: string; imageUrl?: string; description?: string; url?: string; stock?: number; cost?: number };
/**
 * Nhập danh mục từ nguồn ngoài. Chạy lại nhiều lần được: món đã có chỉ cập nhật thông tin mô tả,
 * giữ nguyên giá bán, giá vốn, tồn kho và các lựa chọn của tiệm.
 */
export async function nhapDanhMuc(db: Db, source: string, ds: HangNhapNgoai[], user: number | null) {
  let them = 0, capNhat = 0;
  const boQua: string[] = [];
  for (const m of ds) {
    if (!m.sourceId || !m.name?.trim() || !Number.isInteger(m.price) || m.price <= 0) { boQua.push(m.name || m.sourceId || '(không tên)'); continue; }
    await db.tx(async (t) => {
      let cat: number | null = null;
      if (m.category?.trim()) cat = (await t.q<{ id: number }>('insert into categories (name) values ($1) on conflict (name) do update set name = excluded.name returning id', [m.category.trim()]))[0].id;
      const cu = await t.q<{ id: number }>('select id from products where source = $1 and source_id = $2', [source, m.sourceId]);
      if (cu.length) {
        await t.q(`update products set name=$2, unit=$3, brand=$4, image_url=case when $5 <> '' then $5 else image_url end, description=$6, source_url=$7, category_id=coalesce(category_id,$8), updated_at=now() where id=$1`, [cu[0].id, m.name.trim(), m.unit ?? '', m.brand ?? '', m.imageUrl ?? '', m.description ?? '', m.url ?? null, cat]);
        capNhat++;
        return;
      }
      const bc = m.barcode?.trim() || null;
      const biTrung = bc && (await t.q('select 1 from products where barcode = $1', [bc])).length > 0;
      const [r] = await t.q<{ id: number }>('insert into products (barcode,name,unit,brand,category_id,price,cost,image_url,description,source,source_id,source_url) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id', [biTrung ? null : bc, m.name.trim(), m.unit ?? '', m.brand ?? '', cat, m.price, m.cost ?? 0, m.imageUrl ?? '', m.description ?? '', source, m.sourceId, m.url ?? null]);
      if (m.stock && m.stock > 0) await ghiKho(t, r.id, m.stock, 'dau_ky', { user, note: 'Nhập danh mục' });
      them++;
    });
  }
  return { them, capNhat, boQua };
}

// ---------- Nhập hàng ----------
export type DongNhap = { productId: number; qty: number; cost: number; han?: string | null };
export function luuPhieuNhap(db: Db, id: number | null, supplierId: number, items: DongNhap[], note: string, user: number | null): Promise<number> {
  if (!items.length) loi('Phiếu nhập chưa có món nào.');
  for (const i of items) if (!Number.isInteger(i.qty) || i.qty <= 0 || !Number.isInteger(i.cost) || i.cost < 0) loi('Số lượng phải lớn hơn 0 và giá nhập không âm.');
  for (const i of items) soatHan(i.han, false);
  if (new Set(items.map((i) => `${i.productId}|${i.han ?? ''}`)).size !== items.length) loi('Một món cùng hạn dùng đang bị ghi hai dòng.');
  const total = items.reduce((a, i) => a + i.qty * i.cost, 0);
  return db.tx(async (t) => {
    if (id) {
      const [p] = await t.q<{ status: string }>('select status from purchases where id=$1 for update', [id]);
      if (p?.status !== 'nhap_tam') loi('Phiếu này đã nhận hoặc đã hủy, không sửa được.');
      await t.q('update purchases set supplier_id=$2, note=$3, total=$4 where id=$1', [id, supplierId, note, total]);
      await t.q('delete from purchase_items where purchase_id=$1', [id]);
    } else {
      id = (await t.q<{ id: number }>('insert into purchases (supplier_id, note, total, user_id) values ($1,$2,$3,$4) returning id', [supplierId, note, total, user]))[0].id;
    }
    for (const i of items) await t.q('insert into purchase_items (purchase_id, product_id, qty, cost, expires_on) values ($1,$2,$3,$4,$5::date)', [id, i.productId, i.qty, i.cost, i.han || null]);
    return id!;
  });
}
/** Nhận hàng: cộng tồn và tính lại giá vốn theo bình quân gia quyền. */
export function nhanHang(db: Db, id: number, user: number | null) {
  return db.tx(async (t) => {
    const [p] = await t.q<{ status: string }>('select status from purchases where id=$1 for update', [id]);
    if (p?.status !== 'nhap_tam') loi('Phiếu này đã nhận hoặc đã hủy.');
    const items = await t.q<{ product_id: number; qty: number; cost: number; han: string | null }>(`select product_id, qty, cost, to_char(expires_on,'YYYY-MM-DD') han from purchase_items where purchase_id=$1 order by product_id, id`, [id]);
    const hang = await khoaHang(t, items.map((i) => i.product_id));
    for (const i of items) {
      const h = hang.get(i.product_id)!, ton = Math.max(0, h.stock);
      const von = h.cost > 0 ? Math.round((ton * h.cost + i.qty * i.cost) / (ton + i.qty)) : i.cost;
      await t.q('update products set cost=$2 where id=$1', [i.product_id, von]);
      await ghiKho(t, i.product_id, i.qty, 'nhap', { purchase: id, user, han: i.han });
      h.cost = von; h.stock += i.qty;
    }
    await t.q(`update purchases set status='da_nhan', received_at=now() where id=$1`, [id]);
  });
}
export async function huyPhieuNhap(db: Db, id: number) {
  const r = await db.q(`update purchases set status='huy' where id=$1 and status='nhap_tam' returning id`, [id]);
  if (!r.length) loi('Chỉ hủy được phiếu chưa nhận hàng.');
}
export function traNhaCungCap(db: Db, id: number, soTien: number) {
  if (!Number.isInteger(soTien) || soTien <= 0) loi('Số tiền trả phải lớn hơn 0.');
  return db.tx(async (t) => {
    const [p] = await t.q<{ status: string; total: number; paid: number }>('select status, total, paid from purchases where id=$1 for update', [id]);
    if (p?.status !== 'da_nhan') loi('Chỉ ghi trả tiền cho phiếu đã nhận hàng.');
    if (p.paid + soTien > p.total) loi(`Phiếu này chỉ còn nợ ${tien(p.total - p.paid)}.`);
    await t.q('update purchases set paid = paid + $2 where id=$1', [id, soTien]);
  });
}

// ---------- Voucher ----------
export type Voucher = { id: number; code: string; name: string; kind: 'phan_tram' | 'so_tien' | 'phi_giao'; value: number; max_discount: number | null; min_order: number; starts_at: Date; ends_at: Date | null; usage_limit: number | null; per_customer: number | null; used: number; active: boolean };
export type VoucherMoi = { code: string; name: string; kind: Voucher['kind']; value: number; maxDiscount: number | null; minOrder: number; startsAt: Date; endsAt: Date | null; usageLimit: number | null; perCustomer: number | null };
export async function taoVoucher(db: Db, v: VoucherMoi) {
  const code = v.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) loi('Mã gồm 3 đến 20 chữ không dấu hoặc số, viết liền.');
  if (!v.name.trim()) loi('Voucher cần có tên.');
  for (const n of [v.value, v.minOrder]) if (!Number.isInteger(n) || n < 0) loi('Mức giảm và đơn tối thiểu phải là số nguyên không âm.');
  for (const n of [v.maxDiscount, v.usageLimit, v.perCustomer]) if (n !== null && (!Number.isInteger(n) || n <= 0)) loi('Các giới hạn phải là số nguyên lớn hơn 0, hoặc để trống.');
  if (v.kind === 'phan_tram' && (v.value < 1 || v.value > 100)) loi('Phần trăm giảm phải từ 1 đến 100.');
  if (v.kind === 'so_tien' && v.value < 1) loi('Số tiền giảm phải lớn hơn 0.');
  if (v.endsAt && v.endsAt <= v.startsAt) loi('Ngày hết hạn phải sau ngày bắt đầu.');
  return db.q<{ id: number }>('insert into vouchers (code,name,kind,value,max_discount,min_order,starts_at,ends_at,usage_limit,per_customer) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id', [code, v.name.trim(), v.kind, v.value, v.maxDiscount, v.minOrder, v.startsAt, v.endsAt, v.usageLimit, v.perCustomer])
    .then((r) => r[0].id, (e) => (e?.code === '23505' ? loi('Mã này đã có.') : Promise.reject(e)));
}
function giamVoucher(v: Voucher, tamTinh: number, phiGiao: number, daDungCuaKhach: number, coKhach: boolean, luc: Date) {
  if (!v.active) loi(`Voucher ${v.code} đang tắt.`);
  if (v.starts_at > luc) loi(`Voucher ${v.code} chưa tới ngày dùng.`);
  if (v.ends_at && v.ends_at <= luc) loi(`Voucher ${v.code} đã hết hạn.`);
  if (v.usage_limit !== null && v.used >= v.usage_limit) loi(`Voucher ${v.code} đã hết lượt.`);
  if (tamTinh < v.min_order) loi(`Voucher ${v.code} cần đơn từ ${tien(v.min_order)}.`);
  if (v.per_customer !== null) {
    if (!coKhach) loi(`Voucher ${v.code} giới hạn theo khách, hãy chọn khách trước.`);
    if (daDungCuaKhach >= v.per_customer) loi(`Khách đã dùng hết lượt của voucher ${v.code}.`);
  }
  if (v.kind === 'phi_giao') return phiGiao;
  const g = v.kind === 'phan_tram' ? Math.floor((tamTinh * v.value) / 100) : v.value;
  return Math.min(g, v.max_discount ?? g, tamTinh);
}

// ---------- Đơn hàng ----------
export type DongDon = { productId: number; qty: number; options?: number[]; note?: string; price?: number };
export type DonMoi = {
  channel: 'quay' | 'dien_thoai' | 'app' | 'website'; items: DongDon[]; customerId?: number | null; deliverTo?: string; note?: string; payment: 'tien_mat' | 'vietqr'; paid?: boolean; voucherCode?: string; points?: number; delivery?: boolean;
  discount?: number; discountNote?: string; surcharge?: number; surchargeNote?: string; returnId?: number | null; cashGiven?: number | null;
  /** Mã do máy bán hàng sinh ra, để bấm hai lần hoặc gửi lại khi mạng chập chờn không thành hai đơn. */
  requestId?: string;
  token?: string; contactName?: string; contactPhone?: string; deliverWhen?: string; ifMissing?: string;
};
export type TuyChon = { id: number; nhom: string; ten: string; gia: number };
type Mon = { id: number; name: string; price: number; gia: number; cost: number; stock: number; active: boolean; online: boolean; kind: Loai };
type Dong = { mon: Mon; qty: number; price: number; listPrice: number; cost: number; options: TuyChon[]; note: string };
type KetQuaTinh = { subtotal: number; discount: number; surcharge: number; shippingFee: number; voucherId: number | null; voucherDiscount: number; pointsUsed: number; pointsDiscount: number; total: number; pointsEarned: number; returnCredit: number; due: number };
type CotTuyChon = { product_id: number; group_id: number; nhom: string; min_pick: number; max_pick: number; id: number | null; ten: string; price: number; ingredient_id: number | null; ingredient_qty: number };

/** Đọc món, tùy chọn và công thức; kiểm tra lựa chọn; tính giá từng dòng và lượng kho phải trừ. */
async function soanDong(t: Tx, items: DongDon[], khoa: boolean) {
  if (!items.length) loi('Đơn chưa có món nào.');
  for (const i of items) {
    if (!Number.isInteger(i.qty) || i.qty <= 0 || i.qty > 100_000) loi('Số lượng phải là số nguyên lớn hơn 0.');
    if (i.price !== undefined && (!Number.isInteger(i.price) || i.price < 0)) loi('Giá sửa tay phải là số nguyên không âm.');
  }
  const ids = [...new Set(items.map((i) => i.productId))];
  const [cot, ct] = [
    await t.q<CotTuyChon>('select po.product_id, g.id group_id, g.name nhom, g.min_pick, g.max_pick, o.id, o.name ten, o.price, o.ingredient_id, o.ingredient_qty from product_options po join option_groups g on g.id = po.group_id left join options o on o.group_id = g.id and o.active where po.product_id = any($1::int[]) order by g.sort, g.id, o.sort, o.id', [ids]),
    await t.q<{ product_id: number; ingredient_id: number; qty: number }>('select product_id, ingredient_id, qty from recipes where product_id = any($1::int[])', [ids]),
  ];
  const canKhoa = [...new Set([...ids, ...ct.map((c) => c.ingredient_id), ...cot.flatMap((c) => (c.ingredient_id ? [c.ingredient_id] : []))])];
  const r = await t.q<Mon>(`select p.id, p.name, p.price, ${GIA_BAN} gia, p.cost, p.stock, p.active, p.online, p.kind from products p where p.id = any($1::int[]) order by p.id ${khoa ? 'for update' : ''}`, [canKhoa]);
  const hang = new Map(r.map((p) => [p.id, p])), dung = new Map<number, number>();
  const tru = (id: number, n: number) => dung.set(id, (dung.get(id) ?? 0) + n);
  const dong = items.map((i): Dong => {
    const mon = hang.get(i.productId) ?? loi('Có món không còn trong danh mục.');
    if (mon.kind === 'nguyen_lieu') loi(`${mon.name} là nguyên liệu, không bán lẻ.`);
    const cua = cot.filter((c) => c.product_id === mon.id), chon = [...new Set(i.options ?? [])];
    const duoc = chon.map((id) => cua.find((c) => c.id === id) ?? loi(`${mon.name}: có lựa chọn không còn bán, chọn lại giúp tiệm.`));
    for (const g of new Map(cua.map((c) => [c.group_id, c])).values()) {
      const n = duoc.filter((c) => c.group_id === g.group_id).length;
      if (n < g.min_pick) loi(`${mon.name}: chọn ${g.nhom.toLowerCase()} trước.`);
      if (n > g.max_pick) loi(`${mon.name}: ${g.nhom.toLowerCase()} chọn tối đa ${g.max_pick}.`);
    }
    let cost = 0, coCongThuc = false;
    const lay = (id: number, n: number) => { if (!n) return; coCongThuc = true; tru(id, n * i.qty); cost += (hang.get(id)?.cost ?? 0) * n; };
    if (mon.kind === 'nuoc') for (const c of ct) if (c.product_id === mon.id) lay(c.ingredient_id, c.qty);
    for (const c of duoc) if (c.ingredient_id) lay(c.ingredient_id, c.ingredient_qty);
    if (mon.kind === 'hang') { tru(mon.id, i.qty); cost += mon.cost; } else if (!coCongThuc) cost = mon.cost;
    const them = duoc.reduce((a, c) => a + c.price, 0), listPrice = mon.price + them;
    return { mon, qty: i.qty, price: i.price ?? mon.gia + them, listPrice, cost, options: duoc.map((c) => ({ id: c.id!, nhom: c.nhom, ten: c.ten, gia: c.price })), note: (i.note ?? '').trim().slice(0, 200) };
  });
  return { dong, hang, dung };
}

async function tinh(t: Tx, d: DonMoi, dong: Dong[], khoa: boolean): Promise<KetQuaTinh> {
  const cd = await docCaiDat(t), td = cd.tichDiem;
  const subtotal = dong.reduce((a, i) => a + i.price * i.qty, 0), discount = d.discount ?? 0, surcharge = d.surcharge ?? 0;
  for (const n of [discount, surcharge]) if (!Number.isInteger(n) || n < 0) loi('Chiết khấu và phụ thu phải là số nguyên không âm.');
  if (discount > subtotal) loi('Chiết khấu đang lớn hơn tiền hàng.');
  const hangSauGiam = subtotal - discount;
  const shippingFee = d.delivery && !(cd.mienPhiTu && hangSauGiam >= cd.mienPhiTu) ? cd.phiGiao : 0;
  const k = d.customerId ? (await t.q<{ points: number; spent: number }>(`select points, spent from customers where id=$1 ${khoa ? 'for update' : ''}`, [d.customerId]))[0] ?? loi('Không tìm thấy khách.') : null;
  let voucherId: number | null = null, voucherDiscount = 0;
  if (d.voucherCode?.trim()) {
    const ma = d.voucherCode.trim().toUpperCase();
    const v = (await t.q<Voucher>(`select * from vouchers where code=$1 ${khoa ? 'for update' : ''}`, [ma]))[0] ?? loi(`Không có voucher ${ma}.`);
    const dung = d.customerId ? (await t.q<{ n: number }>(`select count(*)::int n from orders where voucher_id=$1 and customer_id=$2 and status<>'huy'`, [v.id, d.customerId]))[0].n : 0;
    voucherDiscount = giamVoucher(v, hangSauGiam, shippingFee, dung, !!k, new Date());
    voucherId = v.id;
  }
  let pointsUsed = 0, pointsDiscount = 0;
  const con = hangSauGiam + surcharge + shippingFee - voucherDiscount;
  if (d.points) {
    if (!Number.isInteger(d.points) || d.points < 0) loi('Số điểm phải là số nguyên không âm.');
    if (!td.bat || td.giaTriDiem < 1) loi('Tiệm đang tắt đổi điểm.');
    const kh = k ?? loi('Chọn khách trước khi đổi điểm.');
    if (d.points < td.doiToiThieu) loi(`Đổi từ ${td.doiToiThieu} điểm trở lên.`);
    if (d.points > kh.points) loi(`Khách chỉ có ${kh.points} điểm.`);
    const tran = Math.floor(Math.floor((con * td.toiDaPhanTram) / 100) / td.giaTriDiem);
    if (d.points > tran) loi(`Đơn này đổi được tối đa ${tran} điểm.`);
    pointsUsed = d.points;
    pointsDiscount = d.points * td.giaTriDiem;
  }
  const total = con - pointsDiscount;
  const pointsEarned = td.bat && k ? Math.floor((Math.max(0, total - Math.min(shippingFee, total)) / td.dongMoiDiem) * xepHang(k.spent, td.hang).heSo) : 0;
  let returnCredit = 0;
  if (d.returnId) {
    const [p] = await t.q<{ refund: number; method: string; used_order_id: number | null }>(`select refund, method, used_order_id from returns where id=$1 ${khoa ? 'for update' : ''}`, [d.returnId]);
    if (!p || p.method !== 'doi_hang' || p.used_order_id) loi('Phiếu đổi hàng này đã dùng rồi.');
    returnCredit = p.refund;
  }
  return { subtotal, discount, surcharge, shippingFee, voucherId, voucherDiscount, pointsUsed, pointsDiscount, total, pointsEarned, returnCredit, due: total - returnCredit };
}
/** Tính thử tiền, voucher và điểm; không ghi gì. */
export async function tinhThu(db: Db, d: DonMoi) {
  return tinh(db, d, (await soanDong(db, d.items, false)).dong, false);
}
const caDangMo = async (t: Tx) => (await t.q<{ id: number }>('select id from shifts where closed_at is null'))[0]?.id ?? null;

/** Tạo đơn: trừ tồn, dùng voucher, trừ điểm trong một giao dịch. Bán tại quầy không giao thì hoàn tất luôn. */
export function taoDon(db: Db, d: DonMoi, user: number | null): Promise<number> {
  if (d.delivery && !d.deliverTo?.trim()) loi('Đơn giao cần có căn hộ.');
  const web = d.channel === 'app' || d.channel === 'website';
  return db.tx(async (t) => {
    if (d.requestId) {
      // Khóa theo mã để hai lần gửi cùng lúc xếp hàng chờ nhau.
      await t.q('select pg_advisory_xact_lock(hashtext($1))', [d.requestId]);
      const [cu] = await t.q<{ id: number }>('select id from orders where request_id=$1', [d.requestId]);
      if (cu) return cu.id;
    }
    const { dong, hang, dung } = await soanDong(t, d.items, true), cd = await docCaiDat(t);
    for (const { mon } of dong) if (!mon.active || (web && !mon.online)) loi(`${mon.name} đã ngừng bán.`);
    const qua = new Map(web ? (await t.q<{ id: number; n: number }>(`select p.id, ${QUA_HAN} n from products p where p.id = any($1::int[])`, [[...dung.keys()]])).map((x) => [x.id, x.n]) : []);
    for (const [id, n] of dung) {
      const h = { ...hang.get(id)! };
      h.stock -= qua.get(id) ?? 0;
      if (h.kind === 'hang' && h.stock < n && (web || !cd.banAm)) loi(h.stock > 0 ? `${h.name} chỉ còn ${h.stock}.` : `${h.name} vừa hết hàng.`);
    }
    const k = await tinh(t, d, dong, true), coNuoc = dong.some((i) => i.mon.kind === 'nuoc');
    const cot: Record<string, unknown> = {
      channel: d.channel, customer_id: d.customerId ?? null, deliver_to: d.deliverTo?.trim() ?? '', note: d.note?.trim() ?? '', payment: d.payment, subtotal: k.subtotal, voucher_id: k.voucherId, voucher_discount: k.voucherDiscount, points_used: k.pointsUsed, points_discount: k.pointsDiscount, shipping_fee: k.shippingFee, total: k.total, points_earned: k.pointsEarned, user_id: user,
      discount: k.discount, discount_note: d.discountNote ?? '', surcharge: k.surcharge, surcharge_note: d.surchargeNote ?? '', return_credit: k.returnCredit, cash_given: d.cashGiven ?? null, request_id: d.requestId ?? null, token: d.token ?? null, contact_name: d.contactName ?? '', contact_phone: d.contactPhone ?? '', deliver_when: d.deliverWhen ?? '', if_missing: d.ifMissing ?? '', brew: coNuoc ? 'cho' : null,
    };
    const ten = Object.keys(cot);
    const [o] = await t.q<{ id: number }>(`insert into orders (${ten.join(', ')}) values (${ten.map((_, i) => `$${i + 1}`).join(', ')}) returning id`, Object.values(cot));
    for (const i of dong) await t.q('insert into order_items (order_id, product_id, name, qty, price, cost, kind, note, options, list_price) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [o.id, i.mon.id, i.mon.name, i.qty, i.price, i.cost, i.mon.kind, i.note, JSON.stringify(i.options), i.listPrice]);
    for (const [id, n] of [...dung].sort((a, b) => a[0] - b[0])) await ghiKho(t, id, -n, 'ban', { order: o.id, user });
    if (k.voucherId) await t.q('update vouchers set used = used + 1 where id=$1', [k.voucherId]);
    if (k.pointsUsed) await ghiDiem(t, d.customerId!, -k.pointsUsed, 'doi', o.id, '', user);
    if (d.returnId) await t.q('update returns set used_order_id=$2 where id=$1', [d.returnId, o.id]);
    if (d.paid) await thuTien(t, o.id);
    if (d.channel === 'quay' && !d.delivery) await hoanTat(t, o.id, user);
    return o.id;
  });
}
async function ghiDiem(t: Tx, customer: number, points: number, kind: string, order: number | null, note: string, user: number | null) {
  const r = await t.q<{ points: number }>('update customers set points = points + $2 where id=$1 and points + $2 >= 0 returning points', [customer, points]);
  if (!r.length) loi('Khách không đủ điểm.');
  await t.q('insert into point_moves (customer_id, points, balance, kind, order_id, note, user_id) values ($1,$2,$3,$4,$5,$6,$7)', [customer, points, r[0].points, kind, order, note, user]);
}
/** Ghi nhận tiền vào ca đang mở. Gọi lại lần hai không đổi gì. */
async function thuTien(t: Tx, id: number) {
  await t.q('update orders set paid=true, paid_at=now(), shift_id=$2 where id=$1 and not paid', [id, await caDangMo(t)]);
}
async function hoanTat(t: Tx, id: number, user: number | null) {
  await thuTien(t, id);
  const [o] = await t.q<{ customer_id: number | null; total: number; points_earned: number }>(`update orders set status='hoan_tat', done_at=now() where id=$1 returning customer_id, total, points_earned`, [id]);
  if (!o.customer_id) return;
  await t.q('update customers set spent = spent + $2 where id=$1', [o.customer_id, o.total]);
  if (o.points_earned) await ghiDiem(t, o.customer_id, o.points_earned, 'tich', id, '', user);
}
const TIEP: Record<string, string> = { moi: 'dang_soan', dang_soan: 'dang_giao', dang_giao: 'hoan_tat' };
/** Chuyển đơn sang bước kế tiếp. `tu` là bước màn hình đang hiện, để hai người bấm cùng lúc không nhảy hai bước. */
export function chuyenBuoc(db: Db, id: number, tu: string, user: number | null) {
  return db.tx(async (t) => {
    const [o] = await t.q<{ status: string }>('select status from orders where id=$1 for update', [id]);
    if (!o) loi('Không tìm thấy đơn.');
    if (o.status !== tu || !TIEP[tu]) loi('Đơn đã được người khác cập nhật. Tải lại trang để xem.');
    if (TIEP[tu] === 'hoan_tat') await hoanTat(t, id, user);
    else await t.q('update orders set status=$2 where id=$1', [id, TIEP[tu]]);
    return TIEP[tu];
  });
}
/** Quầy nước: chờ pha → đang pha → xong. */
export async function chuyenPhaChe(db: Db, id: number, tu: 'cho' | 'dang_pha') {
  const r = await db.q(`update orders set brew=$3 where id=$1 and brew=$2 and status<>'huy' returning id`, [id, tu, tu === 'cho' ? 'dang_pha' : 'xong']);
  if (!r.length) loi('Đơn này vừa được người khác cập nhật.');
}
export function xacNhanTien(db: Db, id: number) {
  return db.tx(async (t) => {
    const [o] = await t.q<{ status: string }>('select status from orders where id=$1 for update', [id]);
    if (!o || o.status === 'huy') loi('Đơn này đã hủy.');
    await thuTien(t, id);
  });
}
/** Hủy đơn: trả hàng vào kho, trả lượt voucher, trả điểm đã đổi và thu lại điểm đã tích. */
export function huyDon(db: Db, id: number, lyDo: string, user: number | null) {
  if (!lyDo.trim()) loi('Ghi lý do hủy đơn.');
  return db.tx(async (t) => {
    const [o] = await t.q('select * from orders where id=$1 for update', [id]);
    if (!o) loi('Không tìm thấy đơn.');
    if (o.status === 'huy') loi('Đơn này đã hủy rồi.');
    if ((await t.q('select 1 from returns where order_id=$1', [id])).length) loi('Đơn này đã có đổi trả. Dùng Đổi trả cho các món còn lại thay vì hủy.');
    // Nước đã pha thì nguyên liệu không lấy lại được.
    const daPha = o.brew === 'dang_pha' || o.brew === 'xong';
    const kho = await t.q<{ product_id: number; n: number }>(`select m.product_id, -sum(m.qty)::int n from stock_moves m join products p on p.id=m.product_id where m.order_id=$1 and not ($2 and p.kind='nguyen_lieu') group by 1 having sum(m.qty) <> 0 order by 1`, [id, daPha]);
    await khoaHang(t, kho.map((i) => i.product_id));
    for (const i of kho) await ghiKho(t, i.product_id, i.n, 'huy_don', { order: id, user });
    if (o.voucher_id) await t.q('update vouchers set used = greatest(0, used - 1) where id=$1', [o.voucher_id]);
    if (o.return_credit) await t.q('update returns set used_order_id=null where used_order_id=$1', [id]);
    if (o.customer_id) {
      const [k] = await t.q<{ points: number }>('select points from customers where id=$1 for update', [o.customer_id]);
      if (o.points_used) await ghiDiem(t, o.customer_id, o.points_used, 'hoan', id, '', user);
      if (o.status === 'hoan_tat') {
        await t.q('update customers set spent = greatest(0, spent - $2) where id=$1', [o.customer_id, o.total]);
        // Khách có thể đã tiêu số điểm vừa tích: chỉ thu lại phần còn.
        const thu = Math.min(o.points_earned, k.points + o.points_used);
        if (thu) await ghiDiem(t, o.customer_id, -thu, 'thu_hoi', id, thu < o.points_earned ? `Thiếu ${o.points_earned - thu} điểm khách đã tiêu` : '', user);
      }
    }
    // Tiền mặt đã thu ở ca trước thì ca này là ca trả lại tiền.
    const ca = await caDangMo(t), tra = o.total - o.return_credit;
    if (o.paid && o.payment === 'tien_mat' && ca && o.shift_id !== ca && tra) await t.q('insert into cash_moves (shift_id, amount, reason, user_id) values ($1,$2,$3,$4)', [ca, -tra, `Hủy đơn ${id}`, user]);
    await t.q(`update orders set status='huy', cancelled_at=now(), cancel_reason=$2 where id=$1`, [id, lyDo.trim()]);
  });
}

// ---------- Đổi trả ----------
export type MonTra = { itemId: number; qty: number; restock: boolean };
export type CachHoan = 'tien_mat' | 'chuyen_khoan' | 'doi_hang';
/** Tiền khách thật sự trả cho phần hàng, sau mọi khoản giảm, không gồm phí giao và phụ thu. */
const tienHangThat = (o: { total: number; shipping_fee: number; surcharge: number; voucher_discount: number }, mienPhiGiao: boolean) => Math.max(0, o.total - o.surcharge - o.shipping_fee + (mienPhiGiao ? o.voucher_discount : 0));
async function tinhTra(t: Tx, orderId: number, ds: MonTra[], khoa: boolean) {
  const [o] = await t.q(`select o.*, v.kind vkind from orders o left join vouchers v on v.id=o.voucher_id where o.id=$1 ${khoa ? 'for update of o' : ''}`, [orderId]);
  if (!o) loi('Không tìm thấy đơn.');
  if (o.status !== 'hoan_tat') loi('Chỉ đổi trả đơn đã hoàn tất. Đơn chưa giao thì hủy đơn.');
  if (!ds.length) loi('Chọn món khách trả.');
  const mon = await t.q<{ id: number; product_id: number; name: string; kind: Loai; qty: number; returned: number; price: number }>('select id, product_id, name, kind, qty, returned, price from order_items where order_id=$1 order by id', [orderId]);
  const that = tienHangThat(o as any, o.vkind === 'phi_giao');
  let dau = mon.reduce((a, m) => a + m.returned * m.price, 0);
  const muc = (v: number) => (o.subtotal ? Math.floor((that * v) / o.subtotal) : 0), truoc = dau;
  const dong = ds.map((d) => {
    const m = mon.find((x) => x.id === d.itemId) ?? loi('Có món không thuộc đơn này.');
    if (!Number.isInteger(d.qty) || d.qty <= 0 || d.qty > m.qty - m.returned) loi(`${m.name} chỉ còn ${m.qty - m.returned} để trả.`);
    const a = muc(dau); dau += d.qty * m.price;
    return { ...d, m, amount: muc(dau) - a, restock: d.restock && m.kind === 'hang' };
  });
  if (new Set(ds.map((d) => d.itemId)).size !== ds.length) loi('Một món đang bị chọn hai lần.');
  const diem = (v: number) => (o.subtotal ? Math.floor((o.points_earned * v) / o.subtotal) : 0);
  return { o, dong, refund: dong.reduce((a, d) => a + d.amount, 0), points: diem(dau) - diem(truoc) };
}
export async function tinhThuTra(db: Db, orderId: number, ds: MonTra[]) {
  return (await tinhTra(db, orderId, ds, false)).refund;
}
/** Nhận hàng trả: hoàn tiền theo giá khách thật sự trả, nhập lại kho nếu còn bán được, thu lại điểm đã tích. */
export function traHang(db: Db, orderId: number, ds: MonTra[], method: CachHoan, reason: string, user: number | null) {
  if (!reason.trim()) loi('Ghi lý do đổi trả.');
  return db.tx(async (t) => {
    const { o, dong, refund, points } = await tinhTra(t, orderId, ds, true);
    const [r] = await t.q<{ id: number }>('insert into returns (order_id, refund, method, reason, shift_id, user_id) values ($1,$2,$3,$4,$5,$6) returning id', [orderId, refund, method, reason.trim(), await caDangMo(t), user]);
    await khoaHang(t, dong.map((d) => d.m.product_id));
    for (const d of dong) {
      await t.q('update order_items set returned = returned + $2 where id=$1', [d.itemId, d.qty]);
      await t.q('insert into return_items (return_id, order_item_id, qty, amount, restock) values ($1,$2,$3,$4,$5)', [r.id, d.itemId, d.qty, d.amount, d.restock]);
      if (d.restock) await ghiKho(t, d.m.product_id, d.qty, 'tra_hang', { order: orderId, note: `Phiếu đổi trả ${r.id}`, user });
    }
    if (o.customer_id) {
      const [k] = await t.q<{ points: number }>('update customers set spent = greatest(0, spent - $2) where id=$1 returning points', [o.customer_id, refund]);
      const thu = Math.min(points, k.points);
      if (thu) await ghiDiem(t, o.customer_id, -thu, 'thu_hoi', orderId, `Phiếu đổi trả ${r.id}`, user);
    }
    return { id: r.id, refund };
  });
}
/** Khách không đổi món nữa: phiếu đổi chưa dùng chuyển thành trả tiền. */
export function traTienPhieuDoi(db: Db, id: number, method: 'tien_mat' | 'chuyen_khoan') {
  return db.tx(async (t) => {
    const r = await t.q(`update returns set method=$2, shift_id=$3, created_at=now() where id=$1 and method='doi_hang' and used_order_id is null returning id`, [id, method, await caDangMo(t)]);
    if (!r.length) loi('Phiếu đổi này đã dùng rồi.');
  });
}

// ---------- Ca làm ----------
export type TongCa = { ban_mat: number; ban_ck: number; don: number; tra_mat: number; thu_chi: number; du_kien: number };
export async function tongCa(t: Tx, id: number): Promise<TongCa> {
  const [r] = await t.q<TongCa & { dau: number }>(
    `select s.opening_cash dau,
      coalesce((select sum(total - return_credit) from orders where shift_id=s.id and payment='tien_mat' and status<>'huy'),0)::int ban_mat,
      coalesce((select sum(total - return_credit) from orders where shift_id=s.id and payment='vietqr' and status<>'huy'),0)::int ban_ck,
      (select count(*)::int from orders where shift_id=s.id and status<>'huy') don,
      coalesce((select sum(refund) from returns where shift_id=s.id and method='tien_mat'),0)::int tra_mat,
      coalesce((select sum(amount) from cash_moves where shift_id=s.id),0)::int thu_chi
     from shifts s where s.id=$1`, [id]);
  if (!r) loi('Không tìm thấy ca.');
  return { ...r, du_kien: r.dau + r.ban_mat - r.tra_mat + r.thu_chi };
}
export async function moCa(db: Db, tienDau: number, user: number) {
  if (!Number.isInteger(tienDau) || tienDau < 0) loi('Nhập số tiền có sẵn trong ngăn kéo.');
  return (await db.q<{ id: number }>('insert into shifts (opened_by, opening_cash) values ($1,$2) returning id', [user, tienDau]).catch((e) => (e?.code === '23505' ? loi('Đang có một ca mở rồi.') : Promise.reject(e))))[0].id;
}
export function dongCa(db: Db, demDuoc: number, note: string, user: number) {
  if (!Number.isInteger(demDuoc) || demDuoc < 0) loi('Nhập số tiền đếm được.');
  return db.tx(async (t) => {
    const [s] = await t.q<{ id: number }>('select id from shifts where closed_at is null for update');
    if (!s) loi('Chưa có ca nào đang mở.');
    const k = await tongCa(t, s.id);
    await t.q('update shifts set closed_at=now(), closed_by=$2, counted_cash=$3, expected_cash=$4, note=$5 where id=$1', [s.id, user, demDuoc, k.du_kien, note.trim()]);
    return demDuoc - k.du_kien;
  });
}
export async function thuChi(db: Db, soTien: number, lyDo: string, user: number) {
  if (!Number.isInteger(soTien) || !soTien) loi('Nhập số tiền thu hoặc chi.');
  if (!lyDo.trim()) loi('Ghi lý do.');
  const ca = (await caDangMo(db)) ?? loi('Mở ca trước khi ghi thu chi.');
  await db.q('insert into cash_moves (shift_id, amount, reason, user_id) values ($1,$2,$3,$4)', [ca, soTien, lyDo.trim(), user]);
}

// ---------- Đồ uống ----------
export type NhomTuyChon = { id: number; name: string; min: number; max: number; options: { id: number; name: string; price: number; preset: boolean }[] };
export async function docTuyChon(t: Tx, productIds: number[]): Promise<Map<number, NhomTuyChon[]>> {
  const r = await t.q(`select po.product_id, g.id, g.name, g.min_pick, g.max_pick, coalesce(json_agg(json_build_object('id', o.id, 'name', o.name, 'price', o.price, 'preset', o.preset) order by o.sort, o.id) filter (where o.id is not null), '[]') options from product_options po join option_groups g on g.id=po.group_id left join options o on o.group_id=g.id and o.active where po.product_id = any($1::int[]) group by po.product_id, g.id order by g.sort, g.id`, [productIds]);
  const m = new Map<number, NhomTuyChon[]>();
  for (const g of r) m.set(g.product_id, [...(m.get(g.product_id) ?? []), { id: g.id, name: g.name, min: g.min_pick, max: g.max_pick, options: g.options }]);
  return m;
}
export function luuCongThuc(db: Db, productId: number, groups: number[], congThuc: { id: number; qty: number }[], cachPha?: string) {
  for (const c of congThuc) if (!Number.isInteger(c.qty) || c.qty <= 0) loi('Lượng nguyên liệu phải là số nguyên lớn hơn 0.');
  return db.tx(async (t) => {
    if (cachPha !== undefined) await t.q('update products set method=$2, updated_at=now() where id=$1', [productId, cachPha.trim().slice(0, 2000)]);
    await t.q('delete from product_options where product_id=$1', [productId]);
    for (const g of new Set(groups)) await t.q('insert into product_options (product_id, group_id) values ($1,$2)', [productId, g]);
    await t.q('delete from recipes where product_id=$1', [productId]);
    for (const c of new Map(congThuc.map((x) => [x.id, x])).values()) await t.q(`insert into recipes (product_id, ingredient_id, qty) select $1, id, $3 from products where id=$2 and kind='nguyen_lieu'`, [productId, c.id, c.qty]);
  });
}
export type NhomMoi = { name: string; min: number; max: number; options: { id?: number | null; name: string; price: number; preset: boolean; ingredientId: number | null; ingredientQty: number }[] };
export function luuNhomTuyChon(db: Db, id: number | null, g: NhomMoi) {
  const ds = g.options.filter((o) => o.name.trim());
  if (!g.name.trim()) loi('Nhóm cần có tên.');
  if (!ds.length) loi('Nhóm cần có ít nhất một lựa chọn.');
  if (!Number.isInteger(g.min) || !Number.isInteger(g.max) || g.min < 0 || g.max < 1 || g.min > g.max) loi('Số lựa chọn tối thiểu và tối đa chưa đúng.');
  if (new Set(ds.map((o) => o.name.trim().toLowerCase())).size !== ds.length) loi('Có hai lựa chọn trùng tên.');
  if (ds.filter((o) => o.preset).length > g.max) loi('Số lựa chọn có sẵn đang nhiều hơn mức tối đa.');
  for (const o of ds) if (!Number.isInteger(o.price) || o.price < 0 || !Number.isInteger(o.ingredientQty) || o.ingredientQty < 0) loi('Giá và lượng nguyên liệu phải là số nguyên không âm.');
  return db.tx(async (t) => {
    const r = id ? await t.q<{ id: number }>('update option_groups set name=$1, min_pick=$2, max_pick=$3 where id=$4 returning id', [g.name.trim(), g.min, g.max, id]) : await t.q<{ id: number }>('insert into option_groups (name, min_pick, max_pick, sort) values ($1,$2,$3,(select coalesce(max(sort),0)+1 from option_groups)) returning id', [g.name.trim(), g.min, g.max]);
    const gid = r[0]?.id ?? loi('Không tìm thấy nhóm.');
    await t.q('delete from options where group_id=$1 and not (id = any($2::int[]))', [gid, ds.flatMap((o) => (o.id ? [o.id] : []))]);
    for (const [i, o] of ds.entries()) {
      const v = [gid, o.name.trim(), o.price, o.preset, o.ingredientId, o.ingredientId ? o.ingredientQty : 0, i];
      if (o.id) await t.q('update options set name=$2, price=$3, preset=$4, ingredient_id=$5, ingredient_qty=$6, sort=$7 where id=$8 and group_id=$1', [...v, o.id]);
      else await t.q('insert into options (group_id, name, price, preset, ingredient_id, ingredient_qty, sort) values ($1,$2,$3,$4,$5,$6,$7)', v);
    }
    return gid;
  }).catch((e) => (e?.code === '23505' ? loi('Tên nhóm hoặc lựa chọn đã có.') : Promise.reject(e)));
}

// ---------- Đơn từ website ----------
export type DonKhach = { items: { productId: number; qty: number; options?: number[]; note?: string }[]; name: string; phone: string; block: string; apartment: string; note?: string; when?: string; ifMissing?: string; payment: 'tien_mat' | 'vietqr'; voucherCode?: string; points?: number; requestId: string; token: string; app?: boolean };
async function khachCuaDon(db: Db, d: DonKhach, dangNhap: number | null) {
  const phone = chuanSdt(d.phone);
  if (!d.name.trim()) loi('Cho tiệm biết tên của bạn.');
  if (!/^0\d{9}$/.test(phone)) loi('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
  if (!d.block.trim() || !d.apartment.trim()) loi('Nhập block và số căn hộ để tiệm giao tới cửa.');
  if (dangNhap) return { id: dangNhap, phone };
  const [k] = await db.q<{ id: number }>('select id from customers where phone=$1', [phone]);
  return { id: k?.id ?? null, phone };
}
/** Khách đặt trên website hoặc app. Khách vãng lai được tích điểm theo số điện thoại; đổi điểm thì phải đăng nhập và đã được tiệm xác nhận số. */
export async function datHang(db: Db, d: DonKhach, dangNhap: number | null): Promise<number> {
  const cd = await docCaiDat(db);
  if (!cd.nhanDonWeb) loi('Tiệm đang tạm ngưng nhận đơn trên mạng. Bạn gọi tiệm giúp nhé.');
  const { id, phone } = await khachCuaDon(db, d, dangNhap);
  if (d.items.length > 60) loi('Đơn có quá nhiều dòng. Bạn tách làm hai đơn giúp tiệm.');
  if (!dangMo(cd.gioNuoc) && (await db.q(`select 1 from products where id = any($1::int[]) and kind='nuoc' limit 1`, [d.items.map((i) => i.productId)])).length) loi(`Quầy nước nhận đơn từ ${cd.gioNuoc[0]} đến ${cd.gioNuoc[1]}. Bạn bỏ món nước ra để đặt phần còn lại nhé.`);
  if (d.items.some((i) => i.qty > 99)) loi('Mỗi món đặt tối đa 99. Cần nhiều hơn thì gọi tiệm nhé.');
  if (d.points) {
    if (!dangNhap) loi('Đăng nhập để đổi điểm.');
    if (!(await db.q('select 1 from customers where id=$1 and verified', [dangNhap])).length) loi('Tiệm cần xác nhận số điện thoại của bạn trước khi đổi điểm.');
  }
  const [{ n }] = await db.q<{ n: number }>(`select count(*)::int n from orders where contact_phone=$1 and status in ('moi','dang_soan','dang_giao') and request_id is distinct from $2`, [phone, d.requestId]);
  if (n >= 5) loi('Bạn đang có 5 đơn chưa giao. Gọi tiệm nếu cần đặt thêm.');
  // Chặn phá: tiệm khoảng 200 đơn một ngày, nên 60 đơn mạng trong 10 phút chắc chắn là bất thường.
  const [{ m }] = await db.q<{ m: number }>(`select count(*)::int m from orders where channel in ('app','website') and created_at > now() - interval '10 minutes'`);
  if (m >= 60) loi('Tiệm đang nhận quá nhiều đơn cùng lúc. Bạn gọi tiệm hoặc thử lại sau ít phút nhé.');
  const noi = `${d.block.trim().toUpperCase()}-${d.apartment.trim()}`.slice(0, 30), cat = (s?: string, m = 300) => (s ?? '').trim().slice(0, m);
  const khach = id ?? (await db.q<{ id: number }>('insert into customers (name, phone, block, apartment, verified) values ($1,$2,$3,$4,false) on conflict (phone) do update set phone=excluded.phone returning id', [cat(d.name, 60), phone, cat(d.block, 10).toUpperCase(), cat(d.apartment, 15)]))[0].id;
  return taoDon(db, { channel: d.app ? 'app' : 'website', items: d.items.map(({ productId, qty, options, note }) => ({ productId, qty, options, note })), customerId: khach, delivery: true, deliverTo: noi, note: cat(d.note), payment: d.payment, voucherCode: d.voucherCode, points: d.points, requestId: d.requestId, token: d.token, contactName: cat(d.name, 60), contactPhone: phone, deliverWhen: cat(d.when, 60), ifMissing: cat(d.ifMissing, 60) }, null);
}
/** Khách tự hủy khi tiệm chưa bắt đầu soạn. */
export async function khachHuy(db: Db, token: string) {
  const [o] = await db.q<{ id: number; status: string; paid: boolean; brew: string | null }>('select id, status, paid, brew from orders where token=$1', [token]);
  if (!o) loi('Không tìm thấy đơn.');
  if (o.status !== 'moi' || o.paid || (o.brew && o.brew !== 'cho')) loi('Tiệm đã bắt đầu làm đơn này. Bạn gọi tiệm để hủy nhé.');
  await huyDon(db, o.id, 'Khách hủy trên website', null);
}

// ---------- Khách ----------
export type Khach = { name: string; phone: string; block?: string; apartment?: string; note?: string };
export const chuanSdt = (s: string) => s.replace(/[\s.\-()]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
export async function luuKhach(db: Db, id: number | null, k: Khach): Promise<number> {
  const phone = chuanSdt(k.phone);
  if (!k.name.trim()) loi('Khách cần có tên.');
  if (!/^0\d{9}$/.test(phone)) loi('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
  const v = [k.name.trim(), phone, k.block?.trim() ?? '', k.apartment?.trim() ?? '', k.note?.trim() ?? ''];
  const r = await db.q<{ id: number }>(id ? 'update customers set name=$1,phone=$2,block=$3,apartment=$4,note=$5 where id=$6 returning id' : 'insert into customers (name,phone,block,apartment,note) values ($1,$2,$3,$4,$5) returning id', id ? [...v, id] : v)
    .catch((e) => (e?.code === '23505' ? loi('Số điện thoại này đã có khách.') : Promise.reject(e)));
  return r[0]?.id ?? loi('Không tìm thấy khách.');
}
/** Khách tạo tài khoản bằng số điện thoại. Số đã có trong sổ tiệm vẫn phải chờ tiệm xác nhận, để người lạ không xem được lịch sử mua hay dùng điểm của khách. */
export function dangKyKhach(db: Db, k: { name: string; phone: string }, hash: string): Promise<number> {
  const phone = chuanSdt(k.phone), name = k.name.trim().slice(0, 60);
  if (!name) loi('Cho tiệm biết tên của bạn.');
  if (!/^0\d{9}$/.test(phone)) loi('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
  return db.tx(async (t) => {
    const [cu] = await t.q<{ id: number; password_hash: string | null }>('select id, password_hash from customers where phone=$1 for update', [phone]);
    if (cu?.password_hash) loi('Số này đã có tài khoản. Bạn đăng nhập, hoặc gọi tiệm nếu quên mật khẩu.');
    if (cu) { await t.q('update customers set password_hash=$2, verified=false where id=$1', [cu.id, hash]); return cu.id; }
    return (await t.q<{ id: number }>('insert into customers (name, phone, password_hash, verified) values ($1,$2,$3,false) returning id', [name, phone, hash]))[0].id;
  }).catch((e) => (e?.code === '23505' ? loi('Số này đã có tài khoản.') : Promise.reject(e)));
}
/** Khách quên mật khẩu: tiệm xóa mật khẩu cũ để khách tạo lại. */
export function xoaMatKhauKhach(db: Db, id: number) {
  return db.tx(async (t) => { await t.q('update customers set password_hash=null where id=$1', [id]); await t.q('delete from customer_sessions where customer_id=$1', [id]); });
}
/** Tiệm xác nhận đúng chủ số điện thoại, để tài khoản trên website được đổi điểm. */
export async function xacNhanKhach(db: Db, id: number) {
  await db.q('update customers set verified = true where id = $1', [id]);
}
export function chinhDiem(db: Db, id: number, points: number, note: string, user: number | null) {
  if (!Number.isInteger(points) || !points) loi('Nhập số điểm cộng hoặc trừ.');
  if (!note.trim()) loi('Ghi lý do chỉnh điểm.');
  return db.tx((t) => ghiDiem(t, id, points, 'dieu_chinh', null, note.trim(), user));
}
