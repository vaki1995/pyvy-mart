import { luuHang } from '@/app/actions';
import { Form } from './form';
import { so } from '@/lib/nhan';
import type { Row } from '@/lib/db';

export function FormHang({ p, nhoms, loai, ma }: { p?: Row; nhoms: Row[]; loai?: string; ma?: string }) {
  return <Form action={luuHang.bind(null, p?.id ?? null)} nut={p ? 'Lưu thay đổi' : 'Thêm món'}>
    <label className="f">Loại<select name="kind" defaultValue={p?.kind ?? loai ?? 'hang'} key={p?.kind}><option value="hang">Hàng tạp hóa</option><option value="nuoc">Nước, cà phê pha tại tiệm</option><option value="nguyen_lieu">Nguyên liệu pha chế</option></select></label>
    <label className="f">Tên món<input name="name" defaultValue={p?.name} required /></label>
    <div className="doi"><label className="f">Giá bán<input name="price" inputMode="numeric" defaultValue={p ? so(p.price) : loai === 'nguyen_lieu' ? '0' : undefined} required /></label><label className="f">Giá vốn<input name="cost" inputMode="numeric" defaultValue={p && so(p.cost)} /></label>
      <label className="f">Mã vạch<input name="barcode" defaultValue={p?.barcode ?? ma ?? ''} /></label><label className="f">Đơn vị<input name="unit" defaultValue={p?.unit} placeholder="Hộp 1 lít" /></label>
      <label className="f">Nhóm hàng<select key={p?.category_id} name="category" defaultValue={p?.category_id ?? ''}><option value="">Chưa xếp nhóm</option>{nhoms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="f">Hoặc nhóm mới<input key={p?.category_id} name="categoryNew" /></label>
      <label className="f">Thương hiệu<input name="brand" defaultValue={p?.brand} /></label><label className="f">Báo khi còn từ<input name="minStock" inputMode="numeric" defaultValue={p?.min_stock ?? 5} /></label>
      {!p && <label className="f">Đang có trong tiệm<input name="stock" inputMode="numeric" defaultValue="0" /></label>}</div>
    <div className="doi" key={p?.image_url}><label className="f">Tải ảnh lên<input type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label><label className="f">Hoặc link ảnh<input name="imageUrl" defaultValue={p?.image_url} placeholder="https://" /></label></div>
    <label className="f">Mô tả<textarea name="description" rows={3} defaultValue={p?.description} /></label>
    <div className="hang" style={{ gap: 24 }}><label className="tick"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} />Đang bán</label><label className="tick"><input type="checkbox" name="online" defaultChecked={p?.online ?? loai === 'nuoc'} />Hiện trên app và website</label></div>
  </Form>;
}
