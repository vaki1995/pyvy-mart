import { batTatVoucher, taoVoucher } from '@/app/actions';
import { FormVoucher } from '@/components/form-voucher';
import { getDb } from '@/lib/db';
import type { Voucher } from '@/lib/nghiep-vu';
import { ngay, so, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Voucher' };
const giam = (v: Voucher) => (v.kind === 'phi_giao' ? 'Miễn phí giao' : v.kind === 'so_tien' ? `Giảm ${tien(v.value)}` : `Giảm ${v.value}%${v.max_discount ? `, tối đa ${tien(v.max_discount)}` : ''}`);
const tt = (v: Voucher): [string, string] => { const n = new Date(); return !v.active ? ['Đang tắt', 'xam'] : v.ends_at && v.ends_at <= n ? ['Hết hạn', 'xam'] : v.starts_at > n ? ['Chưa tới ngày', 'kem'] : v.usage_limit !== null && v.used >= v.usage_limit ? ['Hết lượt', 'xam'] : ['Đang chạy', 'xanh']; };
export default async function Page() {
  await trangChuTiem();
  const ds = await (await getDb()).q<Voucher & { tong: number }>(`select v.*, coalesce((select sum(voucher_discount) from orders o where o.voucher_id=v.id and o.status<>'huy'),0)::bigint tong from vouchers v order by id desc`);
  return <><h1>Voucher</h1><div className="hai"><div className="bang">{ds.length ? <table><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Hạn</th><th className="p">Đã dùng</th><th className="p">Tiền đã giảm</th><th>Trạng thái</th><th></th></tr></thead><tbody>{ds.map((v) => { const t = tt(v); return <tr key={v.id}><th>{v.code}<br /><span className="phu nho">{v.name}</span></th><td>{giam(v)}<br /><span className="phu nho">{[v.min_order ? `đơn từ ${tien(v.min_order)}` : 'mọi đơn', v.per_customer && `mỗi khách ${v.per_customer} lần`].filter(Boolean).join(', ')}</span></td><td>{v.ends_at ? ngay(v.ends_at) : 'Không hạn'}</td><td className="p">{so(v.used)}{v.usage_limit !== null && ` / ${so(v.usage_limit)}`}</td><td className="p">{tien(v.tong)}</td><td><span className={`nhan ${t[1]}`}>{t[0]}</span></td><td><form action={batTatVoucher}><input type="hidden" name="id" value={v.id} /><button className="nut nhe">{v.active ? 'Tắt' : 'Bật'}</button></form></td></tr>; })}</tbody></table> : <p className="trong">Chưa có voucher nào. Tạo mã đầu tiên ở khung bên.</p>}</div>
    <section className="o"><h2>Tạo voucher</h2><FormVoucher action={taoVoucher} key={ds.length} /></section></div></>;
}
