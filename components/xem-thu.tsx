'use client';
import { useState } from 'react';
const TRANG: [string, string][] = [['/', 'Trang chủ'], ['/cho', 'Cả tiệm'], ['/nuoc', 'Menu nước'], ['/gio', 'Giỏ hàng'], ['/tai-khoan', 'Tài khoản']];
/** Xem trang của khách ngay trong phần quản lý, ở cỡ điện thoại và cỡ máy tính. */
export function XemThu() {
  const [t, setT] = useState('/');
  return <section className="cot"><div className="hang giua"><h2>Xem trước</h2><div className="hang">{TRANG.map(([h, n]) => <button key={h} type="button" className="chip" aria-pressed={t === h} onClick={() => setT(h)}>{n}</button>)}</div></div>
    <div className="xem-thu"><figure><div className="khung-dt"><iframe key={t} src={t} title="App của khách trên điện thoại" /></div><figcaption className="phu">App trên điện thoại</figcaption></figure><figure><div className="khung-mt"><iframe key={t} src={t} title="Website của khách trên máy tính" /></div><figcaption className="phu">Website trên máy tính</figcaption></figure></div></section>;
}
