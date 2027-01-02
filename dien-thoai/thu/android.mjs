// Chạy thử hai app trên máy ảo Android đang mở: nối tiệm, xem hàng, đặt đơn, đăng nhập quản lý, chụp màn hình.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [, , MAY = 'http://10.0.2.2:3000', RA = 'chup'] = process.argv, adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 26 }), sh = (c) => adb('shell', c).toString();
const nghi = (ms) => new Promise((r) => setTimeout(r, ms)), chup = (t) => fs.writeFileSync(`${RA}/${t}.png`, adb('exec-out', 'screencap', '-p'));
fs.mkdirSync(RA, { recursive: true });
async function doi(viec, f, giay = 60) { let l; for (let i = 0; i < giay; i++) { try { const r = await f(); if (r) return r; } catch (e) { l = e; } await nghi(1000); } chup('loi'); throw new Error(`Chờ quá lâu: ${viec}. ${l ?? ''}`); }
/** Chạy JavaScript trong WebView của app qua cổng gỡ lỗi (máy ảo google_apis luôn mở cổng này). */
async function js(goi, bieu) {
  const pid = sh(`pidof ${goi}`).trim(); if (!pid) throw new Error('app chưa chạy');
  const cong = 9300 + (Number(pid) % 500); adb('forward', `tcp:${cong}`, `localabstract:webview_devtools_remote_${pid}`);
  const t = (await (await fetch(`http://127.0.0.1:${cong}/json`)).json()).find((x) => x.type === 'page'), w = new WebSocket(t.webSocketDebuggerUrl);
  try {
    await new Promise((ok, loi) => { w.onopen = ok; w.onerror = () => loi(new Error('ws')); });
    return await new Promise((ok, loi) => { const h = setTimeout(() => loi(new Error('js quá lâu')), 15000); w.onmessage = (e) => { const r = JSON.parse(e.data); if (r.id !== 1) return; clearTimeout(h); if (r.result?.exceptionDetails) loi(new Error(r.result.exceptionDetails.exception?.description)); else ok(r.result.result.value); }; w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: bieu, awaitPromise: true, userGesture: true, returnByValue: true } })); });
  } finally { w.close(); }
}
const dien = (chon, v) => `(()=>{const i=document.querySelector(${JSON.stringify(chon)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));})()`;
async function moApp(goi, ten) {
  sh(`pm clear ${goi}`); sh(`am start -W -n ${goi}/vn.pyvymart.app.MainActivity`);
  await doi('trang nối tiệm', () => js(goi, `document.querySelector('#f')&&!document.querySelector('#f').hidden`)); await nghi(1500); chup(`${ten}-1-noi-tiem`);
  await js(goi, `${dien('#dc', MAY)};void setTimeout(()=>document.querySelector('#f button').click(),50)`);
}
const K = 'vn.pyvymart.khach', Q = 'vn.pyvymart.quanly', ket = [];
const ok = (t, x) => { ket.push([!!x, t]); console.log(x ? 'ok ' : 'SAI', t); };
const wv = Number(/versionName=(\d+)/.exec(sh('dumpsys package com.google.android.webview'))?.[1] ?? 999); console.log('WebView', wv);
if (wv < 111) { // máy quá cũ: app phải nói rõ cần cập nhật, chứ không mở trang hỏng
  sh(`am start -W -n ${K}/vn.pyvymart.app.MainActivity`); await nghi(5000); chup('may-cu'); sh('uiautomator dump /sdcard/u.xml');
  ok('máy cũ được nhắc cập nhật', sh('cat /sdcard/u.xml').includes('Android System WebView')); process.exit(ket[0][0] ? 0 : 1);
}
await moApp(K, 'khach');
if (Number(sh('getprop ro.build.version.sdk')) >= 37) { await nghi(3000); chup('khach-1b-xin-quyen'); for (const g of [K, Q]) sh(`pm grant ${g} android.permission.ACCESS_LOCAL_NETWORK`); sh(`am force-stop ${K}`); sh(`am start -W -n ${K}/vn.pyvymart.app.MainActivity`); }
await doi('trang chủ', () => js(K, `location.origin===${JSON.stringify(MAY)}&&document.body.innerText.includes('Sữa tươi')`)); await nghi(2500); chup('khach-2-trang-chu');
ok('ẩn bia rượu', !(await js(K, `document.documentElement.innerHTML.includes('Bia thử nghiệm')`)));
ok('nhận ra đang ở trong app', await js(K, `navigator.standalone===true&&!!window.Capacitor.Plugins.Tiem`));
await js(K, `void document.querySelector('nav a[href="/cho"]').click()`); await doi('danh sách hàng', () => js(K, `location.pathname==='/cho'&&document.readyState==='complete'`)); await nghi(1500); chup('khach-3-hang');
sh('input keyevent 4'); await doi('nút quay lại', () => js(K, `location.pathname==='/'`)); ok('nút quay lại của điện thoại', true);
sh('input keyevent 4'); await nghi(1500); sh('input keyevent 4'); await doi('thu app khi hết trang', () => !sh('dumpsys activity activities | grep -i resumed').includes(K), 10); ok('hết trang thì thu app lại', true); sh(`am start -W -n ${K}/vn.pyvymart.app.MainActivity`); await doi('mở lại app', () => js(K, `location.pathname==='/'`));
await js(K, `void(location.href='/tai-khoan')`); await doi('tài khoản', () => js(K, `document.body.innerText.includes('Đổi địa chỉ tiệm')`)); chup('khach-4-tai-khoan');
await moApp(Q, 'quanly');
await doi('đăng nhập', () => js(Q, `!!document.querySelector('[name=username]')&&document.readyState==='complete'`)); await nghi(1500); chup('quanly-2-dang-nhap');
await js(Q, `${dien('[name=username]', 'chu')};${dien('[name=password]', 'thu-nghiem-1')};void setTimeout(()=>document.querySelector('[name=password]').form.requestSubmit(),50)`);
await doi('trang hôm nay', () => js(Q, `location.pathname==='/quan-ly'&&document.body.innerText.includes('Hôm nay ở tiệm')`)); await nghi(2500); chup('quanly-3-hom-nay'); ok('đăng nhập quản lý', true);
await js(Q, `void(location.href='/quan-ly/bao-cao')`); await doi('báo cáo', () => js(Q, `!!document.querySelector('a[href*="api/bao-cao"]')&&document.readyState==='complete'`));
await js(Q, `void document.querySelector('a[href*="api/bao-cao"]').click()`); await doi('bảng chia sẻ', () => /ChooserActivity|ResolverActivity|intentresolver/i.test(sh('dumpsys activity activities | grep -i resumed'))); chup('quanly-4-chia-se-bao-cao'); ok('chia sẻ file báo cáo', true);
sh('input keyevent 4'); await nghi(1500); await js(Q, `void window.print()`); await doi('màn hình in', () => /printspooler/i.test(sh('dumpsys activity activities | grep -i resumed'))); await nghi(3000); chup('quanly-5-in'); ok('mở màn hình in', true);
sh(`am force-stop ${Q}`);
if (process.env.TAT_MAY) { execFileSync('bash', ['-c', process.env.TAT_MAY]); sh(`am start -W -n ${Q}/vn.pyvymart.app.MainActivity`); await doi('báo mất nối', () => js(Q, `document.body.innerText.includes('Chưa mở được tiệm')`)); await nghi(800); chup('quanly-6-mat-noi'); ok('báo khi không nối được', true); }
if (ket.some(([x]) => !x)) process.exit(1);
