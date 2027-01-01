import { beforeEach, describe, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import * as nv from '../lib/nghiep-vu';

let db: Db, sua: number, trung: number, khach: number;
const ton = async (id: number) => (await db.q('select stock from products where id=$1', [id]))[0].stock;
const kh = async () => (await db.q('select points, spent from customers where id=$1', [khach]))[0];
const don = (o: Partial<nv.DonMoi> = {}): nv.DonMoi => ({ channel: 'quay', payment: 'tien_mat', items: [{ productId: sua, qty: 2 }], ...o });
const voucher = (o: Partial<nv.VoucherMoi> = {}): nv.VoucherMoi => ({ code: 'GIAM10', name: 'Giảm 10%', kind: 'phan_tram', value: 10, maxDiscount: null, minOrder: 0, startsAt: new Date(Date.now() - 1000), endsAt: null, usageLimit: null, perCustomer: null, ...o });

beforeEach(async () => {
  db = await openEmbedded();
  await migrate(db);
  await migrate(db); // chạy lại không lỗi
  sua = await nv.luuHang(db, null, { name: 'Sữa', price: 50000, cost: 40000 }, 10, null);
  trung = await nv.luuHang(db, null, { name: 'Trứng', price: 30000 }, 5, null);
  khach = await nv.luuKhach(db, null, { name: 'Thảo', phone: '+84 901 234 567' });
}, 30000);

describe('tồn kho và nhập hàng', () => {
  it('nhận hàng cộng tồn, tính giá vốn bình quân, không nhận hai lần', async () => {
    const [s] = await db.q(`insert into suppliers (name) values ('A') returning id`);
    const p = await nv.luuPhieuNhap(db, null, s.id, [{ productId: sua, qty: 10, cost: 44000 }, { productId: trung, qty: 3, cost: 20000 }], '', null);
    expect(await ton(sua)).toBe(10);
    await nv.nhanHang(db, p, null);
    expect(await ton(sua)).toBe(20);
    expect((await db.q('select cost from products where id=$1', [sua]))[0].cost).toBe(42000);
    expect((await db.q('select cost from products where id=$1', [trung]))[0].cost).toBe(20000);
    await expect(nv.nhanHang(db, p, null)).rejects.toThrow('đã nhận');
    await expect(nv.traNhaCungCap(db, p, 600000)).rejects.toThrow('còn nợ 500.000đ');
  });
  it('kiểm kê và hao hụt ghi lịch sử khớp với tồn', async () => {
    expect(await nv.kiemKe(db, sua, 8, '', null)).toBe(-2);
    await nv.haoHut(db, sua, 1, 'vỡ', null);
    const m = await db.q('select qty, balance from stock_moves where product_id=$1 order by id', [sua]);
    expect(m).toEqual([{ qty: 10, balance: 10 }, { qty: -2, balance: 8 }, { qty: -1, balance: 7 }]);
  });
});

describe('đơn hàng', () => {
  it('bán quá tồn bị chặn và không để lại gì', async () => {
    await nv.luuCaiDat(db, { ...nv.MAC_DINH, banAm: false });
    await expect(nv.taoDon(db, don({ items: [{ productId: trung, qty: 1 }, { productId: sua, qty: 11 }] }), null)).rejects.toThrow('Sữa chỉ còn 10');
    expect(await ton(trung)).toBe(5);
    expect(await db.q('select 1 from orders')).toHaveLength(0);
  });
  it('gộp dòng trùng khi kiểm tồn', async () => {
    await nv.luuCaiDat(db, { ...nv.MAC_DINH, banAm: false });
    await expect(nv.taoDon(db, don({ items: [{ productId: sua, qty: 6 }, { productId: sua, qty: 6 }] }), null)).rejects.toThrow('chỉ còn');
  });
  it('đơn giao đi từng bước, điểm chỉ cộng khi hoàn tất', async () => {
    const id = await nv.taoDon(db, don({ channel: 'dien_thoai', customerId: khach, delivery: true, deliverTo: 'C-12.08' }), null);
    expect((await db.q('select total from orders where id=$1', [id]))[0].total).toBe(105000);
    expect(await nv.chuyenBuoc(db, id, 'moi', null)).toBe('dang_soan');
    await expect(nv.chuyenBuoc(db, id, 'moi', null)).rejects.toThrow('người khác');
    await nv.chuyenBuoc(db, id, 'dang_soan', null);
    expect((await kh()).points).toBe(0);
    await nv.chuyenBuoc(db, id, 'dang_giao', null);
    expect(await kh()).toEqual({ points: 10, spent: 105000 }); // phí giao không tích điểm
  });
});

describe('điểm và voucher', () => {
  it('hủy đơn trả lại hàng, voucher và điểm', async () => {
    await nv.taoVoucher(db, voucher({ usageLimit: 1, perCustomer: 1 }));
    await nv.chinhDiem(db, khach, 100, 'tặng', null);
    const id = await nv.taoDon(db, don({ customerId: khach, voucherCode: 'giam10', points: 100 }), null);
    const [o] = await db.q('select * from orders where id=$1', [id]);
    expect([o.voucher_discount, o.points_discount, o.total, o.points_earned]).toEqual([10000, 10000, 80000, 8]);
    expect((await kh()).points).toBe(8);
    await expect(nv.taoDon(db, don({ customerId: khach, voucherCode: 'GIAM10' }), null)).rejects.toThrow('hết lượt');
    await nv.huyDon(db, id, 'khách đổi ý', null);
    expect(await kh()).toEqual({ points: 100, spent: 0 });
    expect(await ton(sua)).toBe(10);
    expect((await db.q('select used from vouchers'))[0].used).toBe(0);
    await expect(nv.huyDon(db, id, 'x', null)).rejects.toThrow('đã hủy rồi');
    await nv.taoDon(db, don({ customerId: khach, voucherCode: 'GIAM10' }), null);
  });
  it('hủy đơn khi khách đã tiêu điểm vừa tích thì không âm điểm', async () => {
    await db.q('update products set price=1000000, stock=100 where id=$1', [sua]);
    const a = await nv.taoDon(db, don({ customerId: khach, items: [{ productId: sua, qty: 1 }] }), null);
    expect((await kh()).points).toBe(100);
    await nv.taoDon(db, don({ customerId: khach, items: [{ productId: trung, qty: 1 }], points: 60 }), null);
    await nv.huyDon(db, a, 'trả hàng', null);
    expect((await kh()).points).toBe(0);
  });
  it('kiểm điều kiện voucher và trần đổi điểm', async () => {
    await nv.taoVoucher(db, voucher({ code: 'TO', minOrder: 0 } as any)).catch((e) => expect(e.message).toContain('3 đến 20'));
    await nv.taoVoucher(db, voucher({ code: 'DON200', minOrder: 200000 }));
    await nv.taoVoucher(db, voucher({ code: 'HETHAN', startsAt: new Date(0), endsAt: new Date(1000) }));
    await nv.taoVoucher(db, voucher({ code: 'NUA', value: 50, maxDiscount: 15000 }));
    await nv.taoVoucher(db, voucher({ code: 'FREESHIP', kind: 'phi_giao', value: 0 }));
    await expect(nv.tinhThu(db, don({ voucherCode: 'DON200' }))).rejects.toThrow('từ 200.000đ');
    await expect(nv.tinhThu(db, don({ voucherCode: 'HETHAN' }))).rejects.toThrow('hết hạn');
    expect((await nv.tinhThu(db, don({ voucherCode: 'NUA' }))).voucherDiscount).toBe(15000);
    expect((await nv.tinhThu(db, don({ voucherCode: 'FREESHIP', delivery: true }))).total).toBe(100000);
    await nv.chinhDiem(db, khach, 5000, 'tặng', null);
    await expect(nv.tinhThu(db, don({ customerId: khach, points: 501 }))).rejects.toThrow('tối đa 500');
  });
  it('hạng cao tích nhiều điểm hơn', async () => {
    await db.q('update customers set spent=10000000 where id=$1', [khach]);
    expect((await nv.tinhThu(db, don({ customerId: khach }))).pointsEarned).toBe(15);
  });
});

it('nhập danh mục chạy lại không ghi đè giá và tồn của tiệm', async () => {
  const mon = { sourceId: '1', name: 'Gạo', price: 90000, category: 'Gạo', imageUrl: 'https://x/a.jpg', stock: 4 };
  expect(await nv.nhapDanhMuc(db, 'kfm', [mon, { sourceId: '2', name: 'Lỗi giá', price: 0 }], null)).toEqual({ them: 1, capNhat: 0, boQua: ['Lỗi giá'] });
  const [p] = await db.q(`select id from products where source='kfm'`);
  await db.q('update products set price=95000 where id=$1', [p.id]);
  expect(await nv.nhapDanhMuc(db, 'kfm', [{ ...mon, name: 'Gạo ST25', price: 80000 }], null)).toMatchObject({ them: 0, capNhat: 1 });
  expect((await db.q('select name, price, stock from products where id=$1', [p.id]))[0]).toEqual({ name: 'Gạo ST25', price: 95000, stock: 4 });
});
