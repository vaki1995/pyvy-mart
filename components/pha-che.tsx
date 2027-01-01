'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { chuyenPhaChe } from '@/app/actions';
import { KENH } from '@/lib/nhan';

export type DonPha = { id: number; brew: 'cho' | 'dang_pha'; created_at: string; deliver_to: string; khach: string | null; note: string; channel: string; mon: { ten: string; sl: number; phu: string; ghi: string; ct: string; cach: string }[]; khac: number };
/** Màn hình đặt ở quầy pha: đơn cũ trước, chữ to, một chạm chuyển bước. */
export function PhaChe({ ds, xong }: { ds: DonPha[]; xong: { id: number; noi: string }[] }) {
  const r = useRouter(), [gio, setGio] = useState(0), [loi, setLoi] = useState(''), [dang, chay] = useTransition();
  useEffect(() => { setGio(Date.now()); const h = setInterval(() => { setGio(Date.now()); r.refresh(); }, 6000); return () => clearInterval(h); }, [r]);
  const bam = (d: DonPha) => chay(async () => { const k = await chuyenPhaChe(d.id, d.brew); setLoi(k.loi ?? ''); r.refresh(); });
  return <>{loi && <div className="bao loi" role="alert">{loi}</div>}{ds.length ? <div className="pha">{ds.map((d) => { const p = gio ? Math.max(0, Math.floor((gio - new Date(d.created_at).getTime()) / 60000)) : 0; return <article key={d.id} className="o" data-buoc={d.brew}><header className="hang giua"><div><b className="so vua">Đơn {d.id}</b><div>{d.deliver_to ? `Giao ${d.deliver_to}` : d.khach || KENH[d.channel]}</div></div><span className={`nhan ${p >= 10 ? 'do' : 'kem'}`}>{p < 1 ? 'vừa vào' : `${p} phút`}</span></header>
    <ul>{d.mon.map((m, i) => <li key={i}><b className="so vua">{m.sl}</b><div><b>{m.ten}</b>{m.phu && <div>{m.phu}</div>}{m.ghi && <div className="nhan hong" style={{ whiteSpace: 'normal' }}>{m.ghi}</div>}{(m.ct || m.cach) && <details><summary className="nho">Công thức một ly</summary>{m.ct && <div>{m.ct}</div>}{m.cach && <div style={{ whiteSpace: 'pre-wrap' }}>{m.cach}</div>}</details>}</div></li>)}</ul>{d.note && <p>Lời nhắn: {d.note}</p>}{d.khac > 0 && <p className="phu">Đơn còn {d.khac} món tạp hóa.</p>}
    <div className="hang" style={{ marginTop: 'auto' }}><button type="button" className={`nut to ${d.brew === 'cho' ? 'den' : ''}`} style={{ flex: 1 }} disabled={dang} onClick={() => bam(d)}>{d.brew === 'cho' ? 'Bắt đầu pha' : 'Pha xong'}</button><a className="nut vien to" href={`/quan-ly/don-hang/${d.id}/tem`} target="_blank">Tem</a></div></article>; })}</div> : <div className="o"><h2>Không có ly nào đang chờ</h2><p className="phu">Đơn nước bán ở quầy, qua điện thoại, app và website sẽ tự hiện ở đây.</p></div>}
    {xong.length > 0 && <section><h2>Vừa pha xong</h2><div className="hang" style={{ marginTop: 10 }}>{xong.map((x) => <span key={x.id} className="nhan xanh" style={{ fontSize: 16 }}>Đơn {x.id}{x.noi && `, ${x.noi}`}</span>)}</div></section>}</>;
}
