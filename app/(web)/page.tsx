/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DaiBanner } from '@/components/web/banner';
import { CaiApp } from '@/components/web/cai-app';
import { Cuon } from '@/components/web/cuon';
import { Gio } from '@/components/web/hinh';
import { KhuMon } from '@/components/web/mon';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { docCaiDat } from '@/lib/nghiep-vu';
import { tien } from '@/lib/nhan';
import { ghepKhu, type Banner } from '@/lib/trang-chu';
import { banChay, dauNhom, docTrangChu, dsMon, dsNhom, moiVe, theoId, type MonWeb } from '@/lib/web';

const MAU = ['do', 'kem', 'hong', 'xanh'] as const;
const Anh = ({ b }: { b: Banner }) => { const x = <picture>{b.anhDt && <source media="(max-width: 760px)" srcSet={b.anhDt} />}<img src={b.anh} alt={b.ten} /></picture>; return b.link ? <Link className="w-bn" href={b.link}>{x}</Link> : <div className="w-bn">{x}</div>; };
export default async function Page() {
  const db = await getDb(), [t, nhoms, tt, cd] = await Promise.all([docTrangChu(), dsNhom(), docThongTin(), docCaiDat(db)]), khu = ghepKhu(t, nhoms).filter((k) => k.hien), co = (l: string) => khu.some((k) => k.loai === l);
  const [dau, km, ban, moi, nuoc, chon] = await Promise.all([
    dauNhom(khu.flatMap((k) => (k.loai === 'nhom' ? [k.nhom!] : []))),
    co('km') ? dsMon({ km: true, kind: null, moi: 16 }).then((x) => x.ds) : [], co('ban-chay') ? banChay(16) : [], co('moi') ? moiVe(16) : [], dsMon({ kind: 'nuoc', moi: 16 }).then((x) => x.ds),
    Promise.all(khu.map((k) => (k.loai === 'tu-chon' && k.ids?.length ? theoId(k.ids) : Promise.resolve([] as MonWeb[])))),
  ]);
  const hien = khu.map((k, i) => ({ ...k, id: `khu-${i}`, ds: k.loai === 'nhom' ? (dau.get(k.nhom!) ?? []) : k.loai === 'km' ? km : k.loai === 'ban-chay' ? ban : k.loai === 'moi' ? moi : k.loai === 'nuoc' ? nuoc : chon[i], link: k.loai === 'nhom' ? `/cho?nhom=${k.nhom}` : k.loai === 'km' ? '/cho?km=1' : k.loai === 'nuoc' ? '/nuoc' : k.loai === 'ban-chay' ? '/cho?sap=ban' : undefined })).filter((k) => k.ds.length);
  const mau: ReactNode[] = t.bannerMau ? [
    <Link key="a" className="w-bn w-ve do" href={nhoms.length ? '/cho' : '/nuoc'}><span><b className="so">Xuống tiệm chi, tiệm lên tới cửa</b><span>Giao tận căn hộ, phí giao {tien(cd.phiGiao)}{cd.mienPhiTu > 0 && `, miễn phí từ ${tien(cd.mienPhiTu)}`}</span><i>Mua ngay</i></span><span className="w-hinh" aria-hidden="true"><img src="/ve/banhmi.svg" alt="" style={{ left: '4%', bottom: '38%', width: '42%', rotate: '-58deg' }} /><img src="/ve/bongcai.svg" alt="" style={{ left: '34%', bottom: '48%', width: '36%' }} /><img src="/ve/sua.svg" alt="" style={{ right: '4%', bottom: '40%', width: '30%', rotate: '12deg' }} /><Gio co={300} /></span></Link>,
    ...(nuoc.length ? [<Link key="b" className="w-bn w-ve hong" href="/nuoc"><span><b className="so">Nước và cà phê pha khi bạn đặt</b><span>Chọn đường, đá, topping cho từng ly, từ {tien(Math.min(...nuoc.map((m) => m.price)))}</span><i>Xem menu</i></span><span className="w-hinh ba" aria-hidden="true"><img src="/ve/ly.svg" alt="" /><img src="/ve/ly.svg" alt="" /><img src="/ve/ly.svg" alt="" /></span></Link>] : []),
    ...(cd.tichDiem.bat ? [<Link key="c" className="w-bn w-ve kem" href="/tai-khoan"><span><b className="so">Mua càng quen, điểm càng dày</b><span>Cứ {tien(cd.tichDiem.dongMoiDiem)} được 1 điểm, 1 điểm trừ {tien(cd.tichDiem.giaTriDiem)}</span><i>Tạo tài khoản</i></span><span className="w-hinh hai" aria-hidden="true"><img src="/ve/cam.svg" alt="" /><img src="/ve/chuoi.svg" alt="" /><img src="/ve/trung.svg" alt="" /></span></Link>] : []),
  ] : [];
  const bn = [...t.banner.map((b, i) => <Anh key={`t${i}`} b={b} />), ...mau];
  return <main className="w-chu-trang"><h1 className="an">{tt.ten}, tạp hóa giao tận căn hộ</h1>
    {bn.length > 0 && <DaiBanner>{bn}</DaiBanner>}
    {hien.length > 1 && <Cuon ten="Các khu hàng" lop="w-tab">{hien.map((k, i) => <li key={k.id}><a href={`#${k.id}`} className={i ? '' : 'dau'}>{k.ten}</a></li>)}</Cuon>}
    {hien.map((k, i) => <KhuMon key={k.id} id={k.id} ten={k.ten} link={k.link} ds={k.ds} mau={k.loai === 'nuoc' ? 'hong' : MAU[i % MAU.length]} />)}
    {!hien.length && <div className="o"><h2>Tiệm đang lên hàng</h2><p>Gọi <a href={`tel:${tt.sdt}`}>{tt.sdt}</a> để đặt trong lúc chờ.</p></div>}
    <section className="w-nho"><div><h2>Tiệm chưa có món bạn cần?</h2><p>Ghi vào phần lời nhắn khi đặt hàng, hoặc gọi tiệm. Tiệm báo giá trước, bạn đồng ý rồi mới mua hộ.</p></div><a className="nut den to" href={`tel:${tt.sdt}`}>Gọi tiệm nhờ mua hộ</a></section>
    <div id="cai-app"><CaiApp /></div></main>;
}
