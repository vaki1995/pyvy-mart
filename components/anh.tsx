/* eslint-disable @next/next/no-img-element */
export function Anh({ src, lon }: { src: string; lon?: boolean }) {
  return <span className={lon ? 'anh lon' : 'anh'}>{src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <img src="/brand/mark.svg" alt="" style={{ opacity: 0.25, width: '60%' }} />}</span>;
}
