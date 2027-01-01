/** Nội dung trang chủ website do chủ tiệm sắp xếp: banner và các khu hàng. Dùng được cả ở trình duyệt. */
export type Banner = { anh: string; anhDt: string; link: string; ten: string };
export type Khu = { loai: 'km' | 'ban-chay' | 'moi' | 'nuoc' | 'nhom' | 'tu-chon'; ten: string; hien: boolean; nhom?: number; ids?: number[] };
export type TrangChu = { bannerMau: boolean; banner: Banner[]; khu: Khu[] };
const LOAI = ['km', 'ban-chay', 'moi', 'nuoc', 'nhom', 'tu-chon'];
export const KHU_GOC: Khu[] = [{ loai: 'km', ten: 'Khuyến mãi', hien: true }, { loai: 'ban-chay', ten: 'Mua nhiều', hien: true }, { loai: 'nuoc', ten: 'Nước và cà phê', hien: true }, { loai: 'moi', ten: 'Mới về', hien: true }];
const chu = (x: unknown, n: number) => String(x ?? '').trim().slice(0, n);
const link = (x: unknown) => { const t = chu(x, 300); return /^(\/(?!\/)|https:\/\/)/.test(t) ? t : ''; };
export function soatTrangChu(t: any): TrangChu {
  const ds = (x: unknown): any[] => (Array.isArray(x) ? x : []);
  return {
    bannerMau: t?.bannerMau !== false,
    banner: ds(t?.banner).slice(0, 10).map((b) => ({ anh: link(b?.anh), anhDt: link(b?.anhDt), link: link(b?.link), ten: chu(b?.ten, 120) })).filter((b) => b.anh),
    khu: ds(t?.khu).slice(0, 60).filter((k) => LOAI.includes(k?.loai)).map((k) => ({ loai: k.loai, ten: chu(k.ten, 60), hien: k.hien !== false, ...(k.loai === 'nhom' ? { nhom: Number(k.nhom) || 0 } : {}), ...(k.loai === 'tu-chon' ? { ids: ds(k.ids).map(Number).filter(Number.isInteger).slice(0, 40) } : {}) })),
  };
}
/** Nhóm hàng mới chưa có trong danh sách thì tự nối vào cuối; nhóm đã xóa thì bỏ. */
export function ghepKhu(t: TrangChu, nhoms: { id: number; name: string }[]): Khu[] {
  const k = (t.khu.length ? t.khu : KHU_GOC).filter((x) => x.loai !== 'nhom' || nhoms.some((n) => n.id === x.nhom));
  return [...k, ...nhoms.filter((n) => !k.some((x) => x.nhom === n.id)).map((n): Khu => ({ loai: 'nhom', ten: n.name, nhom: n.id, hien: true }))].map((x) => (x.loai === 'nhom' && !x.ten ? { ...x, ten: nhoms.find((n) => n.id === x.nhom)!.name } : x));
}
