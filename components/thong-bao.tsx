'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Viec } from '@/app/quan-ly/api/thong-bao/route';

function bip() {
  try {
    const c = new AudioContext();
    [[880, 0], [1175, 0.16]].forEach(([f, t]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.18, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.3); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.3); });
    setTimeout(() => void c.close(), 900);
  } catch {}
}
/** Chuông việc cần làm. Đơn mới từ app và website thì hiện thẻ và kêu. */
export function ThongBao() {
  const [ds, setDs] = useState<Viec[]>([]), [mo, setMo] = useState(false), [the, setThe] = useState<Viec[]>([]), biet = useRef<Set<string> | null>(null), router = useRouter();
  useEffect(() => {
    let dung = false;
    const hoi = async () => {
      try {
        const r = await fetch('/quan-ly/api/thong-bao', { cache: 'no-store' });
        if (!r.ok || dung) return;
        const v: Viec[] = await r.json(), cu = biet.current, keu = v.filter((x) => x.keu);
        setDs(v);
        const moi = cu ? keu.filter((x) => !cu.has(x.khoa)) : [];
        biet.current = new Set(keu.map((x) => x.khoa));
        setThe((t) => [...moi, ...t.filter((x) => keu.some((y) => y.khoa === x.khoa))].slice(0, 3));
        if (moi.length) { bip(); router.refresh(); }
      } catch {}
    };
    void hoi();
    const h = setInterval(hoi, 12_000);
    return () => { dung = true; clearInterval(h); };
  }, [router]);
  return <div className="thong-bao khong-in">
    <button type="button" className="nut vien" aria-expanded={mo} onClick={() => setMo(!mo)}>Việc cần làm{ds.length > 0 && <span className="dem">{ds.length}</span>}</button>
    {mo && <div className="bang-viec">{ds.length ? ds.map((v) => <Link key={v.khoa} href={v.link} onClick={() => setMo(false)}><b>{v.chu}</b><span className="phu nho">{v.phu}</span></Link>) : <p className="trong">Không có việc nào đang chờ.</p>}</div>}
    <div aria-live="polite" className="the">{!mo && the.map((v) => <div key={v.khoa} className="o do"><b>{v.chu}</b><span>{v.phu}</span><div className="hang"><Link className="nut vien" href={v.link} onClick={() => setThe((t) => t.filter((x) => x !== v))}>Xem đơn</Link><button type="button" className="nut" onClick={() => setThe((t) => t.filter((x) => x !== v))}>Để sau</button></div></div>)}</div>
  </div>;
}
