import 'server-only';
import { getDb } from './db';
import { soatMau, THONG_TIN, type DonIn, type MauIn, type ThongTin } from './hoa-don';
import { docTaiKhoan } from './nghiep-vu';
import { TRA } from './nhan';

export async function docThongTin(): Promise<ThongTin> {
  const r = await (await getDb()).q<{ value: Partial<ThongTin> }>(`select value from settings where key='thong_tin'`);
  return { ...THONG_TIN, ...r[0]?.value };
}
export async function docMauIn(): Promise<MauIn> {
  return soatMau((await (await getDb()).q(`select value from settings where key='mau_in'`))[0]?.value);
}
// Mức đường, đá bình thường thì không in cho đỡ rối; chỉ in chỗ khách đổi.
const phu = (i: { options: { ten: string }[]; note: string }) => [i.options.filter((x) => !x.ten.endsWith('bình thường')).map((x) => x.ten).join(', '), i.note].filter(Boolean).join('. ');
const gio = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export async function docDonIn(id: number) {
  const db = await getDb();
  const [o] = await db.q('select o.*, k.name khach, k.phone, k.points, u.name nguoi from orders o left join customers k on k.id=o.customer_id left join users u on u.id=o.user_id where o.id=$1', [id]);
  if (!o) return null;
  const mon = await db.q('select id, name, price, list_price, qty, options, note, kind from order_items where order_id=$1 order by id', [id]);
  const don: DonIn = {
    id, luc: gio.format(new Date(o.created_at)), khach: o.contact_name || o.khach || '', sdt: o.contact_phone || o.phone || '', thuNgan: o.nguoi ?? '', giaoToi: o.deliver_to, ghiChu: [o.note, o.deliver_when && `Giao ${o.deliver_when.toLowerCase()}`, o.if_missing && `Hết món thì ${o.if_missing.toLowerCase()}`].filter(Boolean).join('. '),
    mon: mon.map((i) => ({ ten: i.name, phu: phu(i as any), gia: i.price, giaGoc: i.list_price ?? i.price, sl: i.qty })),
    tienHang: o.subtotal, chietKhau: o.discount, phuThu: o.surcharge, phiGiao: o.shipping_fee, voucher: o.voucher_discount, diem: o.points_discount, tong: o.total, doi: o.return_credit, khachDua: o.payment === 'tien_mat' && o.paid ? o.cash_given : null, cachTra: TRA[o.payment], daThu: o.paid, diemCong: o.status === 'huy' ? 0 : o.points_earned, diemCon: o.customer_id ? o.points : null, canQr: !o.paid && o.status !== 'huy' && o.payment === 'vietqr',
  };
  return { don, o, mon: mon.map((i) => ({ ...i, phu: phu(i as any) })), tk: await docTaiKhoan(db) };
}
