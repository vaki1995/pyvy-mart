import { luuHang } from '@/app/actions';
import { Form } from './form';
import { so } from '@/lib/nhan';
import type { Row } from '@/lib/db';

/** Form của hàng tạp hóa, món nước và nguyên liệu. Mỗi loại chỉ hiện ô của loại đó. */
export function FormHang({ p, nhoms, loai, ma }: { p?: Row; nhoms: Row[]; loai?: string; ma?: string }) {
  const k = p?.kind ?? loai ?? 'hang', nuoc = k === 'nuoc', nl = k === 'nguyen_lieu', hang = !nuoc && !nl;
  return <Form action={luuHang.bind(null, p?.id ?? null)} nut={p ? 'Lưu thay đổi' : 'Thêm món'}>
    <input type="hidden" name="kind" value={k} />
    <label className="f">{nl ? 'Tên nguyên liệu' : 'Tên món'}<input name="name" defaultValue={p?.name} required /></label>
    <div className="doi">{nl ? <input type="hidden" name="price" value={p?.price ?? 0} /> : <label className="f">Giá bán<input name="price" inputMode="numeric" defaultValue={p && so(p.price)} required /></label>}
      <label className="f">{nl ? 'Giá vốn một đơn vị' : 'Giá vốn'}<input key={p?.cost} name="cost" inputMode="numeric" defaultValue={p && so(p.cost)} />{nuoc && <small>Chỉ dùng khi chưa có công thức</small>}</label>
      {!nuoc && <label className="f">Mã vạch<input name="barcode" defaultValue={p?.barcode ?? ma ?? ''} /></label>}<label className="f">Đơn vị<input name="unit" defaultValue={p?.unit ?? (nuoc ? 'Ly' : '')} placeholder={nl ? 'g, ml, cái' : 'Hộp 1 lít'} required={nl} /></label>
      {!nl && <><label className="f">Nhóm<select key={p?.category_id} name="category" defaultValue={p?.category_id ?? ''}><option value="">Chưa xếp nhóm</option>{nhoms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="f">Hoặc nhóm mới<input key={p?.category_id} name="categoryNew" /></label></>}
      {hang && <label className="f">Nhóm con<input name="subgroup" defaultValue={p?.subgroup} placeholder="Rau xanh" /></label>}
      {hang && <label className="f">Thương hiệu<input name="brand" defaultValue={p?.brand} /></label>}{!nuoc && <label className="f">Báo khi còn từ<input name="minStock" inputMode="numeric" defaultValue={p?.min_stock ?? 5} /></label>}
      {!p && !nuoc && <label className="f">Đang có trong tiệm<input name="stock" inputMode="numeric" defaultValue="0" /></label>}</div>
    <div className="doi" key={p?.image_url}><label className="f">Tải ảnh lên<input type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label><label className="f">Hoặc link ảnh<input name="imageUrl" defaultValue={p?.image_url} placeholder="https://" /></label></div>
    {!nl && <label className="f">Mô tả cho khách đọc<textarea name="description" rows={3} defaultValue={p?.description} /></label>}
    <div className="hang" style={{ gap: 24 }}><label className="tick"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} />{nl ? 'Đang dùng' : 'Đang bán'}</label>{!nl && <label className="tick"><input type="checkbox" name="online" defaultChecked={p?.online ?? nuoc} />Hiện trên app và website</label>}</div>
  </Form>;
}
