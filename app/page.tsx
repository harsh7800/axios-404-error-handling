import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Axios 404 test app</h1>
      <p>
        <Link href="/test-axios">Open Axios verification page</Link>
      </p>
    </main>
  );
}