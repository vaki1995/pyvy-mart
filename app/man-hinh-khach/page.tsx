import { ManHinhKhach } from '@/components/man-hinh-khach';
import { docThongTin } from '@/lib/don-in';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Màn hình khách', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ ma?: string }> }) { return <ManHinhKhach ma={(await searchParams).ma ?? ''} sdt={(await docThongTin()).sdt} />; }
