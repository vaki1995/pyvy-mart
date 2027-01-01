import { luuCaiDat } from '@/app/actions';
import { Form } from '@/components/form';
import { getDb } from '@/lib/db';
import { docCaiDat } from '@/lib/nghiep-vu';
import { so, tien } from '@/lib/nhan';
import { trangChuTiem } from '@/lib/phien';
export const metadata = { title: 'Tích điểm' };
export default async function Page() {
  await trangChuTiem();
  const db = await getDb(), c = await docCaiDat(db), d = c.tichDiem;
  const [[t], dem] = await Promise.all([db.q(`select coalesce(sum(points),0)::bigint diem, count(*) filter (where points > 0)::int khach, coalesce((select -sum(points) from point_moves where kind='doi'),0)::bigint - coalesce((select sum(points) from point_moves where kind='hoan'),0)::bigint doi from customers`), db.q('select spent from customers')]);
  const so1 = (i: number) => dem.filter((k) => k.spent >= d.hang[i].tu && (!d.hang[i + 1] || k.spent < d.hang[i + 1].tu)).length;
  return <><h1>Tích điểm</h1><div className="luoi"><div className="o" style={{ gap: 2 }}><span className="phu">Điểm khách đang giữ</span><span className="so">{so(t.diem)}</span><span>Bằng {tien(t.diem * d.giaTriDiem)} nếu đổi hết</span></div><div className="o" style={{ gap: 2 }}><span className="phu">Khách có điểm</span><span className="so">{so(t.khach)}</span></div><div className="o" style={{ gap: 2 }}><span className="phu">Điểm đã đổi</span><span className="so">{so(t.doi)}</span></div></div>
    <section className="o" style={{ maxWidth: 820 }}><Form action={luuCaiDat} nut="Lưu cách tính"><label className="tick"><input type="checkbox" name="bat" defaultChecked={d.bat} />Cho khách tích và đổi điểm</label>
      <div className="doi"><label className="f">Mua bao nhiêu thì được 1 điểm<input name="dongMoiDiem" inputMode="numeric" defaultValue={so(d.dongMoiDiem)} /><small>Không tính phí giao</small></label><label className="f">1 điểm đổi được<input name="giaTriDiem" inputMode="numeric" defaultValue={so(d.giaTriDiem)} /><small>Khách được lại khoảng {((d.giaTriDiem / d.dongMoiDiem) * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}% tiền hàng</small></label><label className="f">Đổi ít nhất<input name="doiToiThieu" inputMode="numeric" defaultValue={so(d.doiToiThieu)} /><small>điểm mỗi lần</small></label><label className="f">Điểm trả được tối đa<input name="toiDaPhanTram" inputMode="numeric" defaultValue={d.toiDaPhanTram} /><small>phần trăm của đơn</small></label><label className="f">Phí giao trong khu<input name="phiGiao" inputMode="numeric" defaultValue={so(c.phiGiao)} /></label></div>
      <h2>Hạng khách</h2><div className="bang" style={{ borderRadius: 0 }}><table><thead><tr><th>Tên hạng</th><th>Mua từ</th><th>Nhân điểm</th><th className="p">Số khách</th></tr></thead><tbody>{d.hang.map((h, i) => <tr key={i}><td><input name={`ten${i}`} aria-label={`Tên hạng ${i + 1}`} defaultValue={h.ten} /></td><td><input name={`tu${i}`} aria-label={`Mức mua hạng ${i + 1}`} inputMode="numeric" defaultValue={so(h.tu)} readOnly={i === 0} /></td><td><input name={`heSo${i}`} aria-label={`Hệ số hạng ${i + 1}`} inputMode="decimal" defaultValue={String(h.heSo).replace('.', ',')} /></td><td className="p dam">{so1(i)}</td></tr>)}</tbody></table></div></Form></section></>;
}
