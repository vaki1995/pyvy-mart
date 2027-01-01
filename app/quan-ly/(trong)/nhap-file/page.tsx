import { nhapFile } from '@/app/actions';
import { Form } from '@/components/form';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Nhập từ file' };
export default async function Page() {
  await trangChuTiem();
  return <><h1>Nhập hàng hóa từ file</h1><div className="o" style={{ maxWidth: 720 }}><p>Dùng file CSV xuất từ phần mềm cũ hoặc Excel (chọn Lưu thành, CSV UTF-8). File cần có cột <b>Tên</b> và <b>Giá bán</b>. Các cột khác nhận được nếu có: mã hàng, mã vạch, giá vốn, tồn kho, nhóm hàng, đơn vị, thương hiệu, ảnh.</p><p>Nhập lại cùng một nguồn thì món đã có chỉ cập nhật tên, ảnh và mô tả. Giá bán, giá vốn và tồn kho của tiệm giữ nguyên.</p>
    <Form action={nhapFile} nut="Nhập vào hệ thống"><label className="f">File<input type="file" name="file" accept=".csv,.txt,.json" required /></label><label className="f">Nguồn<select name="source"><option value="pos365">POS365</option><option value="kingfoodmart">Kingfoodmart</option><option value="file">Khác</option></select></label></Form></div></>;
}
