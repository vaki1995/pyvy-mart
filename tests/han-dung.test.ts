import { beforeEach, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import * as nv from '../lib/nghiep-vu';

let db: Db;
beforeEach(async () => { await db?.close(); db = await openEmbedded(); await migrate(db); await db.q(`insert into users (username, name, password_hash, role) values ('a','A','x','owner')`); await db.q(`insert into suppliers (name) values ('N')`); });
const ngay = (n: number) => new Date(Date.now() + (n * 24 + 7) * 3600_000).toISOString().slice(0, 10);
const hang = (n = 0) => nv.luuHang(db, null, { name: 'Sữa', price: 30000, cost: 20000, online: true }, n, 1);
const lo = async (id: number) => (await db.q<{ han: string; qty: number }>(`select to_char(expires_on,'YYYY-MM-DD') han, qty from lots where product_id=$1 order by expires_on`, [id])).map((l) => [l.han, l.qty]);
const nhap = async (items: nv.DongNhap[]) => { const p = await nv.luuPhieuNhap(db, null, 1, items, '', 1); await nv.nhanHang(db, p, 1); return p; };
const ban = (id: number, qty: number) => nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: id, qty }] }, 1);
const ton = async (id: number) => (await db.q<{ stock: number; cost: number }>('select stock, cost from products where id=$1', [id]))[0];

it('một phiếu nhập nhiều lô, bán hàng chưa ghi hạn trước rồi tới lô gần hạn', async () => {
  const a = await hang(2);
  await nhap([{ productId: a, qty: 5, cost: 20000, han: ngay(60) }, { productId: a, qty: 3, cost: 30000, han: ngay(5) }]);
  expect(await ton(a)).toEqual({ stock: 10, cost: 23000 });
  const d = await ban(a, 4);
  expect(await lo(a)).toEqual([[ngay(5), 1], [ngay(60), 5]]);
  await nv.huyDon(db, d, 'x', 1);
  expect(await lo(a)).toEqual([[ngay(5), 3], [ngay(60), 5]]);
  const e = await ban(a, 9);
  expect(await lo(a)).toEqual([[ngay(5), 0], [ngay(60), 1]]);
  const [m] = await db.q<{ id: number }>('select id from order_items where order_id=$1', [e]);
  await nv.traHang(db, e, [{ itemId: m.id, qty: 1, restock: true }], 'tien_mat', 'x', 1);
  expect(await lo(a)).toEqual([[ngay(5), 1], [ngay(60), 1]]);
});
it('chặn hạn sai, hạn đã qua và hai dòng trùng hạn', async () => {
  const a = await hang();
  await expect(nhap([{ productId: a, qty: 1, cost: 1, han: ngay(-1) }])).rejects.toThrow('quá hạn');
  await expect(nhap([{ productId: a, qty: 1, cost: 1, han: '2027-02-30' }])).rejects.toThrow('chưa đúng ngày');
  await expect(nhap([{ productId: a, qty: 1, cost: 1, han: ngay(9) }, { productId: a, qty: 1, cost: 1, han: ngay(9) }])).rejects.toThrow('hai dòng');
  await nhap([{ productId: a, qty: 1, cost: 1, han: ngay(0) }, { productId: a, qty: 1, cost: 1 }]);
  expect(await lo(a)).toEqual([[ngay(0), 1]]);
});
it('lô quá hạn không bán trên web, quầy lấy lô còn hạn trước', async () => {
  const a = await hang(5);
  await nv.ghiHan(db, a, 2, ngay(-2));
  await nv.ghiHan(db, a, 3, ngay(20));
  await expect(nv.ghiHan(db, a, 1, ngay(20))).rejects.toThrow('đã ghi hạn hết');
  const web = (qty: number, r: string) => nv.datHang(db, { name: 'K', phone: '0900000001', block: 'c', apartment: '12.08', payment: 'tien_mat', items: [{ productId: a, qty }], requestId: r, token: r }, null);
  await expect(web(4, 'r1')).rejects.toThrow('chỉ còn 3');
  await web(3, 'r2');
  expect(await lo(a)).toEqual([[ngay(-2), 2], [ngay(20), 0]]);
  await expect(web(1, 'r3')).rejects.toThrow('vừa hết');
  const [{ id }] = await db.q<{ id: number }>('select id from lots where qty=2');
  await expect(nv.haoHut(db, a, 3, 'x', 1, id)).rejects.toThrow('chỉ còn 2');
  await nv.haoHut(db, a, 2, 'Hết hạn', 1, id);
  expect((await ton(a)).stock).toBe(0);
  expect(await lo(a)).toEqual([[ngay(-2), 0], [ngay(20), 0]]);
});
it('bỏ đúng lô được chọn, kiểm kê thiếu thì trừ lô gần hạn, bán âm rồi nhập không làm lô lớn hơn tồn', async () => {
  const a = await hang();
  await nhap([{ productId: a, qty: 4, cost: 1, han: ngay(3) }, { productId: a, qty: 4, cost: 1, han: ngay(30) }]);
  const [x] = await db.q<{ id: number }>('select id from lots order by expires_on desc');
  await nv.haoHut(db, a, 1, 'vỡ', 1, x.id);
  expect(await lo(a)).toEqual([[ngay(3), 4], [ngay(30), 3]]);
  await nv.kiemKe(db, a, 5, '', 1);
  expect(await lo(a)).toEqual([[ngay(3), 2], [ngay(30), 3]]);
  await nv.suaHan(db, x.id, ngay(40));
  await ban(a, 8);
  expect((await ton(a)).stock).toBe(-3);
  await nhap([{ productId: a, qty: 5, cost: 1, han: ngay(50) }]);
  expect((await lo(a)).at(-1)).toEqual([ngay(50), 2]);
});
it('lưu cách pha cùng công thức, không gửi cách pha thì giữ nguyên', async () => {
  const [{ id }] = await db.q<{ id: number }>(`select id from products where name='Cà phê sữa'`);
  await nv.luuCongThuc(db, id, [], [], 'Lắc đều');
  await nv.luuCongThuc(db, id, [], []);
  expect((await db.q('select method from products where id=$1', [id]))[0].method).toBe('Lắc đều');
});
