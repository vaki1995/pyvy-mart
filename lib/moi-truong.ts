/** Đang chạy trên Cloudflare Workers: không có ổ đĩa, mỗi yêu cầu phải mở kết nối dữ liệu riêng. */
export const TREN_WORKERS = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
/** Hệ thống dùng máy chủ dữ liệu thật, tức là có thể mở được từ bên ngoài. */
export const coMayChu = () => TREN_WORKERS || !!process.env.DATABASE_URL;
