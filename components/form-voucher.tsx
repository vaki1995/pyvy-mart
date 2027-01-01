'use client';
import { useState } from 'react';
import type { KQ } from '@/lib/hanh-dong';
import { Form } from './form';
export function FormVoucher({ action }: { action: (k: KQ, f: FormData) => Promise<KQ> }) {
  const [k, setK] = useState('phan_tram');
  return <Form action={action} nut="Tạo voucher"><label className="f">Mã<input name="code" placeholder="CHAOCITIHOME" autoCapitalize="characters" required /></label><label className="f">Tên<input name="name" placeholder="Chào khách mới" required /></label><label className="f">Loại ưu đãi<select name="kind" value={k} onChange={(e) => setK(e.target.value)}><option value="phan_tram">Giảm theo phần trăm</option><option value="so_tien">Giảm số tiền</option><option value="phi_giao">Miễn phí giao</option></select></label>
    {k !== 'phi_giao' && <label className="f">{k === 'phan_tram' ? 'Phần trăm giảm' : 'Số tiền giảm'}<input name="value" inputMode="numeric" required /></label>}{k === 'phan_tram' && <label className="f">Giảm tối đa<input name="maxDiscount" inputMode="numeric" placeholder="Không giới hạn" /></label>}
    <label className="f">Đơn tối thiểu<input name="minOrder" inputMode="numeric" placeholder="0" /></label><div className="doi"><label className="f">Từ ngày<input type="date" name="starts" /></label><label className="f">Đến hết ngày<input type="date" name="ends" /></label><label className="f">Tổng số lượt<input name="usageLimit" inputMode="numeric" placeholder="Không giới hạn" /></label><label className="f">Mỗi khách<input name="perCustomer" inputMode="numeric" placeholder="Không giới hạn" /></label></div></Form>;
}
