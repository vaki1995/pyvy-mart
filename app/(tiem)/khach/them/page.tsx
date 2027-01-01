import { FormKhach } from '@/components/form-khach';
import { canDangNhap } from '@/lib/phien';
export const metadata = { title: 'Thêm khách' };
export default async function Page() { await canDangNhap(); return <><h1>Thêm khách</h1><div className="o" style={{ maxWidth: 560 }}><FormKhach /></div></>; }
