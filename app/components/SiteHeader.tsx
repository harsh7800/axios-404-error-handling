'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <header className="shellHeader">
      <p className="shellBrand">Axios lab</p>
      {!isHome && (
        <Link href="/">← Home</Link>
      )}
    </header>
  );
}