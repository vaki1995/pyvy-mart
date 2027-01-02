import type { Db } from './db';
import { LoiNghiepVu } from './nghiep-vu';

/** Khách tự xóa tài khoản. Sổ bán hàng giữ số tiền và món đã bán, nhưng không còn biết ai đã mua. */
export function xoaKhach(db: Db, id: number) {
  return db.tx(async (t) => {
    const [k] = await t.q<{ points: number }>('select points from customers where id=$1 for update', [id]);
    if (!k) throw new LoiNghiepVu('Không tìm thấy tài khoản.');
    if ((await t.q(`select 1 from orders where customer_id=$1 and status in ('moi','dang_soan','dang_giao') limit 1`, [id])).length) throw new LoiNghiepVu('Bạn còn đơn đang làm. Nhận hàng hoặc hủy đơn xong rồi xóa tài khoản nhé.');
    if (k.points > 0) await t.q(`insert into point_moves (customer_id, points, balance, kind, note) values ($1,$2,0,'dieu_chinh','Khách xóa tài khoản')`, [id, -k.points]);
    await t.q(`update orders set contact_name='', contact_phone='', deliver_to='', note='' where customer_id=$1`, [id]);
    await t.q('delete from customer_sessions where customer_id=$1', [id]);
    await t.q(`update customers set name='Khách đã xóa tài khoản', phone=$2, block='', apartment='', note='', points=0, password_hash=null, verified=false where id=$1`, [id, `xoa-${id}`]);
  });
}
