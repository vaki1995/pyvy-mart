import { expect, it } from 'vitest';
import { openEmbedded, migrate } from '../lib/db';
import { tuKhoa } from '../lib/doc-bang';

it('tìm không dấu, đảo thứ tự từ, dấu % không thành ký tự đại diện', async () => {
  const db = await openEmbedded();
  await migrate(db);
  for (const n of ['Sữa tươi Đà Lạt 1 lít', 'Trứng gà', 'Rượu 12% ĐỘ'.normalize('NFD')]) await db.q('insert into products (name, price) values ($1, 1000)', [n]);
  const tim = async (q: string) => (await db.q<{ name: string }>('select name from products where name_search like all ($1::text[])', [tuKhoa(q)])).map((r) => r.name.normalize('NFC'));
  expect(await tim('da lat sua')).toEqual(['Sữa tươi Đà Lạt 1 lít']);
  expect(await tim('TRỨNG')).toEqual(['Trứng gà']);
  expect(await tim('ruou độ')).toEqual(['Rượu 12% ĐỘ']);
  expect(await tim('1%')).toEqual([]);
  await db.close();
});
