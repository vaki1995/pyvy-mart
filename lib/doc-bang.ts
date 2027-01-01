import { LoiNghiepVu, type HangNhapNgoai } from './nghiep-vu';

function tachCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ''), dau = t.slice(0, t.indexOf('\n') >>> 0);
  const sep = [';', '\t', ','].reduce((a, b) => (dau.split(b).length > dau.split(a).length ? b : a), ',');
  const rows: string[][] = [[]];
  let o = '', trong = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (trong) { if (c === '"') { if (t[i + 1] === '"') { o += '"'; i++; } else trong = false; } else o += c; }
    else if (c === '"') trong = true;
    else if (c === sep) { rows.at(-1)!.push(o); o = ''; }
    else if (c === '\n') { rows.at(-1)!.push(o.replace(/\r$/, '')); o = ''; rows.push([]); }
    else o += c;
  }
  rows.at(-1)!.push(o);
  return rows.filter((r) => r.some((x) => x.trim()));
}
export const khongDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const COT: [keyof HangNhapNgoai, RegExp][] = [
  ['barcode', /ma vach|barcode/], ['sourceId', /^(ma hang|ma san pham|ma|sku|id)\b/], ['name', /^(ten|hang hoa|san pham|name)/], ['cost', /gia (von|nhap)|^cost/],
  ['price', /gia ban|^gia$|^price/], ['category', /nhom|danh muc|category/], ['unit', /don vi|dvt|unit/], ['brand', /thuong hieu|brand/], ['imageUrl', /anh|image/], ['stock', /^(ton|so luong|stock)/], ['description', /mo ta|description/],
];
const soVN = (s: string) => { const t = s.replace(/[^\d.,-]/g, ''); return Math.round(Number(/^-?\d{1,3}([.,]\d{3})+$/.test(t) ? t.replace(/[.,]/g, '') : t.replace(',', '.'))); };

/** Đọc file JSON do công cụ lấy dữ liệu tạo ra, hoặc CSV xuất từ phần mềm khác (nhận cột theo tên tiếng Việt). */
export function docBang(ten: string, text: string): HangNhapNgoai[] {
  if (/\.json$/i.test(ten)) {
    let j: unknown;
    try { j = JSON.parse(text); } catch { throw new LoiNghiepVu('File JSON bị hỏng.'); }
    if (!Array.isArray(j)) throw new LoiNghiepVu('File JSON cần là một danh sách món hàng.');
    return j as HangNhapNgoai[];
  }
  if (!/\.(csv|txt)$/i.test(ten)) throw new LoiNghiepVu('Dùng file CSV hoặc JSON. Với Excel, chọn Lưu thành… CSV UTF-8.');
  const [dau, ...rows] = tachCsv(text);
  const cot = new Map<keyof HangNhapNgoai, number>();
  dau?.forEach((h, i) => { const c = COT.find(([k, re]) => !cot.has(k) && re.test(khongDau(h))); if (c) cot.set(c[0], i); });
  if (!cot.has('name') || !cot.has('price')) throw new LoiNghiepVu('File cần có cột Tên và cột Giá bán.');
  return rows.map((r) => {
    const g = (k: keyof HangNhapNgoai) => (cot.has(k) ? (r[cot.get(k)!] ?? '').trim() : '');
    return { sourceId: g('sourceId') || g('barcode') || khongDau(g('name')), name: g('name'), price: soVN(g('price')), cost: g('cost') ? soVN(g('cost')) : undefined, stock: g('stock') ? soVN(g('stock')) : undefined, barcode: g('barcode'), category: g('category'), unit: g('unit'), brand: g('brand'), imageUrl: g('imageUrl'), description: g('description') };
  });
}

/** Tách câu tìm thành các mẫu LIKE không dấu, mọi từ đều phải có trong tên. */
export const tuKhoa = (q: string) => khongDau(q.normalize('NFC')).split(/\s+/).filter(Boolean).map((t) => `%${t.replace(/[\\%_]/g, '\\$&')}%`);
/** Cụm từ đã bỏ dấu, dùng để xếp món khớp nguyên cụm từ đầu chữ lên trước. */
export const cumTu = (q: string) => khongDau(q.normalize('NFC')).replace(/\s+/g, ' ');
/** Khớp nguyên cụm từ đầu chữ thì lên trước. `n` là số thứ tự tham số của cumTu(q). */
export const xepTim = (n: number, cot = 'name_search') => `(strpos(' ' || ${cot}, ' ' || $${n}::text) > 0) desc`;
/** Cụm từ càng gần đầu tên càng lên trước. */
export const xepViTri = (n: number, cot = 'name_search') => `nullif(strpos(' ' || ${cot}, ' ' || $${n}::text), 0) nulls last`;
