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
  tichDiem: { bat: boolean; dongMoiDiem: number; giaTriDiem: number; doiToiThieu: number; toiDaPhanTram: number; hang: Hang[] };
};
export const MAC_DINH: CaiDat = {
  phiGiao: 5000,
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
  if (![c.phiGiao, d.dongMoiDiem, d.giaTriDiem, d.doiToiThieu, d.toiDaPhanTram].every((n) => Number.isInteger(n) && n >= 0)) loi('Các số phải là số nguyên không âm.');
  if (d.dongMoiDiem < 1) loi('Số tiền để được 1 điểm phải lớn hơn 0.');
  if (d.toiDaPhanTram > 100) loi('Điểm chỉ trả được tối đa 100% đơn.');
  if (d.hang[0]?.tu !== 0) loi('Hạng đầu tiên phải bắt đầu từ 0đ.');
  d.hang.forEach((h, i) => {
    if (!h.ten.trim() || !(h.heSo > 0)) loi('Mỗi hạng cần có tên và hệ số lớn hơn 0.');
    if (i && h.tu <= d.hang[i - 1].tu) loi('Mức chi tiêu của các hạng phải tăng dần.');
  });
  await t.q(`insert into settings (key, value) values ('tiem', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(c)]);
}
/** Tài khoản nhận chuyển khoản, dùng để tạo mã VietQR. null khi tiệm chưa nhập. */
export async function docTaiKhoan(t: Tx): Promise<TaiKhoan | null> {
  return (await t.q<{ value: TaiKhoan }>(`select value from settings where key = 'tai_khoan'`))[0]?.value ?? null;
}
export async function luuTaiKhoan(t: Tx, k: TaiKhoan) {
  if (!tenNganHang(k.bin)) loi('Chọn ngân hàng.');
  if (!/^[A-Za-z0-9]{4,19}$/.test(k.so)) loi('Số tài khoản chưa đúng.');
  if (!k.ten) loi('Nhập tên chủ tài khoản.');
  await t.q(`insert into settings (key, value) values ('tai_khoan', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(k)]);
}
export const xepHang = (chiTieu: number, hang: Hang[]) => [...hang].reverse().find((h) => chiTieu >= h.tu) ?? hang[0];

// ---------- Tồn kho ----------
type LoaiKho = 'nhap' | 'ban' | 'huy_don' | 'kiem_ke' | 'hao_hut' | 'dau_ky';
async function ghiKho(t: Tx, id: number, qty: number, kind: LoaiKho, o: { order?: number; purchase?: number; note?: string; user?: number | null } = {}) {
  const [p] = await t.q<{ stock: number }>('update products set stock = stock + $2, updated_at = now() where id = $1 returning stock', [id, qty]);
  await t.q('insert into stock_moves (product_id, qty, balance, kind, order_id, purchase_id, note, user_id) values ($1,$2,$3,$4,$5,$6,$7,$8)', [id, qty, p.stock, kind, o.order ?? null, o.purchase ?? null, o.note ?? '', o.user ?? null]);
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
export function haoHut(db: Db, id: number, qty: number, note: string, user: number | null) {
  if (!Number.isInteger(qty) || qty <= 0) loi('Số lượng phải là số nguyên lớn hơn 0.');
  if (!note.trim()) loi('Ghi lý do: hết hạn, hư, vỡ…');
  return db.tx(async (t) => {
    const p = (await khoaHang(t, [id])).get(id) ?? loi('Không tìm thấy món hàng.');
    if (p.stock < qty) loi(`${p.name} chỉ còn ${p.stock}.`);
    await ghiKho(t, id, -qty, 'hao_hut', { note, user });
  });
}

// ---------- Hàng hóa ----------
export type MonHang = {
  barcode?: string | null; name: string; unit?: string; brand?: string; categoryId?: number | null; price: number; cost?: number;
  minStock?: number; imageUrl?: string; description?: string; online?: boolean; active?: boolean;
};
function soatHang(m: MonHang) {
  if (!m.name.trim()) loi('Món hàng cần có tên.');
  for (const n of [m.price, m.cost ?? 0, m.minStock ?? 0]) if (!Number.isInteger(n) || n < 0) loi('Giá và số lượng phải là số nguyên không âm.');
  if (m.imageUrl && !/^(https:\/\/|\/)/.test(m.imageUrl)) loi('Link ảnh phải bắt đầu bằng https://');
}
const trung = (e: any): never => (e?.code === '23505' ? loi('Mã vạch này đã có ở món khác.') : (() => { throw e; })());
export async function luuHang(db: Db, id: number | null, m: MonHang, tonDau: number, user: number | null): Promise<number> {
  soatHang(m);
  if (!Number.isInteger(tonDau) || tonDau < 0) loi('Tồn đầu phải là số nguyên không âm.');
  const v = [m.barcode?.trim() || null, m.name.trim(), m.unit ?? '', m.brand ?? '', m.categoryId ?? null, m.price, m.cost ?? 0, m.minStock ?? 5, m.imageUrl ?? '', m.description ?? '', m.online ?? false, m.active ?? true];
  return db.tx(async (t) => {
    if (id) {
      const r = await t.q('update products set barcode=$1,name=$2,unit=$3,brand=$4,category_id=$5,price=$6,cost=$7,min_stock=$8,image_url=$9,description=$10,online=$11,active=$12,updated_at=now() where id=$13 returning id', [...v, id]);
      if (!r.length) loi('Không tìm thấy món hàng.');
      return id;
    }
    const [r] = await t.q<{ id: number }>('insert into products (barcode,name,unit,brand,category_id,price,cost,min_stock,image_url,description,online,active) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id', v);
    if (tonDau) await ghiKho(t, r.id, tonDau, 'dau_ky', { user });
    return r.id;
  }).catch(trung);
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
export type DongNhap = { productId: number; qty: number; cost: number };
export function luuPhieuNhap(db: Db, id: number | null, supplierId: number, items: DongNhap[], note: string, user: number | null): Promise<number> {
  if (!items.length) loi('Phiếu nhập chưa có món nào.');
  for (const i of items) if (!Number.isInteger(i.qty) || i.qty <= 0 || !Number.isInteger(i.cost) || i.cost < 0) loi('Số lượng phải lớn hơn 0 và giá nhập không âm.');
  if (new Set(items.map((i) => i.productId)).size !== items.length) loi('Một món đang bị ghi hai dòng.');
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
    for (const i of items) await t.q('insert into purchase_items (purchase_id, product_id, qty, cost) values ($1,$2,$3,$4)', [id, i.productId, i.qty, i.cost]);
    return id!;
  });
}
/** Nhận hàng: cộng tồn và tính lại giá vốn theo bình quân gia quyền. */
export function nhanHang(db: Db, id: number, user: number | null) {
  return db.tx(async (t) => {
    const [p] = await t.q<{ status: string }>('select status from purchases where id=$1 for update', [id]);
    if (p?.status !== 'nhap_tam') loi('Phiếu này đã nhận hoặc đã hủy.');
    const items = await t.q<{ product_id: number; qty: number; cost: number }>('select product_id, qty, cost from purchase_items where purchase_id=$1 order by product_id', [id]);
    const hang = await khoaHang(t, items.map((i) => i.product_id));
    for (const i of items) {
      const h = hang.get(i.product_id)!, ton = Math.max(0, h.stock);
      const von = h.cost > 0 ? Math.round((ton * h.cost + i.qty * i.cost) / (ton + i.qty)) : i.cost;
      await t.q('update products set cost=$2 where id=$1', [i.product_id, von]);
      await ghiKho(t, i.product_id, i.qty, 'nhap', { purchase: id, user });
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
export type DonMoi = { channel: 'quay' | 'dien_thoai' | 'app' | 'website'; items: { productId: number; qty: number }[]; customerId?: number | null; deliverTo?: string; note?: string; payment: 'tien_mat' | 'vietqr'; paid?: boolean; voucherCode?: string; points?: number; delivery?: boolean };
type KetQuaTinh = { subtotal: number; shippingFee: number; voucherId: number | null; voucherDiscount: number; pointsUsed: number; pointsDiscount: number; total: number; pointsEarned: number };

async function tinh(t: Tx, d: DonMoi, hang: Map<number, { price: number }>, khoa: boolean): Promise<KetQuaTinh> {
  const cd = await docCaiDat(t), td = cd.tichDiem;
  const subtotal = d.items.reduce((a, i) => a + hang.get(i.productId)!.price * i.qty, 0);
  const shippingFee = d.delivery ? cd.phiGiao : 0;
  const k = d.customerId ? (await t.q<{ points: number; spent: number }>(`select points, spent from customers where id=$1 ${khoa ? 'for update' : ''}`, [d.customerId]))[0] ?? loi('Không tìm thấy khách.') : null;
  let voucherId: number | null = null, voucherDiscount = 0;
  if (d.voucherCode?.trim()) {
    const ma = d.voucherCode.trim().toUpperCase();
    const v = (await t.q<Voucher>(`select * from vouchers where code=$1 ${khoa ? 'for update' : ''}`, [ma]))[0] ?? loi(`Không có voucher ${ma}.`);
    const dung = d.customerId ? (await t.q<{ n: number }>(`select count(*)::int n from orders where voucher_id=$1 and customer_id=$2 and status<>'huy'`, [v.id, d.customerId]))[0].n : 0;
    voucherDiscount = giamVoucher(v, subtotal, shippingFee, dung, !!k, new Date());
    voucherId = v.id;
  }
  let pointsUsed = 0, pointsDiscount = 0;
  const con = subtotal + shippingFee - voucherDiscount;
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
  return { subtotal, shippingFee, voucherId, voucherDiscount, pointsUsed, pointsDiscount, total, pointsEarned };
}
function gop(items: DonMoi['items']) {
  const m = new Map<number, number>();
  for (const i of items) {
    if (!Number.isInteger(i.qty) || i.qty <= 0) loi('Số lượng phải là số nguyên lớn hơn 0.');
    m.set(i.productId, (m.get(i.productId) ?? 0) + i.qty);
  }
  if (!m.size) loi('Đơn chưa có món nào.');
  return [...m].map(([productId, qty]) => ({ productId, qty }));
}
/** Tính thử tiền, voucher và điểm; không ghi gì. */
export async function tinhThu(db: Db, d: DonMoi) {
  const items = gop(d.items);
  const r = await db.q<{ id: number; price: number }>('select id, price from products where id = any($1::int[])', [items.map((i) => i.productId)]);
  const hang = new Map(r.map((p) => [p.id, p]));
  if (items.some((i) => !hang.has(i.productId))) loi('Có món không còn trong danh mục.');
  return tinh(db, { ...d, items }, hang, false);
}
/** Tạo đơn: trừ tồn, dùng voucher, trừ điểm trong một giao dịch. Bán tại quầy không giao thì hoàn tất luôn. */
export function taoDon(db: Db, d: DonMoi, user: number | null): Promise<number> {
  const items = gop(d.items);
  if (d.delivery && !d.deliverTo?.trim()) loi('Đơn giao cần có căn hộ.');
  return db.tx(async (t) => {
    const hang = await khoaHang(t, items.map((i) => i.productId));
    for (const i of items) {
      const h = hang.get(i.productId) ?? loi('Có món không còn trong danh mục.');
      if (!h.active) loi(`${h.name} đã ngừng bán.`);
      if (h.stock < i.qty) loi(`${h.name} chỉ còn ${h.stock}.`);
    }
    const k = await tinh(t, { ...d, items }, hang, true);
    const [o] = await t.q<{ id: number }>('insert into orders (channel, customer_id, deliver_to, note, payment, paid, subtotal, voucher_id, voucher_discount, points_used, points_discount, shipping_fee, total, points_earned, user_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id', [d.channel, d.customerId ?? null, d.deliverTo?.trim() ?? '', d.note ?? '', d.payment, d.paid ?? false, k.subtotal, k.voucherId, k.voucherDiscount, k.pointsUsed, k.pointsDiscount, k.shippingFee, k.total, k.pointsEarned, user]);
    for (const i of items) {
      const h = hang.get(i.productId)!;
      await t.q('insert into order_items (order_id, product_id, name, qty, price, cost) values ($1,$2,$3,$4,$5,$6)', [o.id, i.productId, h.name, i.qty, h.price, h.cost]);
      await ghiKho(t, i.productId, -i.qty, 'ban', { order: o.id, user });
    }
    if (k.voucherId) await t.q('update vouchers set used = used + 1 where id=$1', [k.voucherId]);
    if (k.pointsUsed) await ghiDiem(t, d.customerId!, -k.pointsUsed, 'doi', o.id, '', user);
    if (d.channel === 'quay' && !d.delivery) await hoanTat(t, o.id, user);
    return o.id;
  });
}
async function ghiDiem(t: Tx, customer: number, points: number, kind: string, order: number | null, note: string, user: number | null) {
  const r = await t.q<{ points: number }>('update customers set points = points + $2 where id=$1 and points + $2 >= 0 returning points', [customer, points]);
  if (!r.length) loi('Khách không đủ điểm.');
  await t.q('insert into point_moves (customer_id, points, balance, kind, order_id, note, user_id) values ($1,$2,$3,$4,$5,$6,$7)', [customer, points, r[0].points, kind, order, note, user]);
}
async function hoanTat(t: Tx, id: number, user: number | null) {
  const [o] = await t.q<{ customer_id: number | null; total: number; points_earned: number }>(`update orders set status='hoan_tat', paid=true, done_at=now() where id=$1 returning customer_id, total, points_earned`, [id]);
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
export async function xacNhanTien(db: Db, id: number) {
  const r = await db.q(`update orders set paid=true where id=$1 and status<>'huy' returning id`, [id]);
  if (!r.length) loi('Đơn này đã hủy.');
}
/** Hủy đơn: trả hàng vào kho, trả lượt voucher, trả điểm đã đổi và thu lại điểm đã tích. */
export function huyDon(db: Db, id: number, lyDo: string, user: number | null) {
  if (!lyDo.trim()) loi('Ghi lý do hủy đơn.');
  return db.tx(async (t) => {
    const [o] = await t.q('select * from orders where id=$1 for update', [id]);
    if (!o) loi('Không tìm thấy đơn.');
    if (o.status === 'huy') loi('Đơn này đã hủy rồi.');
    const items = await t.q<{ product_id: number; qty: number }>('select product_id, qty from order_items where order_id=$1 order by product_id', [id]);
    await khoaHang(t, items.map((i) => i.product_id));
    for (const i of items) await ghiKho(t, i.product_id, i.qty, 'huy_don', { order: id, user });
    if (o.voucher_id) await t.q('update vouchers set used = greatest(0, used - 1) where id=$1', [o.voucher_id]);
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
    await t.q(`update orders set status='huy', cancelled_at=now(), cancel_reason=$2 where id=$1`, [id, lyDo.trim()]);
  });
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
export function chinhDiem(db: Db, id: number, points: number, note: string, user: number | null) {
  if (!Number.isInteger(points) || !points) loi('Nhập số điểm cộng hoặc trừ.');
  if (!note.trim()) loi('Ghi lý do chỉnh điểm.');
  return db.tx((t) => ghiDiem(t, id, points, 'dieu_chinh', null, note.trim(), user));
}
