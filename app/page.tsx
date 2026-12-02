import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>HTTP status &amp; Axios</h1>
      <p className={styles.subtitle}>
        Interactive demos for <strong>404</strong> and <strong>401</strong>: where Axios puts HTTP
        status, plus cookie auth and auto-logout on unauthorized responses.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
        <Link className={styles.cta} href="/test-axios">
          404 status demo →
        </Link>
        <Link className={styles.cta} href="/test-401" style={{ background: 'var(--ok)' }}>
          401 + authentication demo →
        </Link>
      </div>
    </main>
  );
}