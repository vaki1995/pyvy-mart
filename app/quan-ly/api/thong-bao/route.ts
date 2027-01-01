import { getDb } from '@/lib/db';
import { docCaiDat, HOM_NAY } from '@/lib/nghiep-vu';
import { luc, tien } from '@/lib/nhan';
import { nguoiDung } from '@/lib/phien';

export type Viec = { khoa: string; chu: string; phu: string; link: string; keu?: boolean };
export async function GET() {
  const u = await nguoiDung();
  if (!u) return new Response(null, { status: 401 });
  const db = await getDb(), chu = u.role === 'owner', { baoHan } = await docCaiDat(db);
  const [don, tien_, [d], vc] = await Promise.all([
    db.q(`select id, deliver_to, total, created_at, channel from orders where status='moi' and channel in ('app','website') order by id desc limit 20`),
    db.q(`select id, deliver_to, total from orders where payment='vietqr' and not paid and status in ('moi','dang_soan','dang_giao') order by id limit 10`),
    db.q(`select (select count(*)::int from orders where brew='cho' and status<>'huy') pha,
      (select count(*)::int from products where active and kind<>'nuoc' and stock <= min_stock and exists (select 1 from stock_moves m where m.product_id=products.id)) het,
      (select count(*)::int from lots where qty > 0 and expires_on < ${HOM_NAY}) qua,
      (select count(*)::int from lots where qty > 0 and expires_on between ${HOM_NAY} and ${HOM_NAY} + $1::int) han,
      (select count(*)::int from customers where not verified and password_hash is not null) khach,
      (select count(*)::int from returns where method='doi_hang' and used_order_id is null) doi,
      (select count(*)::int from purchases where status='nhap_tam') phieu,
      exists (select 1 from shifts where closed_at is null) ca`, [baoHan]),
    chu ? db.q(`select code, ends_at from vouchers where active and ends_at between now() and now() + interval '3 days'`) : [],
  ]);
  const v: Viec[] = [
    ...don.map((o) => ({ khoa: `don-${o.id}`, chu: `Đơn mới từ ${o.channel === 'app' ? 'app' : 'website'}: ${o.deliver_to}`, phu: `Đơn ${o.id}, ${tien(o.total)}, ${luc(o.created_at)}`, link: `/quan-ly/don-hang/${o.id}`, keu: true })),
    ...tien_.map((o) => ({ khoa: `tien-${o.id}`, chu: `Kiểm tra chuyển khoản đơn ${o.id}`, phu: `${tien(o.total)}, ${o.deliver_to || 'tại quầy'}`, link: `/quan-ly/don-hang/${o.id}` })),
    ...(d.pha ? [{ khoa: 'pha', chu: `${d.pha} đơn nước chờ pha`, phu: 'Mở màn pha chế', link: '/quan-ly/pha-che' }] : []),
    ...(d.ca ? [] : [{ khoa: 'ca', chu: 'Chưa mở ca', phu: 'Mở ca để cuối ngày đối tiền mặt', link: '/quan-ly/ca-lam' }]),
    ...(d.doi ? [{ khoa: 'doi', chu: `${d.doi} phiếu đổi chưa dùng`, phu: 'Khách đã trả món nhưng chưa lấy món khác', link: '/quan-ly/doi-tra' }] : []),
    ...(d.het ? [{ khoa: 'het', chu: `${d.het} món sắp hết`, phu: 'Xem tồn kho', link: '/quan-ly/kho?loc=sap-het' }] : []),
    ...(d.qua ? [{ khoa: 'qua', chu: `${d.qua} lô đã quá hạn`, phu: 'Lấy khỏi kệ và trừ kho', link: '/quan-ly/han-dung?loc=qua' }] : []),
    ...(d.han ? [{ khoa: 'han', chu: `${d.han} lô sắp hết hạn`, phu: `Trong ${baoHan} ngày tới`, link: '/quan-ly/han-dung' }] : []),
    ...(d.khach ? [{ khoa: 'khach', chu: `${d.khach} khách chờ xác nhận số điện thoại`, phu: 'Xác nhận xong khách mới đổi điểm được', link: '/quan-ly/khach?loc=cho' }] : []),
    ...(chu && d.phieu ? [{ khoa: 'phieu', chu: `${d.phieu} phiếu chờ nhận hàng`, phu: 'Xem phiếu nhập', link: '/quan-ly/nhap-hang' }] : []),
    ...vc.map((x) => ({ khoa: `vc-${x.code}`, chu: `Voucher ${x.code} sắp hết hạn`, phu: luc(x.ends_at), link: '/quan-ly/voucher' })),
  ];
  return Response.json(v, { headers: { 'cache-control': 'no-store' } });
}
