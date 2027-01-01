import { afterAll, beforeEach, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import * as nv from '../lib/nghiep-vu';

let db: Db, het: number, con: number, nl: number;
const mon = async (id: number) => (await db.q('select stock, online from products where id=$1', [id]))[0];
const khop = async () => (await db.q(`select p.id from products p where p.stock <> coalesce((select sum(qty) from stock_moves m where m.product_id=p.id),0) or p.stock < coalesce((select sum(qty) from lots l where l.product_id=p.id),0)`)).length;
beforeEach(async () => {
  await db?.close(); db = await openEmbedded(); await migrate(db);
  await db.q(`insert into users (username, name, password_hash, role) values ('a','A','x','owner')`);
  het = await nv.luuHang(db, null, { name: 'Hết', price: 1000, cost: 500 }, 0, 1);
  con = await nv.luuHang(db, null, { name: 'Còn', price: 1000, cost: 500, online: true }, 7, 1);
  nl = await nv.luuHang(db, null, { name: 'Đường', price: 1000, kind: 'nguyen_lieu' }, 0, 1);
});
afterAll(() => db.close());

it('chỉ món hết mới được đặt tồn, bấm lại không cộng dồn', async () => {
  expect(await nv.datTonTam(db, 20, 1)).toEqual({ mon: 1, web: 1 });
  expect(await nv.datTonTam(db, 20, 1)).toEqual({ mon: 0, web: 0 });
  expect([await mon(het), await mon(con), await mon(nl)]).toEqual([{ stock: 20, online: true }, { stock: 7, online: true }, { stock: 0, online: false }]);
  expect(await nv.soTonTam(db)).toBe(1);
  expect(await khop()).toBe(0);
});
it('bỏ tồn tạm trừ phần chưa bán, giữ hàng nhập thật', async () => {
  await nv.datTonTam(db, 20, 1);
  await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: het, qty: 3 }] }, 1);
  await nv.boTonTam(db, 1);
  expect(await mon(het)).toEqual({ stock: 0, online: false });
  await nv.datTonTam(db, 20, 1);
  await nv.kiemKe(db, het, 30, 'nhập thêm', 1);
  await nv.boTonTam(db, 1);
  expect(await mon(het)).toEqual({ stock: 10, online: true });
  expect([await nv.boTonTam(db, 1), await nv.soTonTam(db), await khop()]).toEqual([0, 0, 0]);
});
it('món chỉ còn hàng quá hạn vẫn được đặt đủ số bán được', async () => {
  await db.q(`insert into lots (product_id, expires_on, qty_in, qty) values ($1, current_date - 9, 7, 7)`, [con]);
  await nv.datTonTam(db, 5, 1);
  expect((await mon(con)).stock).toBe(12);
  await nv.boTonTam(db, 1);
  expect((await mon(con)).stock).toBe(7);
  await expect(nv.datTonTam(db, 0, 1)).rejects.toThrow('1 đến 1.000');
});
