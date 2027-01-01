/** Mẫu hóa đơn: một danh sách khối xếp từ trên xuống. Chủ tiệm bật tắt, đổi chữ, đổi thứ tự trong mục Mẫu in. */
export type Canh = 'left' | 'center' | 'right';
export type Khoi = { id: string; hien: boolean } & (
  | { loai: 'logo'; kieu: 'tron' | 'ngang'; tren: string; duoi: string; co: number }
  | { loai: 'chu'; noiDung: string; canh: Canh; dam: boolean; co: number }
  | { loai: 'ke' }
  | { loai: 'khach' }
  | { loai: 'mon'; kieu: 'bang' | 'hai_dong' }
  | { loai: 'tong'; ca0: boolean }
  | { loai: 'qr'; khi: 'chua_thu' | 'luon' }
);
export type MauIn = { kho: 58 | 80; khoi: Khoi[]; tem: { rong: number; cao: number; gia: boolean }; tuIn: boolean };
export const TEN_KHOI: Record<Khoi['loai'], string> = { logo: 'Logo', chu: 'Dòng chữ', ke: 'Đường kẻ', khach: 'Khách và thu ngân', mon: 'Danh sách món', tong: 'Tổng tiền', qr: 'Mã VietQR' };
export type ThongTin = { ten: string; diaChi: string; sdt: string; sdtNuoc: string };
export const THONG_TIN: ThongTin = { ten: "PyVy's Mart", diaChi: 'C006, Block C, Chung cư Citihome, Phường Cát Lái, TP. Hồ Chí Minh', sdt: '0786396688', sdtNuoc: '0386894557' };
export const MAU_GOC: MauIn = {
  kho: 80, tuIn: true, tem: { rong: 50, cao: 30, gia: false },
  khoi: [
    { id: 'logo', loai: 'logo', hien: true, kieu: 'tron', tren: 'GIAO HÀNG TẬN NƠI - NỘI KHU CITIHOME', duoi: '0786.39.66.88', co: 34 },
    { id: 'ten', loai: 'chu', hien: true, noiDung: '{Ten_Tiem}', canh: 'center', dam: true, co: 17 },
    { id: 'dia-chi', loai: 'chu', hien: true, noiDung: '{Dia_Chi}\nSĐT: {SDT}', canh: 'center', dam: true, co: 12 },
    { id: 'ke1', loai: 'ke', hien: true },
    { id: 'tieu-de', loai: 'chu', hien: true, noiDung: 'HÓA ĐƠN BÁN HÀNG\nSố {So_Don}\nNgày: {Ngay}', canh: 'center', dam: true, co: 13 },
    { id: 'uu-dai', loai: 'chu', hien: false, noiDung: 'Dòng ưu đãi hoặc lời nhắn của tiệm', canh: 'center', dam: true, co: 13 },
    { id: 'khach', loai: 'khach', hien: true },
    { id: 'mon', loai: 'mon', hien: true, kieu: 'bang' },
    { id: 'tong', loai: 'tong', hien: true, ca0: false },
    { id: 'ke2', loai: 'ke', hien: true },
    { id: 'ck', loai: 'chu', hien: true, noiDung: '{Chuyen_Khoan}', canh: 'center', dam: true, co: 12 },
    { id: 'qr', loai: 'qr', hien: true, khi: 'chua_thu' },
    { id: 'cam-on', loai: 'chu', hien: true, noiDung: 'Xin cảm ơn, hẹn gặp lại quý khách', canh: 'center', dam: true, co: 12 },
  ],
};
export const O_DIEN: [string, string][] = [['{Ten_Tiem}', 'Tên tiệm'], ['{Dia_Chi}', 'Địa chỉ'], ['{SDT}', 'Số điện thoại'], ['{SDT_Nuoc}', 'Số đặt nước'], ['{So_Don}', 'Số đơn'], ['{Ngay}', 'Ngày giờ'], ['{Khach}', 'Tên khách'], ['{Thu_Ngan}', 'Thu ngân'], ['{Giao_Toi}', 'Căn hộ giao tới'], ['{Tong}', 'Tổng tiền'], ['{Diem_Cong}', 'Điểm được cộng'], ['{Diem_Con}', 'Điểm hiện có'], ['{Chuyen_Khoan}', 'Tài khoản ngân hàng']];
/** Thay {Ô_Điền} bằng giá trị. Dòng nào chỉ gồm ô trống thì bỏ cả dòng. */
export function dienChu(mau: string, gt: Record<string, string>) {
  return mau.split('\n').flatMap((d) => {
    const o = [...d.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    const r = d.replace(/\{(\w+)\}/g, (g, k) => gt[k] ?? g);
    return o.length && o.every((k) => gt[k] === '') ? [] : r.split('\n');
  });
}
/** Gộp mẫu đã lưu với mẫu gốc và bỏ giá trị lạ, vì nội dung này do trình duyệt gửi lên. */
export function soatMau(v: unknown): MauIn {
  const m = (v && typeof v === 'object' ? v : {}) as Partial<MauIn>, so = (x: unknown, a: number, b: number, g: number) => (typeof x === 'number' && x >= a && x <= b ? Math.round(x) : g), chu = (x: unknown, n: number) => String(x ?? '').slice(0, n);
  const khoi = Array.isArray(m.khoi) ? m.khoi.slice(0, 40).flatMap((k: any, i): Khoi[] => {
    const c = { id: chu(k?.id || `k${i}`, 30), hien: k?.hien !== false };
    switch (k?.loai) {
      case 'logo': return [{ ...c, loai: 'logo', kieu: k.kieu === 'ngang' ? 'ngang' : 'tron', tren: chu(k.tren, 60), duoi: chu(k.duoi, 30), co: so(k.co, 15, 60, 34) }];
      case 'chu': return [{ ...c, loai: 'chu', noiDung: chu(k.noiDung, 600), canh: ['left', 'right'].includes(k.canh) ? k.canh : 'center', dam: !!k.dam, co: so(k.co, 9, 32, 12) }];
      case 'ke': case 'khach': return [{ ...c, loai: k.loai }];
      case 'mon': return [{ ...c, loai: 'mon', kieu: k.kieu === 'hai_dong' ? 'hai_dong' : 'bang' }];
      case 'tong': return [{ ...c, loai: 'tong', ca0: !!k.ca0 }];
      case 'qr': return [{ ...c, loai: 'qr', khi: k.khi === 'luon' ? 'luon' : 'chua_thu' }];
      default: return [];
    }
  }) : MAU_GOC.khoi;
  return { kho: m.kho === 58 ? 58 : 80, tuIn: m.tuIn ?? true, khoi, tem: { rong: so(m.tem?.rong, 30, 80, 50), cao: so(m.tem?.cao, 20, 80, 30), gia: !!m.tem?.gia } };
}
export type DonIn = {
  id: number | string; luc: string; khach: string; sdt: string; thuNgan: string; giaoToi: string; ghiChu: string;
  mon: { ten: string; phu: string; gia: number; giaGoc: number; sl: number }[];
  tienHang: number; chietKhau: number; phuThu: number; phiGiao: number; voucher: number; diem: number; tong: number; doi: number; khachDua: number | null; cachTra: string; daThu: boolean; diemCong: number; diemCon: number | null; canQr: boolean;
};
export const DON_MAU: DonIn = {
  id: 1042, luc: '18:04 01/01/2027', khach: 'Chị Lan', sdt: '0900000000', thuNgan: 'Admin', giaoToi: 'C-12.08', ghiChu: '',
  mon: [{ ten: 'Bia Heineken 250ml', phu: '', gia: 430000, giaGoc: 430000, sl: 1 }, { ten: 'Trà sữa khoai môn', phu: 'Ít đường, Ít đá, Bánh flan. Để riêng trân châu', gia: 40000, giaGoc: 40000, sl: 2 }],
  tienHang: 510000, chietKhau: 10000, phuThu: 0, phiGiao: 5000, voucher: 0, diem: 0, tong: 505000, doi: 0, khachDua: 600000, cachTra: 'Tiền mặt', daThu: true, diemCong: 50, diemCon: 250, canQr: false,
};
