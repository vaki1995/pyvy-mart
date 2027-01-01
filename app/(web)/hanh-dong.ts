'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { chay, moi, s, type KQ } from '@/lib/hanh-dong';
import { dongPhienKhach, khachWeb, moPhienKhach } from '@/lib/khach-phien';
import { bam, dung } from '@/lib/mat-khau';
import * as nv from '@/lib/nghiep-vu';
import { dsMon, theoId, type MonWeb } from '@/lib/web';

export type DongGui = { id: number; qty: number; options: number[]; note: string };
export type XemGio = { mon: MonWeb[]; tinh: { subtotal: number; shippingFee: number; voucherDiscount: number; pointsDiscount: number; total: number; pointsEarned: number } | null; loi: string };
const sach = (ds: unknown): DongGui[] => (Array.isArray(ds) ? ds.slice(0, 60) : []).map((i) => ({ id: Number(i?.id) || 0, qty: Math.min(99, Math.max(1, Math.floor(Number(i?.qty)) || 1)), options: Array.isArray(i?.options) ? i.options.slice(0, 40).map(Number).filter(Number.isInteger) : [], note: String(i?.note ?? '').slice(0, 200) })).filter((i) => i.id);
/** Giá, số còn và tổng tiền mới nhất cho giỏ trên máy khách. Chỉ tính các dòng còn bán. */
export async function xemGio(ds: DongGui[], o: { ma: string; diem: number }): Promise<XemGio> {
  const g = sach(ds), mon = await theoId([...new Set(g.map((i) => i.id))]), con = g.filter((i) => mon.some((m) => m.id === i.id));
  if (!con.length) return { mon, tinh: null, loi: '' };
  const db = await getDb(), k = await khachWeb(), don = (ma: string, diem: number): nv.DonMoi => ({ channel: 'website', delivery: true, deliverTo: '-', payment: 'tien_mat', customerId: k?.id, voucherCode: ma, points: diem || undefined, items: con.map((i) => ({ productId: i.id, qty: i.qty, options: i.options })) });
  const gon = (t: Awaited<ReturnType<typeof nv.tinhThu>>) => ({ subtotal: t.subtotal, shippingFee: t.shippingFee, voucherDiscount: t.voucherDiscount, pointsDiscount: t.pointsDiscount, total: t.total, pointsEarned: k?.verified ? t.pointsEarned : 0 });
  const ma = String(o?.ma ?? '').slice(0, 30), diem = k?.verified ? Math.max(0, Math.floor(Number(o?.diem)) || 0) : 0;
  try { return { mon, tinh: gon(await nv.tinhThu(db, don(ma, diem))), loi: '' }; } catch (e) {
    if (!(e instanceof nv.LoiNghiepVu)) throw e;
    const loi = !k && e.message.includes('chọn khách') ? 'Voucher này cần đăng nhập để dùng.' : e.message.replace('Khách chỉ có', 'Bạn chỉ có').replace('Khách đã dùng', 'Bạn đã dùng');
    try { return { mon, tinh: gon(await nv.tinhThu(db, don('', 0))), loi }; } catch (e2) { if (e2 instanceof nv.LoiNghiepVu) return { mon, tinh: null, loi: e2.message }; throw e2; }
  }
}
export type DatHang = { items: DongGui[]; name: string; phone: string; block: string; apartment: string; note: string; when: string; ifMissing: string; payment: 'tien_mat' | 'vietqr'; ma: string; diem: number; requestId: string; app: boolean };
export async function datHang(d: DatHang): Promise<KQ & { token?: string }> {
  let token = '';
  const r = await chay(async () => {
    if (!/^[a-z0-9]{32}$/i.test(String(d.requestId))) throw new nv.LoiNghiepVu('Tải lại trang rồi thử lại.');
    const db = await getDb(), k = await khachWeb(), t = (x: unknown) => String(x ?? '').slice(0, 300);
    if (d.payment === 'vietqr' && !(await nv.docTaiKhoan(db))) throw new nv.LoiNghiepVu('Tiệm chưa nhận chuyển khoản trên website. Bạn chọn tiền mặt nhé.');
    const id = await nv.datHang(db, { items: sach(d.items).map(({ id, ...i }) => ({ productId: id, ...i })), name: t(d.name), phone: t(d.phone), block: t(d.block), apartment: t(d.apartment), note: t(d.note), when: t(d.when), ifMissing: t(d.ifMissing), payment: d.payment === 'vietqr' ? 'vietqr' : 'tien_mat', voucherCode: t(d.ma).slice(0, 30), points: Math.max(0, Math.floor(Number(d.diem)) || 0) || undefined, requestId: d.requestId, token: randomBytes(18).toString('base64url'), app: !!d.app }, k?.id ?? null);
    token = (await db.q<{ token: string }>('select token from orders where id=$1', [id]))[0].token;
    if (k?.verified && !k.block) await db.q(`update customers set block=$2, apartment=$3 where id=$1 and block=''`, [k.id, t(d.block).trim().toUpperCase().slice(0, 10), t(d.apartment).trim().slice(0, 15)]);
    moi();
  });
  return { ...r, token };
}
export async function khachHuy(token: string, _: KQ) { return chay(async () => { await nv.khachHuy(await getDb(), String(token)); moi(); return 'Đã hủy đơn.'; }); }
export async function dangKy(_: KQ, f: FormData): Promise<KQ> {
  const r = await chay(async () => {
    const mk = String(f.get('password') ?? '');
    if (mk.length < 8 || mk.length > 200) throw new nv.LoiNghiepVu('Mật khẩu cần ít nhất 8 ký tự.');
    await moPhienKhach(await nv.dangKyKhach(await getDb(), { name: s(f, 'name'), phone: s(f, 'phone') }, await bam(mk)));
  });
  if (r.loi) return r;
  redirect('/tai-khoan');
}
export async function dangNhapKhach(_: KQ, f: FormData): Promise<KQ> {
  const r = await chay(async () => {
    const db = await getDb(), sdt = nv.chuanSdt(s(f, 'phone')).slice(0, 15), khoa = `khach:${sdt}`;
    if ((await db.q('select 1 from login_attempts where username=$1 and locked_until > now()', [khoa])).length) throw new nv.LoiNghiepVu('Sai quá nhiều lần. Thử lại sau 10 phút.');
    const [k] = await db.q<{ id: number; password_hash: string | null }>('select id, password_hash from customers where phone=$1', [sdt]);
    const ok = await dung(String(f.get('password') ?? '').slice(0, 200), k?.password_hash ?? `${'00'.repeat(16)}:${'00'.repeat(32)}`);
    if (!k?.password_hash || !ok) {
      await db.q(`insert into login_attempts (username, failed) values ($1, 1) on conflict (username) do update set failed = case when login_attempts.failed >= 5 then 1 else login_attempts.failed + 1 end, locked_until = case when login_attempts.failed + 1 = 5 then now() + interval '10 minutes' else null end`, [khoa]);
      throw new nv.LoiNghiepVu('Sai số điện thoại hoặc mật khẩu.');
    }
    await db.q('delete from login_attempts where username=$1', [khoa]);
    await moPhienKhach(k.id);
  });
  if (r.loi) return r;
  redirect('/tai-khoan');
}
export async function dangXuatKhach() { await dongPhienKhach(); redirect('/tai-khoan'); }
/** Gợi ý khi khách đang gõ ô tìm. */
export async function goiY(q: string): Promise<{ id: number; name: string; price: number; anh: string; kind: string }[]> {
  const k = String(q ?? '').trim().slice(0, 60);
  return k.length < 2 ? [] : (await dsMon({ q: k, kind: null, moi: 7 })).ds.map((m) => ({ id: m.id, name: m.name, price: m.price, anh: m.image_url, kind: m.kind }));
}
