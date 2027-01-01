'use client';
export default function Loi({ reset }: { error: Error; reset: () => void }) { return <main className="w-hop w-khu"><div className="o"><h2>Trang chưa mở được</h2><p>Giỏ hàng của bạn vẫn còn. Thử tải lại, hoặc gọi tiệm để đặt hàng.</p><div><button className="nut" onClick={reset}>Tải lại</button></div></div></main>; }
