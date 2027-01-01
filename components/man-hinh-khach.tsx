'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { KENH_MAN_HINH, MAN_HINH_TRONG, type ManHinh } from '@/lib/man-hinh';
import { so, tien } from '@/lib/nhan';
import { Anh } from './anh';
import { MaQr } from './ma-qr';

/** Màn hình nhỏ quay về phía khách. Nhận thẳng từ cửa sổ bán hàng cùng máy, hoặc hỏi máy chủ khi là máy riêng. */
export function ManHinhKhach({ ma, sdt }: { ma: string; sdt: string }) {
  const [m, setM] = useState<ManHinh>(MAN_HINH_TRONG), truc = useRef(0), cuoi = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const nhan = (x: ManHinh) => setM((c) => (x?.trang && x.luc >= c.luc ? x : c)), k = new BroadcastChannel(KENH_MAN_HINH);
    k.onmessage = (e) => { if (e.data !== 'hoi') { truc.current = Date.now(); nhan(e.data); } };
    k.postMessage('hoi');
    let dung = false, h: ReturnType<typeof setTimeout>;
    const hoi = async () => {
      // Đã có cửa sổ cùng máy gửi thẳng thì không cần hỏi máy chủ.
      if (ma && !truc.current) try { const r = await fetch(`/api/man-hinh?ma=${ma}`, { cache: 'no-store' }); if (r.ok) { const x = await r.json(); if (x.trang) nhan(x); } } catch {}
      if (!dung) h = setTimeout(hoi, 1200);
    };
    void hoi();
    return () => { dung = true; clearTimeout(h); k.close(); };
  }, [ma]);
  useEffect(() => { if (m.trang !== 'xong') return; const h = setTimeout(() => setM((c) => (c === m ? { ...MAN_HINH_TRONG, luc: m.luc } : c)), 12_000); return () => clearTimeout(h); }, [m]);
  const dongCuoi = m.dong.at(-1)?.uid;
  useEffect(() => { void cuoi.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [dongCuoi, m.dong.length]);
  if (m.trang === 'cho') return <div className="mh cho"><img src="/brand/markw.svg" alt="" /><h1>Chào bạn, hôm nay mua gì nè?</h1><p>Đọc số điện thoại để được tích điểm. Giao lên căn, gọi {sdt.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4')}</p></div>;
  if (m.trang === 'xong') return <div className="mh cho"><img src="/brand/markw.svg" alt="" /><h1>Cảm ơn {m.khach || 'bạn'}!</h1>{m.thoi > 0 && <p>Tiền trả lại <b className="so">{tien(m.thoi)}</b></p>}{m.diemCong > 0 && <p>Bạn vừa được cộng {so(m.diemCong)} điểm.</p>}</div>;
  return <div className="mh ban"><section className="mh-ds"><header><img src="/brand/logo4.svg" alt="PyVy's Mart" /><span>{m.khach && <>Chào <b>{m.khach}</b></>}{m.diem !== null && `, bạn có ${so(m.diem)} điểm`}</span></header>
    <ol>{m.dong.map((d) => <li key={d.uid} ref={d.uid === dongCuoi ? cuoi : undefined} data-moi={d.uid === dongCuoi || undefined}><Anh src={d.anh} /><span className="ten"><b>{d.ten}</b>{d.phu && <span>{d.phu}</span>}</span><span className="sl-mh">{d.sl}</span><b className="tt">{tien(d.tt)}</b></li>)}</ol></section>
    <section className="mh-tong">{(m.giam > 0 || m.them > 0) && <div className="dong"><span>Tiền hàng</span><span>{tien(m.tienHang)}</span></div>}{m.them > 0 && <div className="dong"><span>Phí giao, phụ thu</span><span>{tien(m.them)}</span></div>}{m.giam > 0 && <div className="dong"><span>Được trừ</span><span>−{tien(m.giam)}</span></div>}
      <span className="nhan-tong">{m.tong < 0 ? 'Tiệm trả lại' : `${m.dong.reduce((a, d) => a + d.sl, 0)} món, tổng cộng`}</span><div className="so">{tien(Math.abs(m.tong))}</div>{m.thoi > 0 && <div className="dong thoi"><span>Trả lại bạn</span><b>{tien(m.thoi)}</b></div>}{m.diemCong > 0 && <span>Được cộng {so(m.diemCong)} điểm</span>}
      {m.qr && <div className="mh-qr"><MaQr tk={m.qr} soTien={m.qr.soTien} loiNhan={m.qr.loiNhan} /></div>}</section></div>;
}
