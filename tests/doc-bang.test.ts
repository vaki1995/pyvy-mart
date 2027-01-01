import { expect, it } from 'vitest';
import { docBang } from '../lib/doc-bang';

it('đọc CSV tiếng Việt, số có dấu chấm và ô có dấu phẩy', () => {
  const r = docBang('hang.csv', '\uFEFFMã hàng,Tên hàng,Giá bán,Giá vốn,Tồn kho,Nhóm hàng\r\nH1,"Sữa tươi, 1 lít","36.000","30,000",12,Sữa\r\n');
  expect(r).toHaveLength(1);
  expect(r[0]).toMatchObject({ sourceId: 'H1', name: 'Sữa tươi, 1 lít', price: 36000, cost: 30000, stock: 12, category: 'Sữa' });
});
it('báo thiếu cột', () => expect(() => docBang('a.csv', 'a;b\n1;2')).toThrow('cột Tên'));
