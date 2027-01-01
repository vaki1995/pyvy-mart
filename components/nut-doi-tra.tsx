'use client';
import { useState } from 'react';
import { DoiTra } from './quay/doi-tra';
export function NutDoiTra({ don, chu = 'Đổi trả' }: { don?: number; chu?: string }) { const [mo, setMo] = useState(false); return <><button type="button" className={don ? 'nut vien' : 'nut'} onClick={() => setMo(true)}>{chu}</button>{mo && <DoiTra don={don} dong={() => setMo(false)} />}</>; }
