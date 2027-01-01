'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { so as soDep } from '@/lib/nhan';
import { getDb } from '@/lib/db';
import { bam, dung } from '@/lib/mat-khau';
import * as nv from '@/lib/nghiep-vu';
import { soatMau, type ThongTin } from '@/lib/hoa-don';
import { canChuTiem, canDangNhap, dongPhien, moPhien } from '@/lib/phien';
import { chay, moi, s, soN, type KQ } from '@/lib/hanh-dong';
import { luuAnh } from '@/lib/kho-anh';
import { soatTrangChu } from '@/lib/trang-chu';
import { coMayChu } from '@/lib/moi-truong';
import { cumTu, docBang, tuKhoa, xepTim, xepViTri } from '@/lib/doc-bang';

const ngayVN = (t: string, cuoi = false) => (t ? new Date(`${t}T${cuoi ? '23:59:59' : '00:00:00'}+07:00`) : null);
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
  redirect('/quan-ly');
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
  redirect('/quan-ly');
}
export async function dangXuat() { await dongPhien(); redirect('/quan-ly/dang-nhap'); }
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
    moiId = await nv.luuHang(db, id, { barcode: s(f, 'barcode'), name: s(f, 'name'), unit: s(f, 'unit'), brand: s(f, 'brand'), categoryId: cat, price: soN(f, 'price') ?? 0, cost: soN(f, 'cost') ?? 0, minStock: soN(f, 'minStock') ?? 0, imageUrl, description: s(f, 'description'), online: f.has('online'), active: f.has('active'), kind: ['nuoc', 'nguyen_lieu'].includes(s(f, 'kind')) ? (s(f, 'kind') as nv.Loai) : 'hang', ...(f.has('subgroup') ? { subgroup: s(f, 'subgroup') } : {}) }, soN(f, 'stock') ?? 0, u.id);
    moi();
  });
  if (!r.loi && !id) redirect(`/quan-ly/${['nuoc', 'nguyen_lieu'].includes(s(f, 'kind')) ? 'do-uong' : 'hang-hoa'}/${moiId}`);
  return r;
}
export async function datKhuyenMai(id: number | null, _: KQ, f: FormData): Promise<KQ> {
  return chay(async () => {
    await canChuTiem();
    const pid = id ?? Number(s(f, 'id')), gia = soN(f, 'gia');
    if (!pid) throw new nv.LoiNghiepVu('Chọn món trước.');
    if (gia === null) throw new nv.LoiNghiepVu('Nhập giá khuyến mãi.');
    await nv.datKhuyenMai(await getDb(), pid, gia, ngayVN(s(f, 'tu')), ngayVN(s(f, 'den'), true));
    moi();
    return 'Đã đặt giá khuyến mãi.';
  });
}
export async function boKhuyenMai(id: number, _: KQ) { return chay(async () => { await canChuTiem(); await nv.datKhuyenMai(await getDb(), id, null, null, null); moi(); return 'Đã bỏ khuyến mãi.'; }); }
// Tồn tạm để website hiện đủ hàng
export async function datTonTam(_: KQ, f: FormData) { return chay(async () => { const u = await canChuTiem(), r = await nv.datTonTam(await getDb(), soN(f, 'so') ?? 0, u.id); moi(); return r.mon || r.web ? `Đã đặt tồn cho ${soDep(r.mon)} món, bật thêm ${soDep(r.web)} món lên web.` : 'Mọi món đều đã có hàng và đang hiện.'; }); }
export async function boTonTam(_: KQ) { return chay(async () => { const u = await canChuTiem(), n = await nv.boTonTam(await getDb(), u.id); moi(); return `Đã bỏ tồn tạm của ${soDep(n)} món.`; }); }
// Trang chủ website
export async function luuTrangChu(t: unknown) { return chay(async () => { await canChuTiem(); await nv.ghiCaiDat(await getDb(), 'trang_chu', soatTrangChu(t)); moi(); return 'Đã lưu trang chủ.'; }); }
export async function taiAnh(f: FormData): Promise<{ loi: string } | { anh: string }> {
  let anh = '';
  const r = await chay(async () => { await canChuTiem(); const x = f.get('anh'); if (!(x instanceof File) || !x.size) throw new nv.LoiNghiepVu('Chọn một ảnh trước.'); anh = await luuAnh(x); });
  return r.loi ? { loi: r.loi } : { anh };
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
  return chay(async () => { const u = await canDangNhap(); await nv.haoHut(await getDb(), id, soN(f, 'qty') ?? 0, s(f, 'note'), u.id, Number(s(f, 'lot')) || undefined); moi(); return 'Đã trừ kho.'; });
}
export async function ghiHan(id: number, _: KQ, f: FormData) { return chay(async () => { await canDangNhap(); await nv.ghiHan(await getDb(), id, soN(f, 'qty') ?? 0, s(f, 'han')); moi(); return 'Đã ghi hạn dùng.'; }); }
export async function suaHan(lot: number, _: KQ, f: FormData) { return chay(async () => { await canDangNhap(); await nv.suaHan(await getDb(), lot, s(f, 'han')); moi(); return 'Đã sửa hạn dùng.'; }); }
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
  redirect(`/quan-ly/nhap-hang/${pid}`);
}
export async function huyPhieuNhap(id: number, _: KQ) { return chay(async () => { await canChuTiem(); await nv.huyPhieuNhap(await getDb(), id); moi(); return 'Đã hủy phiếu.'; }); }
export async function traNcc(id: number, _: KQ, f: FormData) { return chay(async () => { await canChuTiem(); await nv.traNhaCungCap(await getDb(), id, soN(f, 'amount') ?? 0); moi(); return 'Đã ghi tiền trả.'; }); }

// Đơn hàng
const COT_MON = `p.id, p.name, p.unit, ${nv.GIA_BAN} price, p.price goc, p.stock, p.image_url, p.barcode, p.kind, c.name nhom, (select to_char(min(l.expires_on),'YYYY-MM-DD') from lots l where l.product_id=p.id and l.qty > 0) han`;
export type MonTim = { id: number; name: string; unit: string; price: number; goc: number; cost: number; stock: number; image_url: string; barcode: string | null; kind: nv.Loai; nhom: string | null; han: string | null; tuyChon: nv.NhomTuyChon[] };
async function kemTuyChon(r: MonTim[]) {
  const nuoc = r.filter((m) => m.kind === 'nuoc').map((m) => m.id), tc = nuoc.length ? await nv.docTuyChon(await getDb(), nuoc) : null;
  return r.map((m) => ({ ...m, tuyChon: tc?.get(m.id) ?? [] }));
}
/** loai 'ban' tìm hàng và nước để bán; 'nhap' tìm hàng và nguyên liệu để nhập kho. */
export async function timHang(q: string, loai: 'ban' | 'nhap' = 'ban'): Promise<MonTim[]> {
  const chu = (await canDangNhap()).role === 'owner', k = q.trim().slice(0, 80);
  return kemTuyChon(await (await getDb()).q<MonTim>(
    `select ${COT_MON}, case when $3 then p.cost else 0 end cost from products p left join categories c on c.id=p.category_id where p.active and p.kind <> $5 and (p.barcode = $1 or ($1 <> '' and p.name_search like all ($2::text[]))) order by (p.barcode = $1) desc nulls last, ${xepTim(4, 'p.name_search')}, (p.stock > 0 or p.kind = 'nuoc') desc, ${xepViTri(4, 'p.name_search')}, p.name limit 12`, [k, tuKhoa(k), chu, cumTu(k), loai === 'ban' ? 'nguyen_lieu' : 'nuoc']));
}
/** Các ô bấm nhanh ở quầy. Không chọn nhóm thì hàng bán chạy 30 ngày lên trước. */
export async function layO(khu: 'hang' | 'nuoc', nhom: number | null): Promise<MonTim[]> {
  const chu = (await canDangNhap()).role === 'owner';
  return kemTuyChon(await (await getDb()).q<MonTim>(
    `select ${COT_MON}, case when $3 then p.cost else 0 end cost from products p left join categories c on c.id=p.category_id left join (select i.product_id, sum(i.qty) n from order_items i join orders o on o.id=i.order_id where o.created_at > now() - interval '30 days' and o.status<>'huy' group by 1) b on b.product_id=p.id where p.active and p.kind=$1 and ($2::int is null or p.category_id=$2) order by case when $1='nuoc' then c.sort end, case when $1='nuoc' then p.sort end, b.n desc nulls last, (p.stock > 0) desc, p.name limit 60`, [khu, nhom, chu]));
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
  const r = await chay(async () => {
    const u = await canDangNhap(), db = await getDb();
    if (u.role !== 'owner' && (d.discount || d.items.some((i) => i.price !== undefined)) && !(await nv.docCaiDat(db)).nvGiamGia) throw new nv.LoiNghiepVu('Sửa giá và chiết khấu cần tài khoản chủ tiệm.');
    const { channel, items, customerId, deliverTo, note, payment, voucherCode, points, delivery, discount, discountNote, surcharge, surchargeNote, returnId, cashGiven, requestId } = d;
    id = await nv.taoDon(db, { channel: channel === 'quay' ? 'quay' : 'dien_thoai', items, customerId, deliverTo, note, payment, voucherCode, points, delivery, discount, discountNote, surcharge, surchargeNote, returnId, cashGiven, requestId }, u.id);
    moi();
    return `Đã tạo đơn ${id}.`;
  });
  return r.loi ? r : { ...r, id };
}
/** Thêm khách ngay tại quầy, trả về khách để gắn vào đơn. */
export async function themKhachNhanh(k: { name: string; phone: string; block: string; apartment: string }): Promise<{ loi: string } | { khach: Awaited<ReturnType<typeof timKhach>>[number] }> {
  await canDangNhap();
  try {
    const db = await getDb(), id = await nv.luuKhach(db, null, { ...k, block: k.block.toUpperCase() });
    return { khach: (await db.q('select id, name, phone, block, apartment, points from customers where id=$1', [id]))[0] as any };
  } catch (e) { if (e instanceof nv.LoiNghiepVu) return { loi: e.message }; throw e; }
}

// Đổi trả
export type DonTra = { id: number; created_at: Date; total: number; khach: string | null; mon: { id: number; name: string; qty: number; returned: number; price: number; kind: nv.Loai; phu: string }[] };
/** Tìm đơn đã hoàn tất theo số đơn, số điện thoại, căn hộ hoặc mã vạch món; bỏ trống thì lấy các đơn mới nhất. */
export async function timDonTra(q: string): Promise<DonTra[]> {
  await canDangNhap();
  const k = q.trim().slice(0, 40), so = /^\d{1,9}$/.test(k) ? Number(k) : null;
  return (await getDb()).q<DonTra>(`select o.id, o.created_at, o.total, k.name khach, (select json_agg(json_build_object('id', i.id, 'name', i.name, 'qty', i.qty, 'returned', i.returned, 'price', i.price, 'kind', i.kind, 'phu', coalesce((select string_agg(x->>'ten', ', ') from jsonb_array_elements(i.options) x), '')) order by i.id) from order_items i where i.order_id=o.id) mon
    from orders o left join customers k on k.id=o.customer_id where o.status='hoan_tat' and ($1='' or o.id=$2 or k.phone=$1 or o.contact_phone=$1 or upper(o.deliver_to)=upper($1) or exists (select 1 from order_items i join products p on p.id=i.product_id where i.order_id=o.id and p.barcode=$1)) order by (o.id=$2) desc nulls last, o.id desc limit 12`, [k, so]);
}
export async function tinhThuTra(orderId: number, ds: nv.MonTra[]): Promise<{ loi: string } | { tien: number }> {
  await canDangNhap();
  try { return { tien: await nv.tinhThuTra(await getDb(), orderId, ds) }; } catch (e) { if (e instanceof nv.LoiNghiepVu) return { loi: e.message }; throw e; }
}
export async function traHang(orderId: number, ds: nv.MonTra[], cach: nv.CachHoan, lyDo: string): Promise<KQ & { id?: number; refund?: number }> {
  let x: { id: number; refund: number } | undefined;
  const r = await chay(async () => { const u = await canDangNhap(); x = await nv.traHang(await getDb(), orderId, ds, cach, lyDo, u.id); moi(); });
  return r.loi ? r : { ...r, ...x };
}
export async function traTienPhieuDoi(id: number, cach: 'tien_mat' | 'chuyen_khoan', _: KQ) { return chay(async () => { await canDangNhap(); await nv.traTienPhieuDoi(await getDb(), id, cach); moi(); return 'Đã ghi trả tiền.'; }); }

// Quầy nước
export async function chuyenPhaChe(id: number, tu: 'cho' | 'dang_pha') { return chay(async () => { await canDangNhap(); await nv.chuyenPhaChe(await getDb(), id, tu); moi(); }); }
export async function luuCongThuc(id: number, groups: number[], ct: { id: number; qty: number }[], cachPha: string) { return chay(async () => { await canChuTiem(); await nv.luuCongThuc(await getDb(), id, groups, ct, cachPha); moi(); return 'Đã lưu công thức.'; }); }
/** Thêm nguyên liệu ngay trong lúc viết công thức. Giá vốn tính từ giá mua một bao, một chai. */
export async function themNguyenLieu(d: { name: string; unit: string; giaMua: number; luong: number }): Promise<{ loi: string } | { nl: { id: number; name: string; unit: string; cost: number } }> {
  let nl: { id: number; name: string; unit: string; cost: number } | undefined;
  const r = await chay(async () => {
    const u = await canChuTiem(), name = d.name.trim(), unit = d.unit.trim(), cost = d.giaMua > 0 && d.luong > 0 ? Math.round(d.giaMua / d.luong) : 0, db = await getDb();
    if (!name || !unit) throw new nv.LoiNghiepVu('Nguyên liệu cần có tên và đơn vị.');
    if ((await db.q(`select 1 from products where kind='nguyen_lieu' and active and lower(name)=lower($1)`, [name])).length) throw new nv.LoiNghiepVu(`${name} đã có trong danh sách nguyên liệu.`);
    nl = { id: await nv.luuHang(db, null, { name, unit, price: 0, cost, minStock: 0, kind: 'nguyen_lieu' }, 0, u.id), name, unit, cost };
    moi();
  });
  return nl ? { nl } : { loi: r.loi ?? 'Chưa thêm được.' };
}
export async function luuNhomTuyChon(id: number | null, g: nv.NhomMoi) { return chay(async () => { await canChuTiem(); await nv.luuNhomTuyChon(await getDb(), id, g); moi(); return `Đã lưu ${g.name}.`; }); }

// Ca làm
export async function moCa(_: KQ, f: FormData) { return chay(async () => { const u = await canDangNhap(); await nv.moCa(await getDb(), soN(f, 'tien') ?? 0, u.id); moi(); return 'Đã mở ca.'; }); }
export async function dongCa(_: KQ, f: FormData) {
  return chay(async () => {
    const u = await canDangNhap(), dem = soN(f, 'tien');
    if (dem === null) throw new nv.LoiNghiepVu('Nhập số tiền đếm được.');
    const lech = await nv.dongCa(await getDb(), dem, s(f, 'note'), u.id);
    moi();
    return lech ? `Đã đóng ca. Ngăn tiền ${lech > 0 ? 'dư' : 'thiếu'} ${nv.tien(Math.abs(lech))}.` : 'Đã đóng ca, tiền khớp.';
  });
}
export async function thuChi(_: KQ, f: FormData) { return chay(async () => { const u = await canDangNhap(), n = soN(f, 'tien') ?? 0; await nv.thuChi(await getDb(), s(f, 'loai') === 'thu' ? n : -n, s(f, 'lyDo'), u.id); moi(); return 'Đã ghi vào ca.'; }); }
export async function chuyenBuoc(id: number, tu: string, _: KQ) { return chay(async () => { const u = await canDangNhap(); await nv.chuyenBuoc(await getDb(), id, tu, u.id); moi(); return 'Đã chuyển bước.'; }); }
export async function xacNhanTien(id: number, _: KQ) { return chay(async () => { await canDangNhap(); await nv.xacNhanTien(await getDb(), id); moi(); return 'Đã ghi nhận tiền.'; }); }
export async function huyDon(id: number, _: KQ, f: FormData) { return chay(async () => { const u = await canDangNhap(); await nv.huyDon(await getDb(), id, s(f, 'reason'), u.id); moi(); return 'Đã hủy đơn, hàng và điểm đã trả lại.'; }); }

// Khách, điểm, voucher, cài đặt
export async function luuKhach(id: number | null, _: KQ, f: FormData): Promise<KQ> {
  let kid = id;
  const r = await chay(async () => { await canDangNhap(); kid = await nv.luuKhach(await getDb(), id, { name: s(f, 'name'), phone: s(f, 'phone'), block: s(f, 'block'), apartment: s(f, 'apartment'), note: s(f, 'note') }); moi(); });
  if (!r.loi && !id) redirect(`/quan-ly/khach/${kid}`);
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
    await nv.luuCaiDat(db, { ...(await nv.docCaiDat(db)), tichDiem: { bat: f.has('bat'), dongMoiDiem: soN(f, 'dongMoiDiem') ?? 0, giaTriDiem: soN(f, 'giaTriDiem') ?? 0, doiToiThieu: soN(f, 'doiToiThieu') ?? 0, toiDaPhanTram: soN(f, 'toiDaPhanTram') ?? 0, hang } });
    moi();
  });
}
export async function luuCachBan(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    const db = await getDb(), tt: ThongTin = { ten: s(f, 'ten').slice(0, 60), diaChi: s(f, 'diaChi').slice(0, 200), sdt: nv.chuanSdt(s(f, 'sdt')).slice(0, 15), sdtNuoc: nv.chuanSdt(s(f, 'sdtNuoc')).slice(0, 15) };
    if (!tt.ten || !tt.sdt) throw new nv.LoiNghiepVu('Tiệm cần có tên và số điện thoại.');
    await nv.luuCaiDat(db, { ...(await nv.docCaiDat(db)), phiGiao: soN(f, 'phiGiao') ?? 0, mienPhiTu: soN(f, 'mienPhiTu') ?? 0, banAm: f.has('banAm'), nvGiamGia: f.has('nvGiamGia'), nhanDonWeb: f.has('nhanDonWeb'), baoHan: soN(f, 'baoHan') ?? 10, gioTiem: [s(f, 'moTiem'), s(f, 'dongTiem')], gioNuoc: [s(f, 'moNuoc'), s(f, 'dongNuoc')] });
    await nv.ghiCaiDat(db, 'thong_tin', tt);
    moi();
  });
}
export async function luuMauIn(m: unknown) { return chay(async () => { await canChuTiem(); await nv.ghiCaiDat(await getDb(), 'mau_in', soatMau(m)); moi(); return 'Đã lưu mẫu in.'; }); }
export async function xacNhanKhach(id: number, _: KQ) { return chay(async () => { await canDangNhap(); await nv.xacNhanKhach(await getDb(), id); moi(); return 'Đã xác nhận số điện thoại.'; }); }
export async function xoaMatKhauKhach(id: number, _: KQ) { return chay(async () => { await canDangNhap(); await nv.xoaMatKhauKhach(await getDb(), id); moi(); return 'Đã xóa. Khách vào website tạo mật khẩu mới.'; }); }
/** Bật tắt nhiều món trên app và website một lần. */
export async function hienNhieu(ids: number[], hien: boolean) { return chay(async () => { await canChuTiem(); await (await getDb()).q(`update products set online=$2, updated_at=now() where id = any($1::int[]) and kind <> 'nguyen_lieu'`, [ids, hien]); moi(); return `Đã ${hien ? 'hiện' : 'ẩn'} ${ids.length} món trên app và website.`; }); }
export async function hienTheoNhom(_: KQ, f: FormData) {
  return chay(async () => {
    await canChuTiem();
    const nhom = Number(s(f, 'nhom')) || null, r = await (await getDb()).q(`update products set online=$1, updated_at=now() where kind='hang' and active and (category_id=$2 or ($2::int is null and (not $1 or category_id is null or category_id not in (select id from categories where name ~* 'rượu|thuốc lá')))) and (not $1 or stock > 0) and online <> $1 returning id`, [s(f, 'viec') === 'hien', nhom]);
    moi();
    return r.length ? `Đã ${s(f, 'viec') === 'hien' ? 'hiện' : 'ẩn'} ${r.length} món.` : 'Không có món nào thay đổi.';
  });
}
