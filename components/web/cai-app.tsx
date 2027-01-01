'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
type Moi = Event & { prompt: () => Promise<void> };
export const laApp = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** Mời cài app. iPhone không cho bấm nút cài, nên hiện cách làm. */
export function CaiApp() {
  const [m, setM] = useState<Moi | null>(null), [ios, setIos] = useState(false), [roi, setRoi] = useState(true), [chi, setChi] = useState(false);
  useEffect(() => { setRoi(laApp()); setIos(/iphone|ipad|ipod/i.test(navigator.userAgent)); const f = (e: Event) => { e.preventDefault(); setM(e as Moi); }, x = () => setRoi(true); window.addEventListener('beforeinstallprompt', f); window.addEventListener('appinstalled', x); return () => { window.removeEventListener('beforeinstallprompt', f); window.removeEventListener('appinstalled', x); }; }, []);
  if (roi) return null;
  return <section className="w-cai"><div className="w-hop"><img src="/brand/mark.svg" alt="" width={84} /><div><h2>Để tiệm ngay trên màn hình điện thoại</h2><p>Cài thẳng từ trang này, không cần vào App Store hay Google Play.</p>{chi && <p role="status"><b>{ios ? 'Trong Safari, bấm nút Chia sẻ, rồi chọn “Thêm vào MH chính”.' : 'Mở menu của trình duyệt (dấu ba chấm), rồi chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.'}</b></p>}</div><button type="button" className="nut den to" onClick={() => (m ? void m.prompt() : setChi(true))}>Cài app PyVy's Mart</button></div></section>;
}
