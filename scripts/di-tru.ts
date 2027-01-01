/** Tạo hoặc cập nhật bảng trên máy chủ dữ liệu. Chạy từ máy tính mỗi khi db/migrations có file mới:  npm run di-tru */
import { migrate, openServer } from '../lib/db';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Điền DATABASE_URL trong file .env trước.');
  const db = await openServer(url);
  await migrate(db);
  await db.close();
  console.log('Bảng dữ liệu đã cập nhật.');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
