import type { MauIn } from '@/lib/hoa-don';
import { tien } from '@/lib/nhan';
export function TemLy({ tem, ly, don, noi, thu, tong, gio, ten }: { tem: MauIn['tem']; ly: { ten: string; phu: string; gia: number }; don: number | string; noi: string; thu: number; tong: number; gio: string; ten: string }) {
  return <div className="tem" style={{ width: `${tem.rong}mm`, height: `${tem.cao}mm` }}><div className="dong"><b>Đơn {don}{noi && `, ${noi}`}</b><b>{thu}/{tong}</b></div><div className="tem-ten">{ly.ten}</div><div className="tem-phu">{ly.phu}</div><div className="dong tem-cuoi"><span>{ten}, {gio.slice(0, 5)}</span>{tem.gia && <b>{tien(ly.gia)}</b>}</div></div>;
}
