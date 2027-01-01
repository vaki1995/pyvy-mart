import { PhieuNhap } from '@/components/phieu-nhap';
import { getDb } from '@/lib/db';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Tạo phiếu nhập' };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await trangChuTiem();
  const db = await getDb(), goiY = (await searchParams)['goi-y'];
  // Gợi ý: nhập đủ bán 7 ngày tới, ít nhất gấp đôi mức báo hết.
  const ds = goiY ? await db.q(`select p.id, p.name, p.image_url, p.stock, p.cost, greatest(1, greatest(coalesce((select sum(i.qty) from order_items i join orders o on o.id=i.order_id where i.product_id=p.id and o.status<>'huy' and o.created_at > now() - interval '7 days'),0)::int, p.min_stock * 2) - p.stock)::int can from products p where p.active and p.stock <= p.min_stock and exists (select 1 from stock_moves m where m.product_id=p.id) order by p.name limit 100`) : [];
  return <><h1>Tạo phiếu nhập</h1><PhieuNhap id={null} nccs={await db.q('select id, name from suppliers order by name')} ncc={null} ghiChu="" dau={ds.map((p) => ({ productId: p.id, name: p.name, image: p.image_url, stock: p.stock, qty: p.can, cost: p.cost, han: '' }))} /></>;
}
