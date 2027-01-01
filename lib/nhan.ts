export const TT: Record<string, { ten: string; lop: string; tiep?: string }> = {
  moi: { ten: 'Mới', lop: 'hong', tiep: 'Bắt đầu soạn' },
  dang_soan: { ten: 'Đang soạn', lop: 'kem', tiep: 'Chuyển đi giao' },
  dang_giao: { ten: 'Đang giao', lop: 'den', tiep: 'Đã giao và thu tiền' },
  hoan_tat: { ten: 'Hoàn tất', lop: 'xanh' },
  huy: { ten: 'Đã hủy', lop: 'xam' },
};
export const KENH: Record<string, string> = { quay: 'Tại quầy', dien_thoai: 'Điện thoại', app: 'App', website: 'Website' };
export const TRA: Record<string, string> = { tien_mat: 'Tiền mặt', vietqr: 'VietQR' };
export const KHO: Record<string, string> = { nhap: 'Nhập hàng', ban: 'Bán', huy_don: 'Hủy đơn, trả kho', kiem_ke: 'Kiểm kê', hao_hut: 'Hao hụt', dau_ky: 'Tồn đầu', tra_hang: 'Khách trả hàng' };
export const PHA: Record<string, { ten: string; lop: string }> = { cho: { ten: 'Chờ pha', lop: 'hong' }, dang_pha: { ten: 'Đang pha', lop: 'kem' }, xong: { ten: 'Pha xong', lop: 'xanh' } };
export const HOAN: Record<string, string> = { tien_mat: 'Trả tiền mặt', chuyen_khoan: 'Chuyển khoản lại', doi_hang: 'Đổi món khác' };
export const DIEM: Record<string, string> = { tich: 'Tích từ đơn', doi: 'Đổi vào đơn', hoan: 'Trả lại do hủy đơn', thu_hoi: 'Thu lại do hủy hoặc trả hàng', dieu_chinh: 'Chỉnh tay' };
export const PN: Record<string, { ten: string; lop: string }> = { nhap_tam: { ten: 'Chờ nhận hàng', lop: 'kem' }, da_nhan: { ten: 'Đã nhận', lop: 'xanh' }, huy: { ten: 'Đã hủy', lop: 'xam' } };
const dt = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const d = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });
export const luc = (x: Date | string) => dt.format(new Date(x));
export const ngay = (x: Date | string) => d.format(new Date(x));
/** Ngày theo giờ Việt Nam, dạng điền vào ô chọn ngày. */
export const ngayVao = (x: Date | string | null) => (x ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(x)) : '');
/** '2027-03-31' → '31/03/2027' */
export const ngayHan = (h: string) => h.split('-').reverse().join('/');
/** Nhãn số ngày còn lại của hạn dùng. */
export const conHan = (n: number) => (n < 0 ? `Quá hạn ${-n} ngày` : n === 0 ? 'Hết hạn hôm nay' : `Còn ${n} ngày`);
export const so = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export { tien } from './nghiep-vu';
