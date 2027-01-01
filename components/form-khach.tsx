import { luuKhach } from '@/app/actions';
import { Form } from './form';
import type { Row } from '@/lib/db';
export function FormKhach({ k }: { k?: Row }) {
  return <Form action={luuKhach.bind(null, k?.id ?? null)} nut={k ? 'Lưu thay đổi' : 'Thêm khách'}><label className="f">Tên<input name="name" defaultValue={k?.name} required /></label><label className="f">Số điện thoại<input name="phone" inputMode="tel" defaultValue={k?.phone} required /></label><div className="doi"><label className="f">Block<input name="block" defaultValue={k?.block} /></label><label className="f">Căn hộ<input name="apartment" defaultValue={k?.apartment} placeholder="12.08" /></label></div><label className="f">Cần nhớ<textarea name="note" rows={2} defaultValue={k?.note} placeholder="Hết món thì gọi, đừng tự đổi" /></label></Form>;
}
