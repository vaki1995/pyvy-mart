import Link from 'next/link';
import { ghiHan, haoHut } from '@/app/actions';
import { Anh } from '@/components/anh';
import { Form } from '@/components/form';
import { nhanHan } from '@/components/lo-hang';
import { getDb } from '@/lib/db';
import { docCaiDat, HOM_NAY } from '@/lib/nghiep-vu';
import { ngayHan, so, tien } from '@/lib/nhan';
import { canDangNhap } from '@/lib/phien';

export const metadata = { title: 'Hạn dùng' };
const CHUA = `p.active and p.kind<>'nuoc' and p.stock > coalesce((select sum(l.qty) from lots l where l.product_id=p.id),0)`;
export default async function Page({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const u = await canDangNhap(), db = await getDb(), { baoHan: bao } = await docCaiDat(db), chu = u.role === 'owner', l = (await searchParams).loc ?? '';
  const loc = ['qua', 'tat-ca', 'chua'].includes(l) ? l : '', dk = { qua: `l.expires_on < ${HOM_NAY}`, 'tat-ca': 'true', '': `l.expires_on <= ${HOM_NAY} + ${bao}` }[loc];
  const [[t], ds, chua] = await Promise.all([
    db.q(`select count(*) filter (where expires_on < ${HOM_NAY})::int qua, count(*) filter (where expires_on between ${HOM_NAY} and ${HOM_NAY} + $1::int)::int sap, count(*)::int tat, coalesce(sum(l.qty::bigint*p.cost) filter (where expires_on <= ${HOM_NAY} + $1::int),0)::bigint von, (select count(*)::int from products p where ${CHUA}) chua from lots l join products p on p.id=l.product_id where l.qty > 0`, [bao]),
    loc === 'chua' ? [] : db.q(`select l.id, l.qty, l.purchase_id, to_char(l.expires_on,'YYYY-MM-DD') han, l.expires_on - ${HOM_NAY} con, p.id pid, p.name, p.image_url, p.cost, p.price, p.kind, s.name ncc from lots l join products p on p.id=l.product_id left join purchases h on h.id=l.purchase_id left join suppliers s on s.id=h.supplier_id where l.qty > 0 and ${dk} order by l.expires_on, p.name limit 200`),
    loc === 'chua' ? db.q(`select p.id, p.name, p.image_url, (p.stock - coalesce((select sum(l.qty) from lots l where l.product_id=p.id),0))::int chua from products p where ${CHUA} order by p.updated_at desc, p.name limit 60`) : [],
  ]);
  const TAB: [string, string, number][] = [['', `Cần xử lý trong ${bao} ngày`, t.qua + t.sap], ['qua', 'Đã quá hạn', t.qua], ['tat-ca', 'Tất cả lô', t.tat], ['chua', 'Chưa ghi hạn', t.chua]];
  return <><div className="hang giua"><h1>Hạn dùng</h1>{chu && <Link href="/quan-ly/cai-dat">Đổi số ngày báo trước</Link>}</div>
    <div className="luoi"><div className={`o ${t.qua ? 'do' : ''}`} style={{ gap: 2 }}><span>Lô đã quá hạn</span><span className="so">{so(t.qua)}</span></div><div className="o kem" style={{ gap: 2 }}><span>Lô hết hạn trong {bao} ngày tới</span><span className="so">{so(t.sap)}</span></div>{chu && <div className="o" style={{ gap: 2 }}><span className="phu">Vốn của các lô này</span><span className="so">{tien(t.von)}</span></div>}</div>
    <div className="hang">{TAB.map(([k, ten, n]) => <Link key={k} className="chip" aria-current={k === loc ? 'page' : undefined} href={k ? `/quan-ly/han-dung?loc=${k}` : '/quan-ly/han-dung'}>{ten} ({so(n)})</Link>)}</div>
    {loc === 'chua' ? <><p className="phu">Xem ngày in trên bao bì rồi ghi vào đây. Từ lần nhập hàng sau, ghi hạn dùng ngay trong phiếu nhập.</p><div className="bang">{chua.length ? <table><thead><tr><th>Món</th><th className="p">Chưa ghi hạn</th><th>Số lượng và hạn dùng</th></tr></thead><tbody>{chua.map((p) => <tr key={p.id}><th><span className="mon"><Anh src={p.image_url} /><Link href={`/quan-ly/hang-hoa/${p.id}`}>{p.name}</Link></span></th><td className="p dam">{so(p.chua)}</td><td><Form action={ghiHan.bind(null, p.id)} nut="Ghi hạn" lop="vien" className="hang" key={p.chua}><input name="qty" aria-label={`Số lượng ${p.name}`} inputMode="numeric" defaultValue={p.chua} required style={{ width: 80 }} /><input type="date" name="han" aria-label={`Hạn dùng ${p.name}`} required style={{ width: 160 }} /></Form></td></tr>)}</tbody></table> : <p className="trong">Hàng trong tiệm đã ghi hạn hết.</p>}</div></>
      : <div className="bang">{ds.length ? <table><thead><tr><th>Món</th><th>Hạn dùng</th><th className="p">Còn</th><th className="p">Giá bán</th><th>Nhập từ</th><th>Lấy khỏi kệ</th></tr></thead><tbody>{ds.map((x) => <tr key={x.id}><th><span className="mon"><Anh src={x.image_url} /><Link href={`/quan-ly/hang-hoa/${x.pid}`}>{x.name}</Link></span></th><td>{ngayHan(x.han)}<br />{nhanHan(x.con, bao)}</td><td className="p dam">{so(x.qty)}</td><td className="p">{tien(x.price)}{chu && x.con >= 0 && x.kind === 'hang' && <><br /><Link className="nho" href={`/quan-ly/khuyen-mai?mon=${x.pid}`}>Giảm giá</Link></>}</td><td>{x.ncc ?? <span className="phu">Ghi tay</span>}{x.purchase_id && chu && <><br /><Link className="nho" href={`/quan-ly/nhap-hang/${x.purchase_id}`}>Phiếu {x.purchase_id}</Link></>}</td><td><Form action={haoHut.bind(null, x.pid)} nut="Trừ kho" lop="vien" className="hang" key={x.qty}><input type="hidden" name="lot" value={x.id} /><input type="hidden" name="note" value={`Bỏ lô hạn ${ngayHan(x.han)}`} /><input name="qty" aria-label={`Số lượng bỏ ${x.name}`} inputMode="numeric" defaultValue={x.qty} required style={{ width: 76 }} /></Form></td></tr>)}</tbody></table> : <p className="trong">{t.tat ? 'Không có lô nào trong mục này.' : 'Chưa có lô nào ghi hạn dùng. Ghi khi lập phiếu nhập, hoặc mở mục Chưa ghi hạn.'}</p>}</div>}</>;
}
