import Link from 'next/link';
import { Anh } from '@/components/anh';
import { getDb } from '@/lib/db';
import { so, tien, KENH } from '@/lib/nhan';
import { docCaiDat, HOM_NAY } from '@/lib/nghiep-vu';
import { docBaoCao, homNay } from '@/lib/bao-cao';
import { canDangNhap } from '@/lib/phien';

const NAY = `(created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date`;
export default async function Page() {
  const u = await canDangNhap(), db = await getDb(), { baoHan } = await docCaiDat(db);
  const [{ t }, gio, kenh, chay, [viec]] = await Promise.all([
    docBaoCao(db, homNay(), homNay()),
    db.q<{ h: number; n: number }>(`select extract(hour from created_at at time zone 'Asia/Ho_Chi_Minh')::int h, count(*)::int n from orders where status<>'huy' and ${NAY} group by 1`),
    db.q(`select channel, count(*)::int n from orders where status<>'huy' and ${NAY} group by 1 order by 2 desc`),
    db.q(`select p.id, p.name, p.image_url, sum(i.qty)::int n from order_items i join orders o on o.id=i.order_id join products p on p.id=i.product_id where o.status<>'huy' and ${NAY.replace('created_at', 'o.created_at')} group by p.id order by 4 desc limit 5`),
    db.q(`select (select count(*)::int from orders where status in ('moi','dang_soan')) cho, (select count(*)::int from orders where brew in ('cho','dang_pha') and status<>'huy') pha, (select count(*)::int from orders where payment='vietqr' and not paid and status<>'huy') ck, (select count(*)::int from customers where not verified and password_hash is not null) khach, (select count(*)::int from products where active and kind<>'nuoc' and stock <= min_stock and exists (select 1 from stock_moves m where m.product_id=products.id)) het, (select count(*)::int from purchases where status='nhap_tam') phieu, (select count(*)::int from products where active) mon, (select count(*)::int from lots where qty > 0 and expires_on <= ${HOM_NAY} + $1::int) han`, [baoHan]),
  ]);
  const cao = Math.max(1, ...gio.map((g) => g.n));
  return <>
    <div className="hang giua"><h1>Hôm nay ở tiệm</h1><div className="hang"><Link className="nut vien" href="/quan-ly/web-app">Website và app</Link><Link className="nut" href="/quan-ly/ban-hang">Bán hàng</Link></div></div>
    {viec.mon === 0 && <div className="o kem"><h2>Tiệm chưa có món hàng nào</h2><p>Nhập danh sách từ file, hoặc thêm từng món.</p><div className="hang"><Link className="nut" href="/quan-ly/nhap-file">Nhập từ file</Link><Link className="nut vien" href="/quan-ly/hang-hoa/them">Thêm một món</Link></div></div>}
    <div className="luoi">
      <Link href="/quan-ly/don-hang" className={viec.cho ? 'o do' : 'o'}><span className="so vua">{viec.cho ? `${viec.cho} đơn chờ soạn` : 'Không có đơn chờ'}</span><span>Xem đơn hàng</span></Link>
      {viec.pha > 0 && <Link href="/quan-ly/pha-che" className="o hong"><span className="so vua">{viec.pha} đơn nước chờ pha</span><span>Mở màn pha chế</span></Link>}
      {viec.ck > 0 && <Link href="/quan-ly/don-hang?loc=cho-ck" className="o"><span className="so vua">{viec.ck} đơn chờ chuyển khoản</span><span>Xem và xác nhận</span></Link>}
      {viec.khach > 0 && <Link href="/quan-ly/khach?loc=cho" className="o"><span className="so vua">{viec.khach} tài khoản chờ xác nhận</span><span>Xem khách</span></Link>}
      <Link href="/quan-ly/kho?loc=sap-het" className="o kem"><span className="so vua">{viec.het} món sắp hết</span><span>Xem tồn kho</span></Link>
      {viec.han > 0 && <Link href="/quan-ly/han-dung" className="o do"><span className="so vua">{viec.han} lô sắp hoặc đã hết hạn</span><span>Xem hạn dùng</span></Link>}
      {u.role === 'owner' && <Link href="/quan-ly/nhap-hang" className="o hong"><span className="so vua">{viec.phieu} phiếu chờ nhận hàng</span><span>Xem phiếu nhập</span></Link>}
    </div>
    <div className="luoi">
      <section className="o"><div className="hang" style={{ gap: 32 }}><div><span className="phu">Doanh thu</span><div className="so">{tien(t.thu)}</div></div><div><span className="phu">Đơn</span><div className="so">{t.don}</div></div>{u.role === 'owner' && <div><span className="phu">Lãi gộp</span><div className="so">{tien(t.lai)}</div></div>}</div>
        <div className="hang" style={{ gap: 24 }}><span><span className="phu">Tạp hóa</span> <b>{tien(t.hang)}</b></span><span><span className="phu">Nước và cà phê</span> <b>{tien(t.nuoc)}</b></span>{t.tra > 0 && <span><span className="phu">Khách trả lại</span> <b>−{tien(t.tra)}</b></span>}</div>
        <h2>Đơn theo giờ</h2><div><div className="cot-gio" role="img" aria-label={`Số đơn theo giờ: ${gio.map((g) => `${g.h} giờ ${g.n} đơn`).join(', ') || 'chưa có đơn'}`}>{Array.from({ length: 18 }, (_, i) => i + 6).map((h) => { const n = gio.find((g) => g.h === h)?.n ?? 0; return <div key={h} title={`${h} giờ: ${n} đơn`}>{n || ''}<i style={{ height: `${(n / cao) * 85}%` }} /></div>; })}</div><div className="hang nho phu" style={{ gap: 3, flexWrap: 'nowrap' }}>{Array.from({ length: 18 }, (_, i) => <span key={i} style={{ flex: 1, textAlign: 'center' }}>{i + 6}</span>)}</div></div></section>
      <div className="cot"><section className="o"><h2>Khách mua qua đâu</h2>{kenh.length ? kenh.map((k) => <div className="dong" key={k.channel}><b>{KENH[k.channel]}</b><span>{k.n} đơn</span></div>) : <p className="phu">Chưa có đơn hôm nay.</p>}</section>
        <section className="o"><h2>Bán chạy hôm nay</h2>{chay.length ? chay.map((p) => <div className="hang giua" key={p.id} style={{ flexWrap: 'nowrap' }}><span className="mon"><Anh src={p.image_url} /><b>{p.name}</b></span><span>{so(p.n)}</span></div>) : <p className="phu">Chưa bán món nào.</p>}</section></div>
    </div></>;
}
