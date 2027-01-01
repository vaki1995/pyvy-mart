/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { CaiApp } from '@/components/web/cai-app';
import { GIO } from '@/components/web/hinh';
import { LuoiMon, MenuNuoc } from '@/components/web/mon';
import { getDb } from '@/lib/db';
import { docThongTin } from '@/lib/don-in';
import { docCaiDat } from '@/lib/nghiep-vu';
import { tien } from '@/lib/nhan';
import { dsMon, dsNhom } from '@/lib/web';
export default async function Page() {
  const [hang, nuoc, nhom, tt, cd] = await Promise.all([dsMon({ moi: 10 }), dsMon({ kind: 'nuoc', moi: 8 }), dsNhom(), docThongTin(), docCaiDat(await getDb())]), co = hang.ds.length > 0;
  return <main>
    <section className="w-mo"><div className="w-hop"><div><h1>Xuống tiệm chi, tiệm lên tới cửa.</h1><p>{co ? 'Tạp hóa, nước và cà phê' : 'Nước và cà phê pha tại tiệm'}, giao tận căn hộ trong nội khu. Phí giao {tien(cd.phiGiao)}{cd.mienPhiTu > 0 && `, miễn phí từ ${tien(cd.mienPhiTu)}`}.</p><div className="hang">{co && <Link className="nut den to" href="/cho">Chọn hàng</Link>}<Link className={`nut to ${co ? 'vien' : 'den'}`} href="/nuoc">Xem menu nước</Link></div></div>
      <div className="w-gio-lon" aria-hidden="true">{[['banhmi', 12, 0, 38, -58], ['bongcai', 38, -4, 34, 0], ['sua', 66, 4, 28, 14]].map(([t, l, o, w, r]) => <img key={t} src={`/ve/${t}.svg`} alt="" style={{ left: `${l}%`, top: `${o}%`, width: `${w}%`, transform: `rotate(${r}deg)` }} />)}<svg viewBox="206 366 273 236"><path d={GIO} fill="#F8F9F6" /><circle cx="342.41" cy="411.21" r="20" fill="#E11F28" /><path d="M425.33 483.53C425.33 529.32 388.21 566.44 342.41 566.44C296.62 566.44 259.50 529.32 259.50 483.53L281.71 483.53C281.75 486.05 281.93 488.55 282.28 491.01C284.51 507.50 293.37 521.91 306.10 531.42C316.23 538.99 328.79 543.48 342.41 543.48C375.69 543.48 402.71 516.70 403.12 483.53Z" fill="#E11F28" /><path fillRule="evenodd" d="M288.40 510.80C292.51 518.89 298.80 525.80 306.48 530.67C308.71 527.61 309.62 523.67 308.82 519.82C308.07 516.23 305.97 513.15 302.91 511.14C299.84 509.13 296.17 508.44 292.58 509.19C291.10 509.5 289.69 510.05 288.40 510.80M308.49 554.48L303.55 552.18C286.42 544.18 273.00 529.41 266.72 511.65L264.90 506.51L268.18 502.16C273.16 495.55 280.35 490.99 288.44 489.31C297.34 487.45 306.42 489.17 314.03 494.16C321.64 499.14 326.85 506.78 328.70 515.68C331.62 529.71 325.37 544.17 313.14 551.64Z" fill="#E11F28" /></svg></div></div></section>
    {co && <section className="w-hop w-khu"><div className="hang giua"><h2 className="so">Trên kệ hôm nay</h2><Link href="/cho">Xem cả tiệm</Link></div><div className="w-nhom">{nhom.map((g) => <Link key={g.id} className="chip" href={`/cho?nhom=${g.id}`}>{g.name}</Link>)}</div><LuoiMon ds={hang.ds} /></section>}
    {nuoc.ds.length > 0 && <section className="w-nuoc"><div className="w-hop w-khu"><div className="hang giua"><h2 className="so">Nước và cà phê pha tại tiệm</h2><Link href="/nuoc">Xem cả menu</Link></div><MenuNuoc ds={nuoc.ds} /></div></section>}
    <section className="w-nho"><div className="w-hop"><h2 className="so">Tiệm chưa có món bạn cần?</h2><p>Ghi vào phần lời nhắn khi đặt hàng, hoặc gọi tiệm. Tiệm báo giá trước, bạn đồng ý rồi mới mua hộ.</p><a className="nut to" href={`tel:${tt.sdt}`}>Gọi tiệm nhờ mua hộ</a></div></section>
    <CaiApp /></main>;
}
