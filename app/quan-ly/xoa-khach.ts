'use server';
import { getDb } from '@/lib/db';
import { chay, moi, type KQ } from '@/lib/hanh-dong';
import { canChuTiem } from '@/lib/phien';
import { xoaKhach } from '@/lib/xoa-khach';
/** Khách gọi nhờ xóa thông tin, khi không có tài khoản hoặc quên mật khẩu. */
export async function xoaThongTinKhach(id: number, _: KQ) { return chay(async () => { await canChuTiem(); await xoaKhach(await getDb(), id); moi(); return 'Đã xóa thông tin của khách.'; }); }
