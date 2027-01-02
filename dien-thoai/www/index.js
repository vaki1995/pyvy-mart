const $ = (i) => document.getElementById(i), Tiem = () => window.Capacitor.Plugins.Tiem;
function viet(tieuDe, noi) { $('tieu-de').textContent = tieuDe; $('noi').textContent = noi; }
function hoi(t) {
  $('lai').hidden = $('doi').hidden = true; $('f').hidden = false; $('dc').value = (t.diaChi || '').replace(/^https?:\/\//, '');
  viet('Nối app với tiệm', t.loai === 'quanly' ? 'Nhập địa chỉ website của tiệm. Chưa có website thì nhập địa chỉ mạng của máy đang chạy PyVy Mart, và nối điện thoại vào wifi của tiệm.' : 'Bản dùng thử. Nhập địa chỉ website của tiệm, hoặc địa chỉ mạng của máy đang chạy PyVy Mart khi điện thoại dùng chung wifi.');
}
(async () => {
  const t = await Tiem().trangThai();
  $('f').onsubmit = (e) => {
    e.preventDefault(); const d = docDiaChi($('dc').value);
    $('loi').hidden = !!d; if (!d) { $('loi').textContent = 'Địa chỉ chưa đúng. Ví dụ: 192.168.1.20 hoặc pyvymart.vn'; return; }
    void Tiem().datDiaChi({ diaChi: d });
  };
  $('lai').onclick = () => void Tiem().moLai();
  $('doi').onclick = () => hoi(t);
  if (!t.diaChi) return hoi(t);
  const trong = t.diaChi.startsWith('http:');
  viet('Chưa mở được tiệm', trong ? `Kiểm tra điện thoại đang nối wifi của tiệm, và máy ở ${t.diaChi.slice(7)} đang mở PyVy Mart.` : 'Kiểm tra mạng của điện thoại rồi bấm Thử lại. Giỏ hàng của bạn vẫn còn.');
  $('lai').hidden = false; $('doi').hidden = t.coDinh;
})();
