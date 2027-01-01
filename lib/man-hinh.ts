/** Nội dung gửi sang màn hình quay về phía khách. */
export type ManHinh = {
  trang: 'cho' | 'ban' | 'xong'; luc: number;
  dong: { uid: string; ten: string; phu: string; anh: string; sl: number; tt: number }[];
  tienHang: number; giam: number; them: number; tong: number; khach: string; diem: number | null; diemCong: number; thoi: number;
  qr: { bin: string; so: string; ten: string; soTien: number; loiNhan: string } | null;
};
export const KENH_MAN_HINH = 'pyvy-man-hinh-khach';
export const MAN_HINH_TRONG: ManHinh = { trang: 'cho', luc: 0, dong: [], tienHang: 0, giam: 0, them: 0, tong: 0, khach: '', diem: null, diemCong: 0, thoi: 0, qr: null };
