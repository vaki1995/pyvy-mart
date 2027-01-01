import QRCode from 'qrcode';

export type TaiKhoan = { bin: string; so: string; ten: string };
/** Mã BIN theo danh sách của Ngân hàng Nhà nước: https://sbv.gov.vn/vi/w/bank-identification-numbers */
export const NGAN_HANG: [string, string][] = [
  ['970416', 'ACB'], ['970425', 'ABBANK'], ['970405', 'Agribank'], ['970409', 'Bac A Bank'], ['970418', 'BIDV'], ['970431', 'Eximbank'], ['970437', 'HDBank'], ['970452', 'KienlongBank'],
  ['970449', 'LPBank'], ['970422', 'MB'], ['970426', 'MSB'], ['970428', 'Nam A Bank'], ['970448', 'OCB'], ['970403', 'Sacombank'], ['970440', 'SeABank'], ['970443', 'SHB'],
  ['970407', 'Techcombank'], ['970423', 'TPBank'], ['970441', 'VIB'], ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970432', 'VPBank'],
];
export const tenNganHang = (bin: string) => NGAN_HANG.find((b) => b[0] === bin)?.[1] ?? '';

const o = (ma: string, v: string) => `${ma}${String(v.length).padStart(2, '0')}${v}`;
/** CRC-16/CCITT-FALSE, phần kiểm tra cuối mã theo chuẩn EMV QR. */
export function crc(s: string) {
  let c = 0xffff;
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
/** Nội dung mã VietQR chuyển khoản tới tài khoản, kèm số tiền và lời nhắn không dấu. */
export function noiDungQr(tk: TaiKhoan, soTien: number, loiNhan: string) {
  const nhan = loiNhan.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 25);
  const s = o('00', '01') + o('01', '12') + o('38', o('00', 'A000000727') + o('01', o('00', tk.bin) + o('01', tk.so)) + o('02', 'QRIBFTTA')) + o('53', '704') + o('54', String(soTien)) + o('58', 'VN') + o('62', o('08', nhan)) + '6304';
  return s + crc(s);
}
/** Hình mã QR dạng đường vẽ SVG, mỗi ô là một đơn vị. */
export function veQr(text: string) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules;
  let d = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
  return { size, d };
}
