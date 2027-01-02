// Tiệm mẫu để chạy thử app điện thoại trên máy ảo. Không dùng cho dữ liệu thật: PYVY_DU_LIEU phải trỏ tới thư mục mới.
import { getDb } from '../../lib/db';
import { bam } from '../../lib/mat-khau';
import * as nv from '../../lib/nghiep-vu';
if (!process.env.PYVY_DU_LIEU) throw new Error('Cần PYVY_DU_LIEU');
async function main() {
  const db = await getDb();
  const [u] = await db.q<{ id: number }>(`insert into users (username, name, role, password_hash) values ('chu','Chủ tiệm','owner',$1) returning id`, [await bam('thu-nghiem-1')]);
  for (const [nhom, mon] of Object.entries({ 'Sữa và trứng': [['Sữa tươi không đường 1L', 38000], ['Trứng gà hộp 10', 32000], ['Sữa chua lốc 4', 28000]], 'Mì và gạo': [['Mì tôm chua cay', 5000], ['Gạo thơm 5kg', 125000], ['Phở bò gói', 9000]], 'Bia, rượu': [['Bia thử nghiệm lon', 17000]] } as Record<string, [string, number][]>)) {
    const [c] = await db.q<{ id: number }>('insert into categories (name) values ($1) returning id', [nhom]);
    for (const [name, price] of mon) { const id = await nv.luuHang(db, null, { name, price }, 20, u.id); await db.q('update products set category_id=$2, online=true where id=$1', [id, c.id]); }
  }
  await db.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
