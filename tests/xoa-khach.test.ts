import { beforeEach, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import * as nv from '../lib/nghiep-vu';
import { xoaKhach } from '../lib/xoa-khach';

let db: Db, mon: number, k: number;
beforeEach(async () => { db = await openEmbedded(); await migrate(db); mon = await nv.luuHang(db, null, { name: 'Sữa', price: 50000 }, 10, null); k = await nv.luuKhach(db, null, { name: 'Thảo', phone: '0901234567', block: 'C', apartment: '12.08', note: 'chó dữ' }); }, 30000);

it('xóa hết thông tin riêng, giữ số tiền, số điện thoại dùng lại được', async () => {
  await nv.chinhDiem(db, k, 30, 'tặng', null);
  const id = await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', customerId: k, items: [{ productId: mon, qty: 1 }] }, null);
  await db.q(`update orders set status='hoan_tat', contact_name='Thảo', contact_phone='0901234567', deliver_to='C-12.08', note='gọi Thảo' where id=$1`, [id]);
  await db.q(`insert into customer_sessions values ('x',$1, now() + interval '1 day')`, [k]);
  await xoaKhach(db, k);
  const het = JSON.stringify([await db.q('select * from customers'), await db.q('select * from orders')]);
  for (const x of ['Thảo', '0901234567', '12.08', 'chó dữ']) expect(het).not.toContain(x);
  expect((await db.q('select total from orders where id=$1', [id]))[0].total).toBe(50000);
  expect(await db.q('select 1 from customer_sessions')).toHaveLength(0);
  const [{ s }] = await db.q('select sum(points)::int s from point_moves where customer_id=$1', [k]);
  expect(s).toBe(0);
  expect(await nv.dangKyKhach(db, { name: 'Người mới', phone: '0901234567' }, 'h')).not.toBe(k);
});
it('còn đơn đang làm thì chưa cho xóa', async () => {
  await db.q(`insert into orders (channel, customer_id, payment, subtotal, total) values ('website',$1,'tien_mat',1,1)`, [k]);
  await expect(xoaKhach(db, k)).rejects.toThrow('còn đơn đang làm');
  expect((await db.q('select name from customers where id=$1', [k]))[0].name).toBe('Thảo');
});
