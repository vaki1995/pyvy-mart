// Gom máy chủ đã build thành thư mục tiem/ để đóng vào app. Chạy sau `PYVY_DONG_GOI=1 npm run build` ở thư mục gốc.
import { cp, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const day = path.dirname(fileURLToPath(import.meta.url)), goc = path.join(day, '..'), ra = path.join(day, 'tiem'), CAM = /^(\.data|du-lieu|may-tinh|\.git|\.env.*)$/;
await rm(ra, { recursive: true, force: true });
const nguon = path.join(goc, '.next', 'standalone');
for (const t of await readdir(nguon)) if (!CAM.test(t)) await cp(path.join(nguon, t), path.join(ra, t), { recursive: true, dereference: true });
await cp(path.join(goc, '.next', 'static'), path.join(ra, '.next', 'static'), { recursive: true });
await cp(path.join(goc, 'public'), path.join(ra, 'public'), { recursive: true });
await cp(path.join(goc, 'db', 'migrations'), path.join(ra, 'db', 'migrations'), { recursive: true });
// Tắt êm: app báo "tat" thì đóng dữ liệu xong mới thoát.
await writeFile(path.join(ra, 'khoi-dong.mjs'), `process.parentPort?.on('message', async (e) => { if (e.data !== 'tat') return; try { const d = await globalThis.__pyvyDb; await d?.close(); } catch {} process.exit(0); });\nawait import('./server.js');\n`);
console.log('Đã gom vào', ra);
