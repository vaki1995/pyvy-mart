import path from 'node:path';

/** Thư mục giữ dữ liệu của tiệm trên máy. App Windows đặt PYVY_DU_LIEU để dữ liệu nằm ngoài thư mục cài đặt. */
export const duLieu = (...p: string[]) => path.join(/*turbopackIgnore: true*/ process.env.PYVY_DU_LIEU || path.join(/*turbopackIgnore: true*/ process.cwd(), '.data'), ...p);
/** Đang chạy trên Cloudflare Workers: không có ổ đĩa, mỗi yêu cầu phải mở kết nối dữ liệu riêng. */
export const TREN_WORKERS = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
/** Hệ thống dùng máy chủ dữ liệu thật, tức là có thể mở được từ bên ngoài. */
export const coMayChu = () => TREN_WORKERS || !!process.env.DATABASE_URL;
