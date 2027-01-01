// App Windows của PyVy's Mart: tự chạy hệ thống trên máy này rồi mở trang quản lý trong cửa sổ riêng.
const { app, BrowserWindow, Menu, dialog, screen, shell, utilityProcess } = require('electron');
const fs = require('node:fs'), net = require('node:net'), path = require('node:path');

const THU = process.env.PYVY_THU || ''; // thư mục chạy thử khi kiểm tra bản đóng gói
if (THU) app.setPath('userData', path.join(THU, 'app'));
const TIEM = app.isPackaged ? path.join(process.resourcesPath, 'tiem') : path.join(__dirname, 'tiem');
const CAI_DAT = path.join(app.getPath('userData'), 'cai-dat.json');
let may = null, chinh = null, cong = 3000, duLieu = '', dangTat = false;

const docCaiDat = () => { try { return JSON.parse(fs.readFileSync(CAI_DAT, 'utf8')); } catch { return {}; } };
const ghiCaiDat = (o) => { fs.mkdirSync(path.dirname(CAI_DAT), { recursive: true }); fs.writeFileSync(CAI_DAT, JSON.stringify({ ...docCaiDat(), ...o }, null, 2)); };
const diaChi = (p = '') => `http://localhost:${cong}${p}`;
const cua = (u) => { try { return new URL(u).origin === new URL(diaChi()).origin; } catch { return false; } };
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
const coNguoiDung = (p) => new Promise((r) => { const s = net.connect({ port: p, host: '127.0.0.1' }); s.once('connect', () => { s.destroy(); r(true); }); s.once('error', () => r(false)); });
/** Cổng này có đúng là hệ thống của tiệm không. */
async function laTiem(p) { try { const r = await fetch(`http://127.0.0.1:${p}/manifest.webmanifest`, { signal: AbortSignal.timeout(4000) }); return r.ok && (await r.text()).includes('PyVy'); } catch { return false; } }

/** Dữ liệu đã có từ bản chạy bằng chay-tiem.bat. */
function timDuLieuCu() {
  if (process.platform !== 'win32') return null;
  for (const o of 'DCEFGHIJKLMNOPQRSTUVWXYZ') { const t = `${o}:\\PyVy'sMart\\pyvy-mart\\.data`; if (fs.existsSync(path.join(t, 'pg', 'PG_VERSION'))) return t; }
  return null;
}
async function chonDuLieu() {
  if (THU) return path.join(THU, 'du-lieu');
  const c = docCaiDat();
  if (c.duLieu) {
    if (fs.existsSync(c.duLieu)) return c.duLieu;
    const { response } = await dialog.showMessageBox({ type: 'warning', title: "PyVy's Mart", message: 'Không thấy thư mục dữ liệu của tiệm', detail: `${c.duLieu}\n\nỔ đĩa có thể chưa cắm, hoặc thư mục đã bị dời đi. App chưa thay đổi gì.`, buttons: ['Chọn lại thư mục', 'Thoát'], cancelId: 1, noLink: true });
    if (response !== 0) return null;
    const t = await chonThuMuc(); if (t) ghiCaiDat({ duLieu: t }); return t;
  }
  const cu = timDuLieuCu(), moi = path.join(app.getPath('userData'), 'du-lieu');
  let t = moi;
  if (cu) {
    const { response } = await dialog.showMessageBox({ type: 'question', title: "PyVy's Mart", message: 'Dùng tiếp dữ liệu đang có của tiệm?', detail: `Tìm thấy hàng hóa, đơn và khách ở:\n${cu}`, buttons: ['Dùng tiếp', 'Bắt đầu tiệm trống', 'Thoát'], cancelId: 2, noLink: true });
    if (response === 2) return null;
    if (response === 0) t = cu;
  }
  ghiCaiDat({ duLieu: t });
  return t;
}
async function chonThuMuc() {
  const r = await dialog.showOpenDialog({ title: 'Chọn thư mục .data của tiệm', properties: ['openDirectory', 'showHiddenFiles'] }), t = r.filePaths[0];
  if (r.canceled || !t) return null;
  if (fs.existsSync(path.join(t, 'pg', 'PG_VERSION'))) return t;
  if (fs.existsSync(path.join(t, '.data', 'pg', 'PG_VERSION'))) return path.join(t, '.data');
  await dialog.showMessageBox({ type: 'error', message: 'Thư mục này không có dữ liệu của tiệm.', detail: 'Chọn thư mục .data, bên trong có thư mục pg.' });
  return null;
}
/** Mỗi lần lên bản mới, giữ một bản sao dữ liệu trước khi bản mới chạm vào. */
function saoLuuTruocBanMoi() {
  const pg = path.join(duLieu, 'pg'), dau = path.join(duLieu, 'phien-ban-app.txt'), ban = app.getVersion();
  let cu = ''; try { cu = fs.readFileSync(dau, 'utf8').trim(); } catch {}
  if (cu === ban) return;
  if (fs.existsSync(pg)) {
    const tam = path.join(duLieu, 'pg-truoc-moi'), dich = path.join(duLieu, 'pg-truoc');
    fs.rmSync(tam, { recursive: true, force: true }); fs.cpSync(pg, tam, { recursive: true });
    fs.rmSync(dich, { recursive: true, force: true }); fs.renameSync(tam, dich);
  }
  fs.mkdirSync(duLieu, { recursive: true }); fs.writeFileSync(dau, ban);
}
async function chayTiem() {
  // chay-tiem.bat đang mở thì dùng luôn, tránh hai bên cùng ghi một kho dữ liệu.
  if (await coNguoiDung(3000)) { if (await laTiem(3000)) return true; for (cong = 3001; await coNguoiDung(cong); cong++); }
  duLieu = await chonDuLieu();
  if (!duLieu) return false;
  saoLuuTruocBanMoi();
  const nhat = fs.createWriteStream(path.join(app.getPath('userData'), 'nhat-ky.txt'));
  may = utilityProcess.fork(path.join(TIEM, 'khoi-dong.mjs'), [], { cwd: TIEM, stdio: 'pipe', serviceName: 'PyVy Mart', env: { ...process.env, NODE_ENV: 'production', PORT: String(cong), HOSTNAME: '0.0.0.0', PYVY_DU_LIEU: duLieu } });
  may.stdout.pipe(nhat, { end: false }); may.stderr.pipe(nhat, { end: false });
  let chet = false;
  may.once('exit', () => { chet = true; may = null; if (!dangTat && chinh) baoLoi('Hệ thống của tiệm vừa dừng.'); });
  for (let i = 0; i < 240 && !chet; i++) { if (await laTiem(cong)) return true; await nghi(250); }
  if (!chet) throw new Error('Hệ thống không mở được sau 1 phút.');
  return false;
}
async function baoLoi(m) {
  if (dangTat) return;
  console.error(m);
  if (THU) { fs.writeFileSync(path.join(THU, 'ket-qua.json'), JSON.stringify({ ok: false, loi: String(m) })); return thoat(1); }
  const { response } = await dialog.showMessageBox({ type: 'error', title: "PyVy's Mart", message: String(m), detail: 'Dữ liệu vẫn nằm trên máy. Mở lại app để thử lần nữa. Nếu vẫn lỗi, gửi file nhật ký cho người hỗ trợ.', buttons: ['Mở lại', 'Xem nhật ký', 'Thoát'], cancelId: 2, noLink: true });
  if (response === 1) await shell.openPath(path.join(app.getPath('userData'), 'nhat-ky.txt'));
  if (response === 0) app.relaunch();
  await thoat();
}
async function tatTiem() {
  dangTat = true;
  const m = may; if (!m) return;
  const xong = new Promise((r) => m.once('exit', r));
  m.postMessage('tat');
  await Promise.race([xong, nghi(6000)]);
  if (may) may.kill();
}
async function thoat(ma = 0) { await tatTiem(); app.exit(ma); }

function ganCuaSo(w) {
  // Trang của tiệm mở trong app. Link ra ngoài mở bằng trình duyệt.
  const ngoai = (u) => { if (/^(https?|tel|mailto):/.test(u)) void shell.openExternal(u); };
  w.webContents.setWindowOpenHandler(({ url }) => { if (cua(url)) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, width: 1200, height: 800, backgroundColor: '#f8f9f6' } }; ngoai(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!cua(url)) { e.preventDefault(); ngoai(url); } });
  w.webContents.on('did-create-window', ganCuaSo);
}
const KHUNG = { backgroundColor: '#f8f9f6', webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } };
function moCuaSo(p, o = {}) { const w = new BrowserWindow({ width: 1200, height: 800, autoHideMenuBar: true, ...KHUNG, ...o }); ganCuaSo(w); void w.loadURL(diaChi(p)); return w; }
function moManHinhKhach() {
  const d = screen.getAllDisplays(), c = screen.getPrimaryDisplay(), phu = d.find((x) => x.id !== c.id);
  moCuaSo('/man-hinh-khach', phu ? { x: phu.bounds.x, y: phu.bounds.y, fullscreen: true } : { width: 900, height: 640 });
}
async function saoLuu() {
  if (!duLieu) return void dialog.showMessageBox({ message: 'Hệ thống đang chạy từ cửa sổ chay-tiem.bat.', detail: 'Tắt cửa sổ đó rồi mở lại app để sao lưu từ đây.' });
  const r = await dialog.showOpenDialog({ title: 'Lưu bản sao vào đâu?', properties: ['openDirectory', 'createDirectory'] }), t = r.filePaths[0];
  if (r.canceled || !t) return;
  const n = new Date(), s = (x) => String(x).padStart(2, '0'), dich = path.join(t, `PyVyMart-sao-luu-${n.getFullYear()}-${s(n.getMonth() + 1)}-${s(n.getDate())}-${s(n.getHours())}${s(n.getMinutes())}`);
  if (!path.relative(duLieu, dich).startsWith('..') && !path.isAbsolute(path.relative(duLieu, dich))) return void dialog.showMessageBox({ type: 'error', message: 'Chọn thư mục nằm ngoài thư mục dữ liệu.' });
  const { response } = await dialog.showMessageBox({ type: 'question', message: 'App sẽ tắt vài giây để chép dữ liệu rồi tự mở lại.', detail: dich, buttons: ['Sao lưu', 'Hủy'], cancelId: 1, noLink: true });
  if (response !== 0) return;
  await tatTiem();
  try { for (const m of ['pg', 'anh']) if (fs.existsSync(path.join(duLieu, m))) fs.cpSync(path.join(duLieu, m), path.join(dich, m), { recursive: true }); await dialog.showMessageBox({ message: 'Đã sao lưu xong.', detail: dich }); } catch (e) { await dialog.showMessageBox({ type: 'error', message: 'Chưa sao lưu được.', detail: String(e.message) }); }
  app.relaunch(); app.exit(0);
}
let capNhat = null, hoiTay = false;
function theoDoiBanMoi() {
  if (!app.isPackaged || THU) return;
  capNhat = require('electron-updater').autoUpdater;
  capNhat.autoInstallOnAppQuit = false;
  const noi = (m, d) => { if (hoiTay) { hoiTay = false; void dialog.showMessageBox({ message: m, detail: d }); } };
  capNhat.on('update-not-available', () => noi('Bạn đang dùng bản mới nhất.', `Bản ${app.getVersion()}`));
  capNhat.on('update-available', (i) => noi('Có bản mới, đang tải về.', `Bản ${i.version}. Tải xong app sẽ hỏi bạn.`));
  capNhat.on('error', (e) => { console.error(e); noi('Chưa kiểm tra được bản mới.', 'Xem lại mạng rồi thử lại.'); });
  capNhat.on('update-downloaded', async (i) => {
    const { response } = await dialog.showMessageBox({ type: 'info', message: `Đã tải xong bản ${i.version}`, detail: 'Cài mất khoảng một phút, app tự mở lại. Dữ liệu được sao lưu trước khi lên bản mới.', buttons: ['Cài ngay', 'Để lần mở sau'], cancelId: 1, noLink: true });
    if (response === 0) { await tatTiem(); capNhat.quitAndInstall(true, true); }
  });
  const xem = () => capNhat.checkForUpdates().catch(() => {});
  setTimeout(xem, 15000); setInterval(xem, 6 * 3600_000);
}
function datMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Tiệm', submenu: [
      { label: 'Trang quản lý', click: () => chinh.loadURL(diaChi('/quan-ly')) },
      { label: 'Bán hàng', accelerator: 'F1', click: () => chinh.loadURL(diaChi('/quan-ly/ban-hang')) },
      { label: 'Màn hình cho khách', click: moManHinhKhach },
      { label: 'Website của khách', click: () => moCuaSo('/') },
      { type: 'separator' }, { label: 'Thoát', click: () => thoat() }] },
    { label: 'Dữ liệu', submenu: [
      { label: 'Sao lưu…', click: saoLuu },
      { label: 'Mở thư mục dữ liệu', click: () => duLieu && shell.openPath(duLieu) },
      { label: 'Dùng thư mục dữ liệu khác…', click: async () => { const t = await chonThuMuc(); if (!t) return; ghiCaiDat({ duLieu: t }); await tatTiem(); app.relaunch(); app.exit(0); } }] },
    { label: 'Xem', submenu: [{ role: 'reload', label: 'Tải lại' }, { role: 'zoomIn', label: 'Phóng to' }, { role: 'zoomOut', label: 'Thu nhỏ' }, { role: 'resetZoom', label: 'Cỡ gốc' }, { role: 'togglefullscreen', label: 'Toàn màn hình' }] },
    { label: 'Trợ giúp', submenu: [{ label: 'Kiểm tra bản mới', click: () => { if (!capNhat) return; hoiTay = true; capNhat.checkForUpdates().catch(() => {}); } }, { label: 'Xem nhật ký', click: () => shell.openPath(path.join(app.getPath('userData'), 'nhat-ky.txt')) }, { label: `Bản ${app.getVersion()}`, enabled: false }] },
  ]));
}
async function thu() {
  await nghi(2500);
  const u = chinh.webContents.getURL(), chu = await chinh.webContents.executeJavaScript('document.body.innerText');
  fs.writeFileSync(path.join(THU, 'man-hinh.png'), (await chinh.webContents.capturePage()).toPNG());
  const web = (await fetch(diaChi('/'))).status, anh = (await fetch(diaChi('/brand/mark.svg'))).status;
  fs.writeFileSync(path.join(THU, 'ket-qua.json'), JSON.stringify({ ok: web === 200 && anh === 200 && chu.length > 20, u, web, anh, chu: chu.slice(0, 200), ban: app.getVersion() }));
  await thoat();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (chinh) { if (chinh.isMinimized()) chinh.restore(); chinh.focus(); } });
  app.on('window-all-closed', () => {});
  app.on('before-quit', (e) => { if (may && !dangTat) { e.preventDefault(); void thoat(); } });
  app.whenReady().then(async () => {
    chinh = new BrowserWindow({ width: 1440, height: 900, minWidth: 380, show: false, title: "PyVy's Mart", ...KHUNG, backgroundColor: '#e11f28' });
    ganCuaSo(chinh); datMenu();
    chinh.on('closed', () => { chinh = null; void thoat(); });
    await chinh.loadFile(path.join(__dirname, 'cho.html'));
    if (!THU) chinh.maximize(); chinh.show();
    try { if (!(await chayTiem())) { if (!duLieu || dangTat) return thoat(); return baoLoi('Hệ thống của tiệm không mở được.'); } } catch (e) { return baoLoi(e.message); }
    await chinh.loadURL(diaChi('/quan-ly'));
    theoDoiBanMoi();
    if (THU) await thu().catch((e) => baoLoi(e.message));
  });
}
