/**
 * Lấy danh mục hàng (tên, mã vạch, giá niêm yết, đơn vị, ảnh) từ kingfoodmart.com vào .data/kingfoodmart/.
 * Dùng làm dữ liệu mẫu: ảnh thuộc về Kingfoodmart và nhãn hàng, cần thay ảnh hoặc xin phép trước khi bán công khai.
 * Gọi từng trang một, có nghỉ giữa các lần, chỉ vào trang nhóm hàng mà robots.txt cho phép. Chạy lại thì làm tiếp phần còn thiếu.
 *   npx tsx scripts/lay-kingfoodmart.ts [số trang tối đa mỗi nhóm]
 */
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import type { HangNhapNgoai } from '../lib/nghiep-vu';

const GOC = 'https://kingfoodmart.com', RA = path.resolve('.data/kingfoodmart'), TRANG = Number(process.argv[2]) || Infinity;
const BO_NHOM = new Set(['hot-deal', 'tet-tung-bung', 'card-gift', 'hang-thung-gia-tot']);
const nghi = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function tai(url: string) {
  for (let lan = 1; ; lan++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      if (r.status === 404) return null;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (lan === 4) throw new Error(`${url}: ${(e as Error).message}`);
      await nghi(3000 * lan);
    }
  }
}
async function trang(slug: string, n: number): Promise<any> {
  const luu = path.join(RA, 'trang', `${slug}-${n}.json`);
  try { return JSON.parse(await readFile(luu, 'utf8')); } catch {}
  const h = (await tai(`${GOC}/${slug}${n > 1 ? `?page=${n}` : ''}`))?.toString('utf8');
  const m = h && /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
  if (!m) throw new Error(`Trang ${slug} ${n} không có dữ liệu, có thể website đã đổi cấu trúc.`);
  const d = JSON.parse(m[1]).props.pageProps.categoryData;
  await writeFile(luu, JSON.stringify({ products: d.products, pagination: d.pagination, tree: d.categoryTree.mappingCategories.map(({ name, slug }: any) => ({ name, slug })) }));
  await nghi(800);
  return d.categoryTree.mappingCategories ? { ...d, tree: d.categoryTree.mappingCategories } : d;
}

async function main() {
await mkdir(path.join(RA, 'trang'), { recursive: true });
await mkdir(path.join(RA, 'anh'), { recursive: true });
const nhoms = (await trang('rau-cu-qua', 1)).tree.filter((n: any) => !BO_NHOM.has(n.slug));
const mon = new Map<string, HangNhapNgoai & { anhGoc: string }>();
for (const nh of nhoms) {
  let cuoi = 1;
  for (let n = 1; n <= Math.min(cuoi, TRANG); n++) {
    const d = await trang(nh.slug, n);
    cuoi = d.pagination.last_page;
    for (const p of d.products ?? []) for (const v of p.variants ?? []) {
      const ten = String(v.name ?? p.name).trim(), ma = String(v.sku ?? '').trim();
      // Bỏ combo, quà và hàng nguyên thùng: tiệm bán lẻ từng món.
      if (!ma || /^OL/i.test(ma) || /^(combo|set|thùng|giỏ quà|(bộ )?hộp quà|mâm)(?=\s|$)/i.test(ten) || /combo|thùng/i.test(v.unit?.name ?? '')) continue;
      const gia = Number(v.originalPrice ?? v.price);
      if (!Number.isInteger(gia) || gia < 500 || mon.has(ma)) continue;
      mon.set(ma, { sourceId: ma, name: ten, price: gia, category: nh.name.trim(), barcode: /^(\d{8}|\d{12,14})$/.test(ma) ? ma : '', unit: String(v.unit?.name ?? '').trim(), url: `${GOC}/${p.subCate || nh.slug}/${v.slug ?? p.slug}`, anhGoc: v.thumbnail || p.thumbnail || '' });
    }
  }
  console.log(`${nh.name}: ${cuoi} trang, tổng ${mon.size} món`);
}
let loiAnh = 0, xong = 0;
const hang = [...mon.values()];
const viec = hang.entries();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const [, m] of viec) {
    const ten = createHash('sha1').update(m.sourceId).digest('hex').slice(0, 16) + '.webp', f = path.join(RA, 'anh', ten);
    try {
      if (!(await stat(f).catch(() => null))) {
        const b = m.anhGoc ? await tai(m.anhGoc) : null;
        if (!b || b.subarray(8, 12).toString() !== 'WEBP') throw new Error('không phải ảnh');
        await writeFile(f + '.tam', b); await rename(f + '.tam', f);
        await nghi(100);
      }
      m.imageUrl = `/anh/${ten}`;
    } catch { loiAnh++; m.imageUrl = ''; }
    if (++xong % 500 === 0) console.log(`Ảnh: ${xong}/${hang.length}`);
  }
}));
await writeFile(path.join(RA, 'hang.json'), JSON.stringify(hang.map(({ anhGoc: _, ...m }) => m), null, 1));
console.log(`Xong: ${hang.length} món, ${loiAnh} món không có ảnh. File: ${path.join(RA, 'hang.json')}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
