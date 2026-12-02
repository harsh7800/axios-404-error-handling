'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/test-axios', label: '404 demo' },
  { href: '/test-401', label: '401 + auth' },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <header className="shellHeader">
      <div>
        <p className="shellBrand">Axios lab</p>
        <nav style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{
                fontWeight: pathname === href ? 700 : 500,
                textDecoration: pathname === href ? 'underline' : 'none',
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      {!isHome && <Link href="/">← Home</Link>}
    </header>
  );
}