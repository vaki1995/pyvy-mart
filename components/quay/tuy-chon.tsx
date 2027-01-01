'use client';
import { useState } from 'react';
import { tien } from '@/lib/nhan';
import type { NhomTuyChon } from '@/lib/nghiep-vu';

export const macDinh = (g: NhomTuyChon[]) => g.flatMap((n) => n.options.filter((o) => o.preset).map((o) => o.id));
export const giaTuyChon = (g: NhomTuyChon[], chon: number[]) => g.flatMap((n) => n.options).reduce((a, o) => a + (chon.includes(o.id) ? o.price : 0), 0);
export const chuTuyChon = (g: NhomTuyChon[], chon: number[]) => g.flatMap((n) => n.options).filter((o) => chon.includes(o.id)).map((o) => o.name).join(', ');
export const thieu = (g: NhomTuyChon[], chon: number[]) => g.find((n) => n.options.filter((o) => chon.includes(o.id)).length < n.min);
/** Chọn vị, đường, đá, topping cho một ly. Dùng chung cho quầy và website. */
export function TuyChon({ nhom, chon, doi }: { nhom: NhomTuyChon[]; chon: number[]; doi: (c: number[]) => void }) {
  const bam = (g: NhomTuyChon, id: number) => {
    const trong = g.options.map((o) => o.id), co = chon.filter((x) => trong.includes(x));
    if (g.max === 1) { doi(co.includes(id) ? (g.min ? chon : chon.filter((x) => x !== id)) : [...chon.filter((x) => !trong.includes(x)), id]); return; }
    if (co.includes(id)) doi(chon.filter((x) => x !== id)); else if (co.length < g.max) doi([...chon, id]);
  };
  return <>{nhom.map((g) => <fieldset key={g.id} className="nhom-chon"><legend>{g.name} <span className="phu nho">{g.max === 1 ? (g.min ? 'chọn 1' : 'chọn tối đa 1') : `chọn tối đa ${g.max}`}</span></legend><div className="hang">{g.options.map((o) => <button type="button" key={o.id} className="chip vien" aria-pressed={chon.includes(o.id)} onClick={() => bam(g, o.id)}>{o.name}{o.price > 0 && <span>+{tien(o.price)}</span>}</button>)}</div></fieldset>)}</>;
}
export function useTuyChon(nhom: NhomTuyChon[], dau?: number[]) { return useState(() => dau ?? macDinh(nhom)); }
