import type { Db } from './db';

const VN = `at time zone 'Asia/Ho_Chi_Minh'`;
export const homNay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
export const congNgay = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);
export const laNgay = (s?: string): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export type Tong = { thu: number; don: number; lai: number; hang: number; nuoc: number; tra: number; giam: number; giao: number };
export type Ngay = { ngay: string; don: number; hang: number; nuoc: number; thu: number; tra: number };
/**
 * Doanh thu = tổng đơn không hủy trừ tiền hàng khách trả lại. Ngày bán tính theo lúc tạo đơn, ngày trả theo lúc nhận hàng trả.
 * Lãi gộp = doanh thu trừ phí giao, trừ vốn món đã bán, cộng lại vốn của món trả còn nhập kho được.
 * Tạp hóa và nước chia theo giá trị món, chưa trừ giảm giá chung của đơn.
 */
export async function docBaoCao(db: Db, tu: string, den: string) {
  const k = (c: string) => `(${c} ${VN})::date between $1::date and $2::date`, p = [tu, den];
  const [[o], ngay, [i], [r], kenh, tra, mon] = await Promise.all([
    db.q(`select coalesce(sum(total),0)::bigint thu, count(*)::int don, coalesce(sum(shipping_fee),0)::bigint giao, coalesce(sum(discount+voucher_discount+points_discount),0)::bigint giam from orders where status<>'huy' and ${k('created_at')}`, p),
    db.q<Ngay>(`select d::date::text ngay, coalesce(o.don,0)::int don, coalesce(o.thu,0)::bigint - coalesce(r.tra,0)::bigint thu, coalesce(i.hang,0)::bigint hang, coalesce(i.nuoc,0)::bigint nuoc, coalesce(r.tra,0)::bigint tra from generate_series($1::date,$2::date,'1 day') d
      left join (select (created_at ${VN})::date n, count(*) don, sum(total) thu from orders where status<>'huy' and ${k('created_at')} group by 1) o on o.n=d::date
      left join (select (o.created_at ${VN})::date n, sum(i.price*i.qty) filter (where i.kind<>'nuoc') hang, sum(i.price*i.qty) filter (where i.kind='nuoc') nuoc from order_items i join orders o on o.id=i.order_id where o.status<>'huy' and ${k('o.created_at')} group by 1) i on i.n=d::date
      left join (select (created_at ${VN})::date n, sum(refund) tra from returns where ${k('created_at')} group by 1) r on r.n=d::date order by 1`, p),
    db.q(`select coalesce(sum(i.price*i.qty) filter (where i.kind<>'nuoc'),0)::bigint hang, coalesce(sum(i.price*i.qty) filter (where i.kind='nuoc'),0)::bigint nuoc, coalesce(sum(i.cost*i.qty),0)::bigint von, count(distinct i.product_id) filter (where i.cost=0)::int thieu_von from order_items i join orders o on o.id=i.order_id where o.status<>'huy' and ${k('o.created_at')}`, p),
    db.q(`select coalesce((select sum(refund) from returns where ${k('created_at')}),0)::bigint tra, coalesce((select sum(x.qty*i.cost) from return_items x join returns r on r.id=x.return_id join order_items i on i.id=x.order_item_id where x.restock and ${k('r.created_at')}),0)::bigint von`, p),
    db.q<{ channel: string; don: number; thu: number }>(`select channel, count(*)::int don, sum(total)::bigint thu from orders where status<>'huy' and ${k('created_at')} group by 1 order by 3 desc`, p),
    db.q<{ payment: string; don: number; thu: number; chua: number }>(`select payment, count(*)::int don, sum(total)::bigint thu, coalesce(sum(total-return_credit) filter (where not paid),0)::bigint chua from orders where status<>'huy' and ${k('created_at')} group by 1 order by 3 desc`, p),
    db.q<{ id: number; name: string; kind: string; sl: number; thu: number; lai: number; image_url: string }>(`select p.id, p.name, p.kind, p.image_url, sum(i.qty - i.returned)::int sl, sum(i.price*(i.qty-i.returned))::bigint thu, sum((i.price-i.cost)*(i.qty-i.returned))::bigint lai from order_items i join orders o on o.id=i.order_id join products p on p.id=i.product_id where o.status<>'huy' and ${k('o.created_at')} group by p.id having sum(i.qty-i.returned) > 0 order by thu desc limit 30`, p),
  ]);
  const t: Tong = { thu: o.thu - r.tra, don: o.don, lai: o.thu - o.giao - r.tra - i.von + r.von, hang: i.hang, nuoc: i.nuoc, tra: r.tra, giam: o.giam, giao: o.giao };
  return { t, ngay, kenh, tra, mon, thieuVon: i.thieu_von as number };
}
