import { createRequire } from 'node:module';
import { expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { migrate, openEmbedded } from '../lib/db';
import { luuHang } from '../lib/nghiep-vu';
import { RUOU } from '../lib/web';

it('app ở cửa hàng ứng dụng không bày bia rượu, không giấu nhầm món khác', async () => {
  const db = await openEmbedded(); await migrate(db);
  const [n] = await db.q(`insert into categories (name) values ('Bia, rượu') returning id`), [m] = await db.q(`insert into categories (name) values ('Bia, nước ngọt') returning id`);
  const mon: [string, string, number | null, boolean][] = [['Bia Heineken 250ml', '', null, true], ['Lốc 6 lon bia Tiger', '', null, true], ['Chivas 12', 'Rượu', null, true], ['Heineken Silver', '', n.id, true], ['Bìa hồ sơ', '', null, false], ['Coca-Cola 320ml', 'Bia, nước ngọt', m.id, false], ['Biscuit bơ', '', null, false], ['Giấm gạo', '', null, false]];
  for (const [ten, con, nhom] of mon) { const id = await luuHang(db, null, { name: ten, price: 1000 }, 1, null); await db.q('update products set subgroup=$2, category_id=$3 where id=$1', [id, con, nhom]); }
  const an = (await db.q<{ name: string }>(`select p.name from products p where ${RUOU}`)).map((x) => x.name).sort();
  expect(an).toEqual(mon.filter((x) => x[3]).map((x) => x[0]).sort());
}, 30000);

const docDiaChi: (s: string) => string = (() => { const m = { exports: {} as never }; new Function('module', createRequire(import.meta.url)('node:fs').readFileSync('dien-thoai/www/dia-chi.js', 'utf8'))(m); return (m.exports as { docDiaChi: (s: string) => string }).docDiaChi; })();
it.each([['192.168.1.20', 'http://192.168.1.20:3000'], ['http://192.168.1.20:3001/quan-ly', 'http://192.168.1.20:3001'], ['pyvymart.vn', 'https://pyvymart.vn'], ['http://pyvymart.vn/x', 'https://pyvymart.vn'], ['192.168.1', ''], ['may-tiem', 'http://may-tiem:3000'], ['javascript:alert(1)', ''], ['x@evil.com', '']])('địa chỉ tiệm %s', (a, b) => expect(docDiaChi(a)).toBe(b));
