/* eslint-disable @next/next/no-img-element */
import { dienChu, type DonIn, type MauIn, type ThongTin } from '@/lib/hoa-don';
import { so } from '@/lib/nhan';
import { tenNganHang, type TaiKhoan } from '@/lib/vietqr';
import { MaQr } from './ma-qr';

/** Huy hiệu tròn trên hóa đơn: nền đen, chữ trắng chạy vòng, in rõ trên giấy nhiệt. */
function HuyHieu({ tren, duoi, co }: { tren: string; duoi: string; co: number }) {
  const dai = Math.min(244, tren.length * 7.4);
  return <svg viewBox="0 0 200 200" role="img" aria-label="Logo PyVy's Mart" style={{ width: `${co}mm` }}>
    <circle cx="100" cy="100" r="99" fill="#000" />
    <path id="vt" d="M 20 100 A 80 80 0 0 1 180 100" fill="none" transform="rotate(0 100 100)" /><path id="vd" d="M 11 100 A 89 89 0 0 0 189 100" fill="none" />
    <g fill="#fff" fontFamily="Arial, sans-serif" fontWeight="700"><text fontSize="12.5" textAnchor="middle" textLength={dai} lengthAdjust="spacingAndGlyphs"><textPath href="#vt" startOffset="50%">{tren}</textPath></text><text fontSize="17" textAnchor="middle"><textPath href="#vd" startOffset="50%">{duoi}</textPath></text></g>
    <image href="/brand/logo-in.svg" x="42" y="49" width="116" height="102" />
  </svg>;
}
export function PhieuIn({ mau, don, tt, tk }: { mau: MauIn; don: DonIn; tt: ThongTin; tk: TaiKhoan | null }) {
  const gt: Record<string, string> = {
    Ten_Tiem: tt.ten.toUpperCase(), Dia_Chi: tt.diaChi, SDT: tt.sdt, SDT_Nuoc: tt.sdtNuoc, So_Don: String(don.id), Ngay: don.luc, Khach: don.khach || 'Khách lẻ', Thu_Ngan: don.thuNgan, Giao_Toi: don.giaoToi, Tong: so(don.tong), Diem_Cong: don.diemCong ? so(don.diemCong) : '', Diem_Con: don.diemCon === null ? '' : so(don.diemCon),
    Chuyen_Khoan: tk ? `THÔNG TIN CHUYỂN KHOẢN\nSTK: ${tk.so}\n${tenNganHang(tk.bin)} - ${tk.ten}` : '',
  };
  const canTra = don.tong - don.doi;
  return <div className="phieu-in" style={{ width: mau.kho === 80 ? '72mm' : '48mm', fontSize: mau.kho === 80 ? 12 : 11 }}>{mau.khoi.filter((k) => k.hien).map((k) => {
    switch (k.loai) {
      case 'logo': return <div key={k.id} style={{ textAlign: 'center' }}>{k.kieu === 'tron' ? <HuyHieu tren={k.tren} duoi={k.duoi} co={k.co} /> : <img src="/brand/logo-in-ngang.svg" alt={tt.ten} style={{ width: `${Math.min(k.co + 14, mau.kho - 12)}mm` }} />}</div>;
      case 'chu': { const d = dienChu(k.noiDung, gt); return d.length ? <div key={k.id} style={{ textAlign: k.canh, fontWeight: k.dam ? 700 : 400, fontSize: k.co, margin: '3px 0' }}>{d.map((x, i) => <div key={i}>{x || '\u00a0'}</div>)}</div> : null; }
      case 'ke': return <div key={k.id} className="ke" />;
      case 'khach': return <div key={k.id} style={{ margin: '6px 0' }}><div><b>Khách hàng:</b> {don.khach || 'Khách lẻ'} {don.sdt}</div>{don.giaoToi && <div style={{ fontSize: 17, fontWeight: 700 }}>Giao: {don.giaoToi}</div>}{don.ghiChu && <div><b>Ghi chú:</b> {don.ghiChu}</div>}{don.thuNgan && <div><b>Thu ngân:</b> {don.thuNgan}</div>}</div>;
      case 'mon': return k.kieu === 'bang' ? <table key={k.id}><thead><tr><th>Tên hàng</th><th className="p">Đ.giá</th><th className="p">SL</th><th className="p">TT</th></tr></thead><tbody>{don.mon.map((m, i) => <tr key={i}><td>{m.ten}{m.phu && <i>{m.phu}</i>}</td><td className="p">{so(m.gia)}{m.gia !== m.giaGoc && <s>{so(m.giaGoc)}</s>}</td><td className="p">{m.sl}</td><td className="p">{so(m.gia * m.sl)}</td></tr>)}</tbody></table>
        : <table key={k.id}><tbody>{don.mon.map((m, i) => <tr key={i}><td><b>{m.ten}</b>{m.phu && <i>{m.phu}</i>}<div>{m.sl} × {so(m.gia)}{m.gia !== m.giaGoc && <> <s style={{ display: 'inline' }}>{so(m.giaGoc)}</s></>}</div></td><td className="p" style={{ verticalAlign: 'bottom' }}>{so(m.gia * m.sl)}</td></tr>)}</tbody></table>;
      case 'tong': {
        const d: [string, number, boolean?][] = [['Tổng thành tiền', don.tienHang, true], ['Chiết khấu', -don.chietKhau], ['Voucher', -don.voucher], ['Đổi điểm', -don.diem], ['Phụ thu dịch vụ', don.phuThu], ['Phí giao hàng', don.phiGiao]];
        const mucDich = new Set(['Chiết khấu', 'Phụ thu dịch vụ']);
        return <div key={k.id} style={{ margin: '4px 0', fontWeight: 700 }}>{d.filter(([t, v, c]) => c || v || (k.ca0 && mucDich.has(t))).map(([t, v]) => <div className="dong" key={t}><span>{t}</span><span>{so(v || 0)}</span></div>)}
          <div className="dong" style={{ fontSize: 15, borderTop: '1px solid #000', marginTop: 3, paddingTop: 3 }}><span>Tổng cộng</span><span>{so(don.tong)}</span></div>
          {don.doi > 0 && <><div className="dong"><span>Trừ hàng đã trả</span><span>{so(-don.doi)}</span></div><div className="dong"><span>{canTra < 0 ? 'Tiệm trả lại khách' : 'Khách cần trả'}</span><span>{so(Math.abs(canTra))}</span></div></>}
          {don.khachDua !== null && canTra >= 0 && <><div className="dong"><span>Tiền khách trả</span><span>{so(don.khachDua)}</span></div><div className="dong"><span>Tiền thừa</span><span>{so(Math.max(0, don.khachDua - canTra))}</span></div></>}
          <div className="dong" style={{ fontWeight: 400 }}><span>{don.cachTra}</span><span>{don.daThu ? 'Đã thu' : 'Chưa thu'}</span></div></div>;
      }
      case 'qr': return tk && canTra > 0 && (k.khi === 'luon' || don.canQr) ? <MaQr key={k.id} tk={tk} soTien={canTra} loiNhan={`PYVY DON ${don.id}`} /> : null;
    }
  })}</div>;
}
