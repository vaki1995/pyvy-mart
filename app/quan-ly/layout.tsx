import type { Metadata } from 'next';
export const metadata: Metadata = { title: { default: "Quản lý PyVy's Mart", template: "%s | Quản lý PyVy's Mart" }, robots: { index: false }, manifest: '/quan-ly.webmanifest' };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
