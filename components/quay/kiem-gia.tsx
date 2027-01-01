'use client';
import { useState } from 'react';
import { ngayHan, tien } from '@/lib/nhan';
import { Anh } from '../anh';
import { Hop } from '../hop';
import { TimHang, type MonTim } from './tim-hang';

export function KiemGia({ dong, them, chu }: { dong: () => void; them: (m: MonTim) => void; chu: boolean }) {
  const [m, setM] = useState<MonTim | null>(null);
  return <Hop ten="Kiểm giá" dong={dong}><div style={{ minHeight: 380 }} className="cot"><TimHang chon={setM} nhan="Quét mã vạch hoặc gõ tên" />
    {m ? <><div className="hang" style={{ gap: 18, flexWrap: 'nowrap' }}><Anh src={m.image_url} lon /><div><b style={{ fontSize: 19 }}>{m.name}</b><div className="phu">{[m.unit, m.nhom, m.barcode].filter(Boolean).join(', ')}</div></div></div>
      <div className="so" style={{ fontSize: 52 }}>{tien(m.price)}</div>
      {m.kind !== 'nuoc' && <div className="dong"><span>Còn trong tiệm</span><b>{m.stock}</b></div>}{m.han && <div className="dong"><span>Hạn dùng gần nhất</span><b>{ngayHan(m.han)}</b></div>}{chu && m.cost > 0 && <div className="dong"><span>Giá vốn</span><b>{tien(m.cost)}</b></div>}
      <button type="button" className="nut" onClick={() => them(m)}>Thêm vào đơn đang bán</button></> : <p className="phu">Quét thử một món để xem giá và số còn. Đơn đang bán không thay đổi.</p>}</div></Hop>;
}
