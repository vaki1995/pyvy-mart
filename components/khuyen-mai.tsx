'use client';
import { useState } from 'react';
import { boKhuyenMai, datKhuyenMai, type MonTim } from '@/app/actions';
import { so, tien } from '@/lib/nhan';
import { Anh } from './anh';
import { Form } from './form';
import { TimHang } from './quay/tim-hang';

type Dau = { gia: number | null; tu: string; den: string };
/** Ô đặt giá khuyến mãi cho một món. */
export function OKhuyenMai({ id, gia, von, dau }: { id: number; gia: number; von: number; dau?: Dau }) {
  const [v, setV] = useState(dau?.gia ? so(dau.gia) : ''), n = Number(v.replace(/\D/g, '')) || 0;
  return <><Form action={datKhuyenMai.bind(null, id)} nut={dau?.gia ? 'Lưu khuyến mãi' : 'Đặt khuyến mãi'}><div className="hang">{[10, 20, 30, 50].map((p) => <button key={p} type="button" className="chip vien nho" onClick={() => setV(so(Math.round((gia * (100 - p)) / 100 / 500) * 500))}>Giảm {p}%</button>)}</div><label className="f">Giá khuyến mãi<input name="gia" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} required /><small>Giá thường {tien(gia)}{n > 0 && n < gia && `, khách tiết kiệm ${tien(gia - n)}`}{n > 0 && von > 0 && n < von && `. Thấp hơn giá vốn ${tien(von)}`}</small></label><div className="doi"><label className="f">Từ ngày<input type="date" name="tu" defaultValue={dau?.tu} /><small>Để trống là từ bây giờ</small></label><label className="f">Đến hết ngày<input type="date" name="den" defaultValue={dau?.den} /><small>Để trống là tới khi bỏ</small></label></div></Form>{dau?.gia && <Form action={boKhuyenMai.bind(null, id)} nut="Bỏ khuyến mãi" lop="vien" />}</>;
}
export function ThemKhuyenMai({ dau }: { dau: { id: number; name: string; image_url: string; price: number; cost: number } | null }) {
  const [m, setM] = useState(dau);
  return <section className="o"><h2>Thêm món khuyến mãi</h2><TimHang loai="ban" tuDong={!dau} chon={(x: MonTim) => setM({ ...x, price: x.goc })} />{m && <><div className="mon"><Anh src={m.image_url} /><b>{m.name}</b></div><OKhuyenMai key={m.id} id={m.id} gia={m.price} von={m.cost} /></>}</section>;
}
