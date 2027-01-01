'use client';
export default function Loi({ reset }: { error: Error; reset: () => void }) {
  return <div className="cua"><div className="o"><h2>Trang này đang gặp lỗi</h2><p>Dữ liệu chưa bị thay đổi. Thử tải lại; nếu vẫn lỗi, kiểm tra kết nối tới cơ sở dữ liệu.</p><button className="nut" onClick={reset}>Tải lại</button></div></div>;
}
