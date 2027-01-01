import { beforeEach, expect, it } from 'vitest';
import { migrate, openEmbedded, type Db } from '../lib/db';
import * as nv from '../lib/nghiep-vu';
import { ghepKhu, soatTrangChu } from '../lib/trang-chu';

let db: Db, a: number;
const gio = (n: number) => new Date(Date.now() + n * 3600_000);
beforeEach(async () => { await db?.close(); db = await openEmbedded(); await migrate(db); await db.q(`insert into users (username, name, password_hash, role) values ('a','A','x','owner')`); a = await nv.luuHang(db, null, { name: 'Sữa', price: 30000, cost: 20000, online: true }, 20, 1); });
const thu = async (o: Partial<nv.DongDon> = {}) => (await nv.tinhThu(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 2, ...o }] })).total;

it('giá khuyến mãi chỉ áp dụng trong thời hạn, hóa đơn giữ giá gốc', async () => {
  await nv.datKhuyenMai(db, a, 24000, null, gio(5));
  expect(await thu()).toBe(48000);
  expect(await thu({ price: 10000 })).toBe(20000);
  const d = await nv.taoDon(db, { channel: 'quay', payment: 'tien_mat', items: [{ productId: a, qty: 2 }] }, 1);
  expect((await db.q('select price, list_price from order_items where order_id=$1', [d]))[0]).toEqual({ price: 24000, list_price: 30000 });
  await nv.datKhuyenMai(db, a, 24000, gio(1), gio(5));
  expect(await thu()).toBe(60000);
  await db.q(`update products set sale_from=null, sale_to=now() - interval '1 minute'`);
  expect(await thu()).toBe(60000);
  await nv.datKhuyenMai(db, a, 24000, null, null);
  await nv.datKhuyenMai(db, a, null, null, null);
  expect(await thu()).toBe(60000);
});
it('chặn giá khuyến mãi cao hơn giá bán và ngày sai', async () => {
  await expect(nv.datKhuyenMai(db, a, 30000, null, null)).rejects.toThrow('thấp hơn giá bán');
  await expect(nv.datKhuyenMai(db, a, 1000, null, gio(-1))).rejects.toThrow('đã qua');
  await expect(nv.datKhuyenMai(db, a, 1000, gio(9), gio(5))).rejects.toThrow('sau ngày bắt đầu');
});
it('trang chủ bỏ đường dẫn lạ, tự thêm nhóm hàng mới', () => {
  const t = soatTrangChu({ banner: [{ anh: 'javascript:alert(1)' }, { anh: '/anh/a.webp', link: '//x.com' }], khu: [{ loai: 'nhom', nhom: 2, ten: 'Kem', hien: false }, { loai: 'nhom', nhom: 9, ten: 'Đã xóa' }, { loai: 'lạ' }] });
  expect(t.banner).toEqual([{ anh: '/anh/a.webp', anhDt: '', link: '', ten: '' }]);
  expect(ghepKhu(t, [{ id: 1, name: 'Rau' }, { id: 2, name: 'Kem' }]).map((k) => [k.ten, k.hien])).toEqual([['Kem', false], ['Rau', true]]);
});
