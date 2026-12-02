import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>HTTP status &amp; Axios</h1>
      <p className={styles.subtitle}>
        A small interactive demo: same <strong>404</strong> endpoint, two Axios setups, and a clear
        comparison of where <code>response.status</code> shows up.
      </p>
      <Link className={styles.cta} href="/test-axios">
        Open interactive demo →
      </Link>
    </main>
  );
}