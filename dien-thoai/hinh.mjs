// Vẽ biểu tượng app từ logo của tiệm. Cần Playwright: node hinh.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const goc = fs.readFileSync('../public/brand/mark.svg', 'utf8'), DO = '#E11F28', TRANG = '#F8F9F6', DEN = '#181818';
const to = (than, mieng) => goc.replaceAll(DO, '§').replaceAll(TRANG, mieng).replaceAll('§', than);
const APP = { khach: { nen: DO, logo: to(TRANG, DO), ios: 'AppIcon' }, quanly: { nen: DEN, logo: to(TRANG, DO), ios: 'AppIconQuanLy' } };
const b = await chromium.launch(), p = await b.newPage();
async function ve(tep, rong, cao, nen, html) {
  fs.mkdirSync(path.dirname(tep), { recursive: true });
  await p.setViewportSize({ width: rong, height: cao });
  await p.setContent(`<style>*{margin:0}body{width:${rong}px;height:${cao}px;display:grid;place-content:center;background:${nen}}svg{display:block}</style>${html}`);
  await p.screenshot({ path: tep, omitBackground: nen === 'transparent' });
}
const logo = (s, co) => s.replace(/width="264" height="264"/, `width="${co}" height="${co}"`);
for (const [ten, a] of Object.entries(APP)) {
  const res = `android/app/src/${ten}/res`;
  await ve(`${res}/mipmap-xxxhdpi/ic_launcher_foreground.png`, 432, 432, 'transparent', logo(a.logo, 236));
  fs.mkdirSync(`${res}/mipmap-anydpi-v26`, { recursive: true }); fs.mkdirSync(`${res}/values`, { recursive: true });
  fs.writeFileSync(`${res}/mipmap-anydpi-v26/ic_launcher.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/nen_bieu_tuong" />\n    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n</adaptive-icon>\n`);
  fs.writeFileSync(`${res}/values/colors.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="nen_bieu_tuong">${a.nen}</color>\n</resources>\n`);
  const bo = `ios/App/App/Assets.xcassets/${a.ios}.appiconset`;
  await ve(`${bo}/icon.png`, 1024, 1024, a.nen, logo(a.logo, 800));
  fs.writeFileSync(`${bo}/Contents.json`, JSON.stringify({ images: [{ filename: 'icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }, null, 2));
  await ve(`cua-hang/${ten}-bieu-tuong-512.png`, 512, 512, a.nen, logo(a.logo, 400));
}
await ve('ios/App/App/Assets.xcassets/Splash.imageset/splash.png', 1366, 1366, TRANG, logo(goc, 260));
fs.writeFileSync('ios/App/App/Assets.xcassets/Splash.imageset/Contents.json', JSON.stringify({ images: [{ filename: 'splash.png', idiom: 'universal' }], info: { author: 'xcode', version: 1 } }, null, 2));
const chu = (await fs.promises.readFile('../public/brand/markw.svg', 'utf8'));
await ve('cua-hang/khach-anh-bia-1024x500.png', 1024, 500, DO, `<div style="display:flex;align-items:center;gap:36px;color:${TRANG};font-family:sans-serif">${logo(chu, 230)}<div><div style="font-size:68px;font-weight:800">PyVy's Mart</div><div style="font-size:32px;margin-top:10px">Tạp hóa giao tận căn hộ</div></div></div>`);
await b.close();
