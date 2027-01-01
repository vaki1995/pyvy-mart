import { tien } from '@/lib/nghiep-vu';
import { noiDungQr, tenNganHang, veQr, type TaiKhoan } from '@/lib/vietqr';

export function MaQr({ tk, soTien, loiNhan }: { tk: TaiKhoan; soTien: number; loiNhan: string }) {
  const { size, d } = veQr(noiDungQr(tk, soTien, loiNhan));
  return <div style={{ textAlign: 'center' }}><svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label={`Mã VietQR ${tien(soTien)}`} shapeRendering="crispEdges" style={{ width: '100%', maxWidth: 240, background: '#fff' }}><path d={d} fill="#000" /></svg>
    <div><b>{tk.ten}</b><br />{tenNganHang(tk.bin)} {tk.so}<br />{tien(soTien)}, nội dung {loiNhan}</div></div>;
}
