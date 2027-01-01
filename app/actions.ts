'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { bam, dung } from '@/lib/mat-khau';
import * as nv from '@/lib/nghiep-vu';
import { canChuTiem, canDangNhap, dongPhien, moPhien } from '@/lib/phien';
import { luuAnh } from '@/lib/kho-anh';
import { coMayChu } from '@/lib/moi-truong';
import { cumTu, docBang, tuKhoa, xepTim, xepViTri } from '@/lib/doc-bang';

export type KQ = { loi?: string; ok?: string };
const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
/** "12.000đ" → 12000. Ô trống → null. */
const soN = (f: FormData, k: string) => { const t = s(f, k).replace(/[.\s,đ]/g, ''); if (!t) return null; const n = Number(t); if (!Number.isInteger(n)) throw new nv.LoiNghiepVu('Có ô số chưa đúng.'); return n; };
const ngayVN = (t: string, cuoi = false) => (t ? new Date(`${t}T${cuoi ? '23:59:59' : '00:00:00'}+07:00`) : null);
async function chay(fn: () => Promise<string | void>): Promise<KQ> {
  try { return { ok: (await fn()) || 'Đã lưu.' }; } catch (e) { if (e instanceof nv.LoiNghiepVu) return { loi: e.message }; throw e; }
}
const moi = () => revalidatePath('/', 'layout');

// Tài khoản
function soatTaiKhoan(name: string, username: string, mk: string) {
  if (!name) throw new nv.LoiNghiepVu('Nhập tên.');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new nv.LoiNghiepVu('Tên đăng nhập gồm 3 đến 30 chữ thường không dấu hoặc số.');
  if (mk.length < 8) throw new nv.LoiNghiepVu('Mật khẩu cần ít nhất 8 ký tự.');
}
export async function thietLap(_: KQ, f: FormData): Promise<KQ> {
  const r = await chay(async () => {
    const name = s(f, 'name'), username = s(f, 'username').toLowerCase(), mk = String(f.get('password') ?? '');
    if (coMayChu() && (!process.env.SETUP_KEY || s(f, 'key') !== process.env.SETUP_KEY)) throw new nv.LoiNghiepVu('Mã thiết lập chưa đúng.');
    soatTaiKhoan(name, username, mk);
    const h = await bam(mk);
    const u = await (await getDb()).q<{ id: number }>(`insert into users (name, username, password_hash, role) select $1,$2,$3,'owner' where not exists (select 1 from users) returning id`, [name, username, h]);
    if (!u.length) throw new nv.LoiNghiepVu('Tiệm đã có tài khoản chủ.');
    await moPhien(u[0].id);
  });
  if (r.loi) return r;
  redirect('/');
}
export async function dangNhap(_: KQ, f: FormData): Promise<KQ> {
  const r = await chay(async () => {
    const db = await getDb(), username = s(f, 'username').toLowerCase().slice(0, 30);
    const [k] = await db.q(`select 1 from login_attempts where username=$1 and locked_until > now()`, [username]);
    if (k) throw new nv.LoiNghiepVu('Sai quá nhiều lần. Thử lại sau 10 phút.');
    const [u] = await db.q<{ id: number; password_hash: string }>('select id, password_hash from users where username=$1 and active', [username]);
    const ok = await dung(String(f.get('password') ?? ''), u?.password_hash ?? `${'00'.repeat(16)}:${'00'.repeat(32)}`);
    if (!u || !ok) {
      await db.q(`insert into login_attempts (username, failed) values ($1, 1) on conflict (username) do update set failed = case when login_attempts.failed >= 5 then 1 else login_attempts.failed + 1 end, locked_until = case when login_attempts.failed + 1 = 5 then now() + interval '10 minutes' else null end`, [username]);
      throw new nv.LoiNghiepVu('Sai tên đăng nhập hoặc mật khẩu.');
    }
    await db.q('delete from login_attempts where username=$1', [username]);
    await moPhien(u.id);
  });
  if (r.loi) return r;
  redirect('/');
}
export async function dangXuat() { await dongPhien(); redirect('/dang-nhap'); }
export async function themNhanVien(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    const name = s(f, 'name'), username = s(f, 'username').toLowerCase(), mk = String(f.get('password') ?? '');
    soatTaiKhoan(name, username, mk);
    const r = await (await getDb()).q(`insert into users (name, username, password_hash, role) values ($1,$2,$3,'staff') on conflict (username) do nothing returning id`, [name, username, await bam(mk)]);
    if (!r.length) throw new nv.LoiNghiepVu('Tên đăng nhập này đã có.');
    moi();
    return `Đã thêm ${name}.`;
  });
}
export async function batTatNhanVien(f: FormData) {
  await canChuTiem();
  const db = await getDb(), id = Number(f.get('id'));
  await db.q(`update users set active = not active where id=$1 and role='staff'`, [id]);
  await db.q('delete from sessions where user_id=$1 and exists (select 1 from users where id=$1 and not active)', [id]);
  moi();
}

// Hàng hóa và kho
export async function luuHang(id: number | null, _: KQ, f: FormData): Promise<KQ> {
  let moiId = id;
  const r = await chay(async () => {
    const u = await canChuTiem(), db = await getDb();
    let cat = Number(s(f, 'category')) || null;
    const ten = s(f, 'categoryNew');
    if (ten) cat = (await db.q<{ id: number }>('insert into categories (name) values ($1) on conflict (name) do update set name=excluded.name returning id', [ten]))[0].id;
    const anh = f.get('image'), imageUrl = anh instanceof File && anh.size ? await luuAnh(anh) : s(f, 'imageUrl');
    moiId = await nv.luuHang(db, id, { barcode: s(f, 'barcode'), name: s(f, 'name'), unit: s(f, 'unit'), brand: s(f, 'brand'), categoryId: cat, price: soN(f, 'price') ?? 0, cost: soN(f, 'cost') ?? 0, minStock: soN(f, 'minStock') ?? 0, imageUrl, description: s(f, 'description'), online: f.has('online'), active: f.has('active') }, soN(f, 'stock') ?? 0, u.id);
    moi();
  });
  if (!r.loi && !id) redirect(`/hang-hoa/${moiId}`);
  return r;
}
export async function kiemKe(id: number, _: KQ, f: FormData) {
  return chay(async () => {
    const u = await canDangNhap(), n = soN(f, 'qty');
    if (n === null) throw new nv.LoiNghiepVu('Nhập số đếm được.');
    const lech = await nv.kiemKe(await getDb(), id, n, s(f, 'note'), u.id);
    moi();
    return lech ? `Đã chỉnh ${lech > 0 ? '+' : ''}${lech}.` : 'Số đếm khớp với hệ thống.';
  });
}
export async function haoHut(id: number, _: KQ, f: FormData) {
  return chay(async () => { const u = await canDangNhap(); await nv.haoHut(await getDb(), id, soN(f, 'qty') ?? 0, s(f, 'note'), u.id); moi(); return 'Đã trừ kho.'; });
}
export async function nhapFile(_: KQ, f: FormData) {
  return chay(async () => {
    const u = await canChuTiem(), file = f.get('file');
    if (!(file instanceof File) || !file.size) throw new nv.LoiNghiepVu('Chọn một file trước.');
    const ds = docBang(file.name, await file.text());
    const r = await nv.nhapDanhMuc(await getDb(), s(f, 'source') || 'file', ds, u.id);
    moi();
    return `Thêm ${r.them} món, cập nhật ${r.capNhat} món${r.boQua.length ? `, bỏ qua ${r.boQua.length} dòng thiếu tên hoặc giá: ${r.boQua.slice(0, 5).join(', ')}` : ''}.`;
  });
}

// Nhập hàng
export async function luuPhieuNhap(id: number | null, d: { supplierId: number | null; supplierName: string; items: nv.DongNhap[]; note: string }, nhanLuon: boolean): Promise<KQ> {
  let pid = id;
  const r = await chay(async () => {
    const u = await canChuTiem(), db = await getDb();
    let sup = d.supplierId;
    if (d.supplierName.trim()) sup = (await db.q<{ id: number }>('insert into suppliers (name) values ($1) on conflict (name) do update set name=excluded.name returning id', [d.supplierName.trim()]))[0].id;
    if (!sup) throw new nv.LoiNghiepVu('Chọn hoặc nhập tên nhà cung cấp.');
    pid = await nv.luuPhieuNhap(db, id, sup, d.items, d.note, u.id);
    if (nhanLuon) await nv.nhanHang(db, pid, u.id);
    moi();
  });
  if (r.loi) return r;
  redirect(`/nhap-hang/${pid}`);
}
export async function huyPhieuNhap(id: number, _: KQ) { return chay(async () => { await canChuTiem(); await nv.huyPhieuNhap(await getDb(), id); moi(); return 'Đã hủy phiếu.'; }); }
export async function traNcc(id: number, _: KQ, f: FormData) { return chay(async () => { await canChuTiem(); await nv.traNhaCungCap(await getDb(), id, soN(f, 'amount') ?? 0); moi(); return 'Đã ghi tiền trả.'; }); }

// Đơn hàng
export async function timHang(q: string) {
  await canDangNhap();
  const k = q.trim().slice(0, 80);
  return (await getDb()).q<{ id: number; name: string; unit: string; price: number; cost: number; stock: number; image_url: string; barcode: string | null }>(
    `select id, name, unit, price, case when $3 then cost else 0 end cost, stock, image_url, barcode from products where active and (barcode = $1 or ($1 <> '' and name_search like all ($2::text[]))) order by (barcode = $1) desc nulls last, ${xepTim(4)}, (stock > 0) desc, ${xepViTri(4)}, name limit 12`, [k, tuKhoa(k), (await canDangNhap()).role === 'owner', cumTu(k)]);
}
export async function timKhach(q: string) {
  await canDangNhap();
  const k = q.trim().slice(0, 60);
  if (k.length < 2) return [];
  return (await getDb()).q<{ id: number; name: string; phone: string; block: string; apartment: string; points: number }>(`select id, name, phone, block, apartment, points from customers where strpos(phone, $1) > 0 or strpos(lower(name), lower($1)) > 0 or strpos(lower(block || '-' || apartment), lower($1)) > 0 order by name limit 8`, [k]);
}
export async function tinhThu(d: nv.DonMoi): Promise<{ loi: string } | Awaited<ReturnType<typeof nv.tinhThu>>> {
  await canDangNhap();
  try { return await nv.tinhThu(await getDb(), d); } catch (e) { if (e instanceof nv.LoiNghiepVu) return { loi: e.message }; throw e; }
}
export async function taoDon(d: nv.DonMoi): Promise<KQ & { id?: number }> {
  let id = 0;
  const r = await chay(async () => { const u = await canDangNhap(); id = await nv.taoDon(await getDb(), { ...d, channel: d.channel === 'quay' ? 'quay' : 'dien_thoai' }, u.id); moi(); return `Đã tạo đơn ${id}.`; });
  return r.loi ? r : { ...r, id };
}
export async function chuyenBuoc(id: number, tu: string, _: KQ) { return chay(async () => { const u = await canDangNhap(); await nv.chuyenBuoc(await getDb(), id, tu, u.id); moi(); return 'Đã chuyển bước.'; }); }
export async function xacNhanTien(id: number, _: KQ) { return chay(async () => { await canDangNhap(); await nv.xacNhanTien(await getDb(), id); moi(); return 'Đã ghi nhận tiền.'; }); }
export async function huyDon(id: number, _: KQ, f: FormData) { return chay(async () => { const u = await canDangNhap(); await nv.huyDon(await getDb(), id, s(f, 'reason'), u.id); moi(); return 'Đã hủy đơn, hàng và điểm đã trả lại.'; }); }

// Khách, điểm, voucher, cài đặt
export async function luuKhach(id: number | null, _: KQ, f: FormData): Promise<KQ> {
  let kid = id;
  const r = await chay(async () => { await canDangNhap(); kid = await nv.luuKhach(await getDb(), id, { name: s(f, 'name'), phone: s(f, 'phone'), block: s(f, 'block'), apartment: s(f, 'apartment'), note: s(f, 'note') }); moi(); });
  if (!r.loi && !id) redirect(`/khach/${kid}`);
  return r;
}
export async function chinhDiem(id: number, _: KQ, f: FormData) { return chay(async () => { const u = await canChuTiem(); await nv.chinhDiem(await getDb(), id, soN(f, 'points') ?? 0, s(f, 'note'), u.id); moi(); return 'Đã chỉnh điểm.'; }); }
export async function taoVoucher(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    const kind = s(f, 'kind') as nv.Voucher['kind'];
    await nv.taoVoucher(await getDb(), { code: s(f, 'code'), name: s(f, 'name'), kind, value: kind === 'phi_giao' ? 0 : soN(f, 'value') ?? 0, maxDiscount: kind === 'phan_tram' ? soN(f, 'maxDiscount') : null, minOrder: soN(f, 'minOrder') ?? 0, startsAt: ngayVN(s(f, 'starts')) ?? new Date(), endsAt: ngayVN(s(f, 'ends'), true), usageLimit: soN(f, 'usageLimit'), perCustomer: soN(f, 'perCustomer') });
    moi();
    return 'Đã tạo voucher.';
  });
}
export async function batTatVoucher(f: FormData) { await canChuTiem(); await (await getDb()).q('update vouchers set active = not active where id=$1', [Number(f.get('id'))]); moi(); }
export async function luuTaiKhoan(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    await nv.luuTaiKhoan(await getDb(), { bin: s(f, 'bin'), so: s(f, 'so').replace(/[\s.]/g, ''), ten: s(f, 'ten') });
    moi();
  });
}
export async function luuCaiDat(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    const db = await getDb();
    const hang = [0, 1, 2].map((i) => ({ ten: s(f, `ten${i}`), tu: soN(f, `tu${i}`) ?? 0, heSo: Number(s(f, `heSo${i}`).replace(',', '.')) }));
    await nv.luuCaiDat(db, { phiGiao: soN(f, 'phiGiao') ?? 0, tichDiem: { bat: f.has('bat'), dongMoiDiem: soN(f, 'dongMoiDiem') ?? 0, giaTriDiem: soN(f, 'giaTriDiem') ?? 0, doiToiThieu: soN(f, 'doiToiThieu') ?? 0, toiDaPhanTram: soN(f, 'toiDaPhanTram') ?? 0, hang } });
    moi();
  });
}
