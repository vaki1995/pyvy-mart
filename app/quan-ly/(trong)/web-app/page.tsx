import Link from 'next/link';
import { headers } from 'next/headers';
import { networkInterfaces } from 'node:os';
import { XemThu } from '@/components/xem-thu';
import { getDb } from '@/lib/db';
import { TREN_WORKERS } from '@/lib/moi-truong';
import { docCaiDat } from '@/lib/nghiep-vu';
import { so } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';
import { veQr } from '@/lib/vietqr';
import { BAN_WEB } from '@/lib/web';

export const metadata = { title: 'Website và app' };
/** Địa chỉ máy này trong mạng wifi của tiệm, bỏ các card mạng ảo. */
function trongMang() {
  if (TREN_WORKERS) return null;
  const ds = Object.entries(networkInterfaces()).filter(([n]) => !/vethernet|wsl|virtual|vmware|docker|tailscale|zerotier|^br-|^veth/i.test(n)).flatMap(([, x]) => (x ?? []).filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => a.address));
  return ds.find((a) => a.startsWith('192.168.')) ?? ds.find((a) => /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) ?? null;
}
export default async function Page() {
  const u = await canDangNhap(), chu = u.role === 'owner', h = await headers(), db = await getDb(), cd = await docCaiDat(db), host = h.get('host') ?? 'localhost:3000';
  const tenMay = host.replace(/:\d+$/, ''), tai = tenMay === 'localhost' || tenMay === '127.0.0.1' || /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(tenMay), ip = tai ? trongMang() : null;
  const dien = tai ? (ip ? `http://${ip}:${host.split(':')[1] ?? '80'}` : null) : `https://${host}`, qr = dien ? veQr(dien) : null;
  const [t] = await db.q(`select (select count(*)::int from products p where ${BAN_WEB} and p.kind='nuoc') nuoc, (select count(*)::int from products p where ${BAN_WEB} and p.kind='hang') hang, (select count(*)::int from products p where p.active and p.kind='hang' and p.stock > 0 and not p.online) tat, (select count(*)::int from products p where p.active and p.kind='hang' and p.online and p.stock <= 0) het, (select count(*)::int from orders where channel in ('app','website') and created_at > now() - interval '30 days' and status<>'huy') don`);
  return <><div className="hang giua"><div><h1>Website và app của khách</h1><p className="phu">Khách xem hàng, đặt giao lên căn hộ và theo dõi đơn ở đây. Đơn về thẳng mục Đơn hàng.</p></div><div className="hang">{chu && <Link className="nut vien" href="/quan-ly/web-app/trang-chu">Sửa banner và trang chủ</Link>}<a className="nut" href="/" target="_blank">Mở website</a></div></div>
    <div className="luoi">
      <section className="o"><h2>Khách đang thấy gì</h2><div className="dong"><span>Món nước và cà phê</span><b>{so(t.nuoc)}</b></div><div className="dong"><span>Hàng tạp hóa</span><b>{so(t.hang)}</b></div><div className="dong"><span>Đơn từ web và app, 30 ngày</span><b>{so(t.don)}</b></div><div className="dong"><span>Nhận đơn</span><b>{cd.nhanDonWeb ? 'Đang bật' : 'Đang tắt'}</b></div>
        {t.hang === 0 && <div className="bao kem">Website chưa hiện hàng tạp hóa. Món cần còn trong kho và được bật bán trên web.</div>}{t.tat > 0 && <p className="phu">{so(t.tat)} món còn hàng nhưng chưa bật.</p>}{t.het > 0 && <p className="phu">{so(t.het)} món đã bật nhưng kho báo hết.</p>}
        {chu && <div className="hang"><Link className="nut vien" href="/quan-ly/hang-hoa?loai=hang&web=0">Chọn hàng lên web</Link><Link className="nut vien" href="/quan-ly/nhap-hang/moi">Nhập hàng</Link><Link className="nut vien" href="/quan-ly/kho">Cho mọi món có hàng</Link></div>}</section>
      <section className="o"><h2>Mở thử trên điện thoại</h2>{qr && dien ? <div className="hang" style={{ gap: 18, flexWrap: 'nowrap', alignItems: 'flex-start' }}><svg viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`} role="img" aria-label={`Mã QR mở ${dien}`} shapeRendering="crispEdges" style={{ width: 150, flex: 'none' }}><path d={qr.d} fill="#000" /></svg><div className="cot" style={{ gap: 8, minWidth: 0 }}><b style={{ overflowWrap: 'anywhere' }}>{dien}</b><p>{tai ? 'Điện thoại dùng chung wifi với máy này rồi quét mã. Nếu không mở được, cho phép Node.js qua tường lửa Windows.' : 'Quét mã rồi bấm Cài app ở cuối trang chủ.'}</p></div></div> : <p>Máy này chưa vào mạng wifi, nên điện thoại chưa mở được.</p>}</section>
      <section className="o"><h2>Cài thành app</h2>{tai ? <p>Website này cũng là app: khách mở trên điện thoại, bấm Cài app, biểu tượng tiệm nằm trên màn hình chính. Nút cài chỉ chạy đủ khi tiệm đã đưa lên mạng với địa chỉ https. Lúc đó khách ở nhà cũng đặt được.</p> : <p>Khách mở {host} trên điện thoại rồi bấm Cài app ở cuối trang chủ. Không cần vào App Store hay Google Play.</p>}</section>
    </div>
    <XemThu /></>;
}
