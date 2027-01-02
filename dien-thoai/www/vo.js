// Chạy trước mọi trang trong app điện thoại: in, chia sẻ file, mở link, đổi địa chỉ. Không cần sửa gì ở hệ thống của tiệm.
(() => {
  if (window.top !== window || window.__voPyVy) return;
  window.__voPyVy = true;
  const tiem = () => window.Capacitor?.Plugins?.Tiem;
  // Website nhìn vào đây để biết đang chạy trong app: ẩn lời mời cài, ghi đơn là đơn từ app.
  try { Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); } catch {}
  window.print = () => { void tiem()?.in({ ten: document.title }); };
  const cung = (u) => { try { return new URL(u, location.href).origin === location.origin; } catch { return false; } };
  const mo = window.open.bind(window);
  window.open = (u, ...r) => { if (u && cung(u)) { location.href = u; return null; } return mo(u, ...r); };
  async function chiaSe(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (!r.ok) throw new Error(String(r.status));
    const ten = /filename="?([^";]+)/.exec(r.headers.get('Content-Disposition') ?? '')?.[1] ?? 'pyvy-mart.csv', b = await r.blob();
    const duLieu = await new Promise((ok, loi) => { const d = new FileReader(); d.onload = () => ok(String(d.result).split(',')[1] ?? ''); d.onerror = () => loi(d.error); d.readAsDataURL(b); });
    await tiem().chiaSe({ ten, loai: b.type || 'text/csv', duLieu });
  }
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a || !cung(a.href)) return;
    if (a.hasAttribute('download') || new URL(a.href).pathname === '/quan-ly/api/bao-cao') {
      e.preventDefault(); e.stopPropagation();
      chiaSe(a.href).catch(() => alert('Chưa tải được file. Xem lại mạng rồi thử lại.'));
    } else if (a.target === '_blank') a.removeAttribute('target');
  }, true);
  // Trang đăng nhập có nút đổi địa chỉ tiệm, chỉ ở bản cho phép đổi. Đợi trang dựng xong mới thêm, để không vướng React.
  const xong = async () => {
    const t = await tiem()?.trangThai().catch(() => null);
    if (!t || t.coDinh || location.origin !== t.diaChi) return;
    const n = document.createElement('button');
    n.type = 'button'; n.textContent = 'Đổi địa chỉ tiệm';
    n.onclick = () => void tiem().datDiaChi({ diaChi: '' });
    setInterval(() => {
      const hien = ['/quan-ly/dang-nhap', '/quan-ly/thiet-lap', '/tai-khoan'].includes(location.pathname);
      if (!hien) return n.remove();
      n.style.cssText = `position:fixed;z-index:9;left:50%;transform:translateX(-50%);bottom:calc(${location.pathname === '/tai-khoan' ? 78 : 20}px + env(safe-area-inset-bottom));padding:10px 16px;border:0;border-radius:99px;background:#181818;color:#fff;font:600 14px system-ui;white-space:nowrap`;
      if (!n.isConnected) document.body.append(n);
    }, 800);
  };
  if (document.readyState === 'complete') void xong(); else addEventListener('load', xong);
})();
