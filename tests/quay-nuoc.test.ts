import { beforeEach, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import { docBaoCao, homNay } from '../lib/bao-cao';
import * as nv from '../lib/nghiep-vu';

let db: Db;
beforeEach(async () => { await db?.close(); db = await openEmbedded(); await migrate(db); await db.q(`insert into users (username, name, password_hash, role) values ('a','A','x','owner')`); });
const ton = async (id: number) => (await db.q<{ stock: number }>('select stock from products where id=$1', [id]))[0].stock;
const mon = async (ten: string) => (await db.q<{ id: number }>('select id from products where name=$1', [ten]))[0].id;
const lc = async (...ten: string[]) => (await db.q<{ id: number }>('select id from options where name = any($1::text[])', [ten])).map((r) => r.id);
const hang = (o: Partial<nv.MonHang> = {}, n = 10) => nv.luuHang(db, null, { name: 'Sữa', price: 30000, cost: 20000, online: true, ...o }, n, 1);
const khach = (phone = '0900000001') => nv.luuKhach(db, null, { name: 'K', phone });
const don = async (id: number) => (await db.q('select * from orders where id=$1', [id]))[0];

it('menu có đủ món, topping cộng giá, lựa chọn bắt buộc và tối đa được kiểm', async () => {
  expect((await db.q(`select 1 from products where kind='nuoc'`)).length).toBe(25);
  const ts = await mon('Trà sữa khoai môn'), co = await lc('Đường bình thường', 'Ít đá', 'Bánh flan', 'Sương sáo');
  const t = await nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: ts, qty: 2, options: co }] });
  expect(t.total).toBe(90000);
  await expect(nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: ts, qty: 1 }] })).rejects.toThrow('chọn đường trước');
  await expect(nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: ts, qty: 1, options: await lc('Ít đá', 'Không đá', 'Đường bình thường') }] })).rejects.toThrow('tối đa 1');
  await expect(nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: ts, qty: 1, options: [...co, ...(await lc('Dâu'))] }] })).rejects.toThrow('không còn bán');
});
it('bán nước trừ nguyên liệu, hủy trước khi pha thì trả lại, pha rồi thì không', async () => {
  const sua = await nv.luuHang(db, null, { name: 'Sữa đặc', price: 0, cost: 60, unit: 'ml', kind: 'nguyen_lieu' }, 1000, 1), cf = await mon('Cà phê sữa'), co = await lc('Đường bình thường', 'Đá bình thường');
  await nv.luuCongThuc(db, cf, (await db.q<{ id: number }>(`select id from option_groups where name in ('Đường','Đá')`)).map((g) => g.id), [{ id: sua, qty: 30 }]);
  const ban = () => nv.taoDon(db, { channel: 'dien_thoai', payment: 'tien_mat', items: [{ productId: cf, qty: 2, options: co }] }, 1);
  const a = await ban();
  expect(await ton(sua)).toBe(940);
  expect((await db.q('select cost, kind from order_items where order_id=$1', [a]))[0]).toEqual({ cost: 1800, kind: 'nuoc' });
  await nv.huyDon(db, a, 'x', 1);
  expect(await ton(sua)).toBe(1000);
  const b = await ban();
  await nv.chuyenPhaChe(db, b, 'cho');
  await expect(nv.chuyenPhaChe(db, b, 'cho')).rejects.toThrow('người khác');
  await nv.huyDon(db, b, 'x', 1);
  expect(await ton(sua)).toBe(940);
  await expect(nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: sua, qty: 1 }] }, 1)).rejects.toThrow('nguyên liệu');
});
it('quầy bán được khi máy báo hết, website thì không', async () => {
  const a = await hang({}, 1);
  await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 3 }] }, 1);
  expect(await ton(a)).toBe(-2);
  const k = { name: 'K', phone: '0900000001', block: 'c', apartment: '12.08', payment: 'tien_mat' as const };
  await expect(nv.datHang(db, { ...k, items: [{ productId: a, qty: 1 }], requestId: 'r1', token: 't1' }, null)).rejects.toThrow('vừa hết');
  await nv.luuCaiDat(db, { ...nv.MAC_DINH, banAm: false });
  await expect(nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 1 }] }, 1)).rejects.toThrow('hết hàng');
});
it('gửi hai lần cùng mã chỉ thành một đơn', async () => {
  const a = await hang(), d: nv.DonMoi = { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 1 }], requestId: 'abc' };
  expect(await nv.taoDon(db, d, 1)).toBe(await nv.taoDon(db, d, 1));
  expect(await ton(a)).toBe(9);
});
it('trả hàng hoàn đúng tiền đã trả, từng phần cộng lại không lệch, thu điểm và nhập kho', async () => {
  const a = await hang({ price: 33333 }), b = await hang({ name: 'B', price: 10001 }), k = await khach();
  const id = await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', customerId: k, items: [{ productId: a, qty: 2 }, { productId: b, qty: 1 }], discount: 7000 }, 1);
  const it = await db.q<{ id: number }>('select id from order_items where order_id=$1 order by id', [id]), o = await don(id);
  let tong = 0;
  for (const [i, q] of [[0, 1], [1, 1], [0, 1]]) tong += (await nv.traHang(db, id, [{ itemId: it[i].id, qty: q, restock: i === 0 }], 'tien_mat', 'hư', 1)).refund;
  expect(tong).toBe(o.total);
  expect([await ton(a), await ton(b)]).toEqual([10, 9]);
  expect((await db.q('select points, spent from customers where id=$1', [k]))[0]).toEqual({ points: 0, spent: 0 });
  await expect(nv.traHang(db, id, [{ itemId: it[0].id, qty: 1, restock: true }], 'tien_mat', 'x', 1)).rejects.toThrow('chỉ còn 0');
  await expect(nv.huyDon(db, id, 'x', 1)).rejects.toThrow('đổi trả');
});
it('đổi hàng: tiền món trả trừ vào đơn mới, dùng một lần, hủy đơn mới thì phiếu dùng lại được', async () => {
  const a = await hang(), b = await hang({ name: 'B', price: 50000 });
  const id = await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 1 }] }, 1);
  const [i] = await db.q<{ id: number }>('select id from order_items where order_id=$1', [id]);
  const r = await nv.traHang(db, id, [{ itemId: i.id, qty: 1, restock: true }], 'doi_hang', 'đổi vị', 1);
  const d: nv.DonMoi = { channel: 'quay', payment: 'tien_mat', items: [{ productId: b, qty: 1 }], returnId: r.id };
  expect((await nv.tinhThu(db, d)).due).toBe(20000);
  const m = await nv.taoDon(db, d, 1);
  await expect(nv.taoDon(db, d, 1)).rejects.toThrow('đã dùng');
  await nv.huyDon(db, m, 'x', 1);
  await nv.traTienPhieuDoi(db, r.id, 'tien_mat');
});
it('ca làm: tiền dự kiến gồm bán, trả hàng, thu chi, hủy đơn của ca trước', async () => {
  const a = await hang({}, 100), ban = (p: 'tien_mat' | 'vietqr' = 'tien_mat') => nv.taoDon(db, { channel: 'quay', payment: p, items: [{ productId: a, qty: 1 }] }, 1);
  await nv.moCa(db, 500000, 1);
  await expect(nv.moCa(db, 0, 1)).rejects.toThrow('Đang có một ca');
  const d1 = await ban(), d2 = await ban(); await ban('vietqr'); const d4 = await ban();
  await nv.huyDon(db, d4, 'x', 1);
  const [i] = await db.q<{ id: number }>('select id from order_items where order_id=$1', [d1]);
  await nv.traHang(db, d1, [{ itemId: i.id, qty: 1, restock: true }], 'tien_mat', 'x', 1);
  await nv.thuChi(db, -20000, 'Mua đá', 1);
  expect(await nv.dongCa(db, 510000, '', 1)).toBe(0);
  const ca2 = await nv.moCa(db, 100000, 1);
  await nv.huyDon(db, d2, 'x', 1);
  expect((await nv.tongCa(db, ca2)).du_kien).toBe(70000);
});
it('khách web: số lạ thì tạo khách chưa xác nhận, chưa xác nhận thì không đổi điểm, tự hủy được khi chưa soạn', async () => {
  const a = await hang(), k = { items: [{ productId: a, qty: 1 }], name: 'Lan', phone: '+84 900 000 009', block: 'c', apartment: '12.08', payment: 'tien_mat' as const };
  const id = await nv.datHang(db, { ...k, requestId: 'r1', token: 't1' }, null), o = await don(id);
  expect([o.deliver_to, o.total, o.contact_phone]).toEqual(['C-12.08', 35000, '0900000009']);
  await nv.chinhDiem(db, o.customer_id, 200, 'x', 1);
  await expect(nv.datHang(db, { ...k, points: 50, requestId: 'r2', token: 't2' }, null)).rejects.toThrow('Đăng nhập');
  await expect(nv.datHang(db, { ...k, points: 50, requestId: 'r2', token: 't2' }, o.customer_id)).rejects.toThrow('xác nhận');
  await nv.xacNhanKhach(db, o.customer_id);
  await nv.datHang(db, { ...k, points: 50, requestId: 'r2', token: 't2' }, o.customer_id);
  await nv.khachHuy(db, 't1');
  expect((await don(id)).status).toBe('huy');
  await nv.chuyenBuoc(db, (await db.q<{ id: number }>(`select id from orders where token='t2'`))[0].id, 'moi', 1);
  await expect(nv.khachHuy(db, 't2')).rejects.toThrow('bắt đầu làm');
});
it('chiết khấu, phụ thu, miễn phí giao, sửa giá', async () => {
  const a = await hang(); await nv.luuCaiDat(db, { ...nv.MAC_DINH, mienPhiTu: 50000 });
  const t = (o: Partial<nv.DonMoi>) => nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 2 }], ...o });
  expect((await t({ delivery: true, discount: 5000, surcharge: 2000 })).total).toBe(57000);
  expect((await t({ delivery: true, discount: 15000 })).total).toBe(50000);
  expect((await t({ items: [{ productId: a, qty: 2, price: 25000 }] })).total).toBe(50000);
  await expect(t({ discount: 60001 })).rejects.toThrow('lớn hơn');
});
it('ngoài giờ quầy nước thì web không nhận món nước', async () => {
  const cf = await mon('Cà phê đen'), k = { items: [{ productId: cf, qty: 1, options: await lc('Đường bình thường', 'Đá bình thường') }], name: 'Lan', phone: '0900000009', block: 'C', apartment: '1', payment: 'tien_mat' as const };
  await nv.luuCaiDat(db, { ...nv.MAC_DINH, gioNuoc: nv.dangMo(['00:00', '12:00']) ? ['22:00', '23:00'] : ['01:00', '02:00'] });
  await expect(nv.datHang(db, { ...k, requestId: 'r1', token: 't1' }, null)).rejects.toThrow('Quầy nước nhận đơn từ');
  await nv.luuCaiDat(db, { ...nv.MAC_DINH, gioNuoc: ['00:00', '23:59'] });
  if (nv.dangMo(['00:00', '23:59'])) expect((await don(await nv.datHang(db, { ...k, requestId: 'r1', token: 't1' }, null))).brew).toBe('cho');
});
it('tạo tài khoản: số đã có trong sổ phải chờ xác nhận lại, số có mật khẩu thì không chiếm được', async () => {
  const id = await khach('0900000005');
  expect(await nv.dangKyKhach(db, { name: 'Ai đó', phone: '0900 000 005' }, 'h1')).toBe(id);
  expect((await db.q('select name, verified, password_hash from customers where id=$1', [id]))[0]).toEqual({ name: 'K', verified: false, password_hash: 'h1' });
  await expect(nv.dangKyKhach(db, { name: 'B', phone: '0900000005' }, 'h2')).rejects.toThrow('đã có tài khoản');
  await nv.xoaMatKhauKhach(db, id);
  expect(await nv.dangKyKhach(db, { name: 'B', phone: '0900000005' }, 'h2')).toBe(id);
});
it('báo cáo: doanh thu trừ hàng trả, lãi cộng lại vốn hàng nhập kho, đơn hủy không tính', async () => {
  const a = await hang(), ban = (qty: number) => nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty }] }, 1);
  const d1 = await ban(3), d2 = await ban(1);
  await nv.huyDon(db, d2, 'x', 1);
  const [i] = await db.q<{ id: number }>('select id from order_items where order_id=$1', [d1]);
  await nv.traHang(db, d1, [{ itemId: i.id, qty: 1, restock: true }], 'tien_mat', 'x', 1);
  const r = await docBaoCao(db, homNay(), homNay());
  expect(r.t).toMatchObject({ thu: 60000, don: 1, lai: 20000, hang: 90000, nuoc: 0, tra: 30000 });
  expect(r.ngay).toEqual([{ ngay: homNay(), don: 1, thu: 60000, hang: 90000, nuoc: 0, tra: 30000 }]);
  expect(r.mon[0]).toMatchObject({ sl: 2, thu: 60000, lai: 20000 });
});
