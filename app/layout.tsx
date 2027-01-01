import type { Metadata } from 'next';
import { Alfa_Slab_One, Manrope } from 'next/font/google';
import './globals.css';

const slab = Alfa_Slab_One({ weight: '400', subsets: ['latin', 'vietnamese'], variable: '--slab' });
const manrope = Manrope({ subsets: ['latin', 'vietnamese'], variable: '--manrope' });
export const metadata: Metadata = { title: { default: "Quản lý PyVy's Mart", template: "%s | PyVy's Mart" }, icons: '/brand/mark.svg', robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="vi" className={`${slab.variable} ${manrope.variable}`}><body>{children}</body></html>;
}
