import { congNgay, docBaoCao, homNay, laNgay } from '@/lib/bao-cao';
import { getDb } from '@/lib/db';
import { nguoiDung } from '@/lib/phien';
// Ô chữ bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức, nên thêm dấu nháy.
const o = (v: string | number) => (typeof v === 'number' ? String(v) : `"${v.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`);
export async function GET(r: Request) {
  const u = await nguoiDung();
  if (u?.role !== 'owner') return new Response('Cần tài khoản chủ tiệm.', { status: 403 });
  const q = new URL(r.url).searchParams, den = laNgay(q.get('den') ?? '') ? q.get('den')! : homNay(), d = laNgay(q.get('tu') ?? '') ? q.get('tu')! : den, tu = d > den ? den : congNgay(d, 366) < den ? congNgay(den, -366) : d;
  const b = await docBaoCao(await getDb(), tu, den);
  const dong: (string | number)[][] = [['Ngày', 'Số đơn', 'Tạp hóa', 'Nước và cà phê', 'Hàng trả lại', 'Doanh thu'], ...b.ngay.map((n) => [n.ngay, n.don, n.hang, n.nuoc, n.tra, n.thu]), [], ['Món', 'Số lượng', 'Doanh thu', 'Lãi gộp'], ...b.mon.map((m) => [m.name, m.sl, m.thu, m.lai])];
  return new Response('\ufeff' + dong.map((x) => x.map(o).join(',')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="bao-cao-${tu}-${den}.csv"`, 'Cache-Control': 'no-store' } });
}
