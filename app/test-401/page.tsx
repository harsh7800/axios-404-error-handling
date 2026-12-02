'use client';

import axios from 'axios';
import { useCallback, useState } from 'react';
import { useAuth } from '@/app/components/AuthProvider';
import { apiDefault, apiResolves4xx } from '@/lib/api';
import styles from '../test-axios/page.module.css';
import authStyles from './page.module.css';

const PROTECTED = '/api/protected';
const SIMULATE_EXPIRE = '/api/auth/simulate-expire';

const CODE_EXPIRE = `// Sign in first, then click the CTA

try {
  await apiDefault.post('${SIMULATE_EXPIRE}');
} catch (error) {
  if (axios.isAxiosError(error)) {
    error.response.status;              // 401
    error.response.data.message;       // "Session has expired"
  }
  // Response interceptor already ran:
  //   setUser(null) + sessionExpired banner
}`;

const CODE_INTERCEPTOR = `// lib/api.ts — auto logout on 401 (apiDefault only)

apiDefault.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      unauthorizedHandler?.({ message, status, data }); // clears user + banner
    }
    return Promise.reject(error);
  },
);`;

const CODE_CASE1 = `// Default Axios — 401 rejects → catch

try {
  const response = await apiDefault.get('${PROTECTED}');
  status = response.status;
} catch (error) {
  if (axios.isAxiosError(error)) {
  statusFromError = error.response?.status; // 401
  }
  // Interceptor also ran → session cleared in UI
}`;

const CODE_CASE2 = `// validateStatus < 500 — 401 resolves → try

try {
  const response = await apiResolves4xx.get('${PROTECTED}');
  status = response.status; // 401 when logged out
  data = response.data;
} catch (error) {
  // skipped for 401
}`;

type ScenarioResult = {
  title: string;
  printed: Record<string, unknown>;
  explanation: string[];
};

async function runDefaultProtected(): Promise<ScenarioResult> {
  let statusFromResponse: number | null = null;
  let statusFromError: number | null = null;
  let data: unknown = null;
  let branch: 'try' | 'catch' = 'try';
  let message: string | undefined;

  try {
    const response = await apiDefault.get(PROTECTED);
    statusFromResponse = response.status;
    data = response.data;
  } catch (error) {
    branch = 'catch';
    message = error instanceof Error ? error.message : String(error);
    if (axios.isAxiosError(error) && error.response) {
      statusFromError = error.response.status;
      data = error.response.data;
    }
  }

  return {
    title: 'Case 1 — Default Axios + 401 interceptor',
    printed: {
      path: branch,
      'response.status': statusFromResponse,
      'error.response.status': statusFromError,
      data,
      message: message ?? null,
    },
    explanation: [
      'Without a session cookie, GET /api/protected returns HTTP 401.',
      'Default validateStatus rejects → catch runs.',
      'error.response.status is 401 — this is where you read status in production.',
      'The response interceptor clears client auth state (same pattern as logout on expired token).',
    ],
  };
}

async function runResolves4xxProtected(): Promise<ScenarioResult> {
  let statusFromResponse: number | null = null;
  let data: unknown = null;
  let branch: 'try' | 'catch' = 'try';

  try {
    const response = await apiResolves4xx.get(PROTECTED);
    statusFromResponse = response.status;
    data = response.data;
    branch = 'try';
  } catch (error) {
    branch = 'catch';
    if (axios.isAxiosError(error) && error.response) {
      data = error.response.data;
    }
  }

  return {
    title: 'Case 2 — validateStatus < 500',
    printed: {
      path: branch,
      'response.status': statusFromResponse,
      data,
      note: '401 interceptor on apiDefault does NOT run on apiResolves4xx instance',
    },
    explanation: [
      'With validateStatus < 500, 401 resolves as success.',
      'response.status is 401 in try — you must check status manually.',
      'Logout interceptor is only on apiDefault; use one client strategy per app.',
    ],
  };
}

async function runSimulateExpiredSession(): Promise<ScenarioResult> {
  let statusFromError: number | null = null;
  let data: unknown = null;
  let message: string | undefined;

  try {
    await apiDefault.post(SIMULATE_EXPIRE);
    return {
      title: 'Simulate expired session',
      printed: { unexpected: 'request succeeded' },
      explanation: ['Expected HTTP 401 — something went wrong.'],
    };
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
    if (axios.isAxiosError(error) && error.response) {
      statusFromError = error.response.status;
      data = error.response.data;
    }
  }

  return {
    title: 'Expired session — handled 401',
    printed: {
      path: 'catch',
      'error.response.status': statusFromError,
      data,
      axiosMessage: message ?? null,
      uiAction: 'AuthProvider cleared user + sessionExpired banner',
    },
    explanation: [
      'Server cleared the httpOnly cookie and returned HTTP 401.',
      'error.response.data.message is "Session has expired".',
      'Axios interceptor read status 401 and ran the unauthorized handler.',
      'UI shows "Not signed in" and the session-expired banner — no manual redirect required.',
    ],
  };
}

export default function Test401Page() {
  const { user, loading, login, logout, sessionExpired, clearSessionExpired } = useAuth();
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('demo');
  const [authError, setAuthError] = useState<string | null>(null);
  const [case1, setCase1] = useState<ScenarioResult | null>(null);
  const [case2, setCase2] = useState<ScenarioResult | null>(null);
  const [expireResult, setExpireResult] = useState<ScenarioResult | null>(null);
  const [busy, setBusy] = useState<'login' | 'case1' | 'case2' | 'expire' | null>(null);

  const handleLogin = useCallback(async () => {
    setBusy('login');
    setAuthError(null);
    const result = await login(username, password);
    if (!result.ok) setAuthError(result.message ?? 'Login failed');
    setBusy(null);
  }, [login, username, password]);

  const runCase1 = useCallback(async () => {
    setBusy('case1');
    setCase1(null);
    setCase1(await runDefaultProtected());
    setBusy(null);
  }, []);

  const runCase2 = useCallback(async () => {
    setBusy('case2');
    setCase2(null);
    setCase2(await runResolves4xxProtected());
    setBusy(null);
  }, []);

  const runExpire = useCallback(async () => {
    setBusy('expire');
    setExpireResult(null);
    clearSessionExpired();
    setExpireResult(await runSimulateExpiredSession());
    setBusy(null);
  }, [clearSessionExpired]);

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.title}>401, auth &amp; Axios</h1>
        <p className={styles.lead}>
          Sign in with the demo account, then call a{' '}
          <strong>cookie-protected</strong> API. When the server returns{' '}
          <strong>401</strong>, the shared Axios client reads{' '}
          <code>error.response.status</code> and clears the session.
        </p>
        <div className={styles.endpointRow}>
          <span className={styles.endpointLabel}>Protected endpoint</span>
          <code>{PROTECTED}</code>
          <span className={styles.statusBadge}>HTTP 401 when logged out</span>
        </div>
      </header>

      <section className={authStyles.authPanel}>
        <h2 className={authStyles.authTitle}>Demo authentication</h2>
        <p className={authStyles.authLead}>
          HttpOnly session cookie set by <code>POST /api/auth/login</code>. Sent automatically because
          Axios uses <code>withCredentials: true</code>.
        </p>
        <p className={authStyles.credHint}>Username: demo · Password: demo</p>
        <div className={authStyles.authRow}>
          <span
            className={`${authStyles.sessionBadge} ${
              user ? authStyles.sessionOn : authStyles.sessionOff
            }`}
          >
            {loading ? 'Checking session…' : user ? `Signed in as ${user.username}` : 'Not signed in'}
          </span>
        </div>
        {!user ? (
          <div className={authStyles.form}>
            <div className={authStyles.field}>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className={authStyles.field}>
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <button
              type="button"
              className={authStyles.formBtn}
              onClick={handleLogin}
              disabled={busy !== null}
            >
              {busy === 'login' ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={`${authStyles.formBtn} ${authStyles.formBtnSecondary}`}
            onClick={() => void logout()}
            disabled={busy !== null}
          >
            Sign out
          </button>
        )}
        {authError && <p className={authStyles.authError}>{authError}</p>}
        {sessionExpired && (
          <p className={authStyles.sessionExpiredBanner} role="alert">
            Handled 401: {sessionExpired.message} (HTTP {sessionExpired.status}) — you were signed out
            automatically.
          </p>
        )}
      </section>

      <section className={authStyles.expirePanel} aria-labelledby="expire-heading">
        <h2 id="expire-heading" className={authStyles.expireTitle}>
          Simulate expired session
        </h2>
        <p className={authStyles.expireLead}>
          Sign in, then click below. The server invalidates your cookie and responds with{' '}
          <strong>401</strong> and <code>message: &quot;Session has expired&quot;</code>. The Axios
          interceptor turns that into a client-side logout.
        </p>
        <pre className={styles.jsonBlock} style={{ marginBottom: '1rem', fontSize: '0.76rem' }}>
          {CODE_EXPIRE}
        </pre>
        <button
          type="button"
          className={authStyles.expireBtn}
          onClick={runExpire}
          disabled={busy !== null || !user}
          title={!user ? 'Sign in first' : undefined}
        >
          {busy === 'expire' ? 'Triggering 401…' : 'Trigger expired session (401)'}
        </button>
        {!user && !loading && (
          <p className={authStyles.authError} style={{ marginTop: '0.75rem' }}>
            Sign in with demo / demo to enable this CTA.
          </p>
        )}
        {expireResult && (
          <div className={styles.result} style={{ marginTop: '1rem' }}>
            <p className={styles.resultTitle}>Result</p>
            <pre className={styles.jsonBlock}>{JSON.stringify(expireResult.printed, null, 2)}</pre>
            <ul className={styles.whyList}>
              {expireResult.explanation.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className={styles.codeShowcase} aria-labelledby="code-401">
        <h2 id="code-401" className={styles.codeShowcaseTitle}>
          Logout on 401 (interceptor)
        </h2>
        <p className={styles.codeShowcaseLead}>
          Registered once in <code>AuthProvider</code>. Any <code>apiDefault</code> request that gets
          401 runs the handler and sets <code>user</code> to <code>null</code>.
        </p>
        <div className={styles.codeFile}>
          <p className={styles.codeFilePath}>lib/api.ts</p>
          <pre className={styles.jsonBlock}>{CODE_INTERCEPTOR}</pre>
        </div>
      </section>

      <div className={styles.grid}>
        <ScenarioCard
          variant={1}
          title="Read 401 in catch"
          description="Default Axios on GET /api/protected. Interceptor clears session when logged out."
          config="apiDefault + response interceptor"
          clientCode={CODE_CASE1}
          buttonLabel={busy === 'case1' ? 'Calling…' : 'Run Case 1 — call protected API'}
          buttonClass={styles.btnCase1}
          onClick={runCase1}
          disabled={busy !== null}
          result={case1}
        />
        <ScenarioCard
          variant={2}
          title="401 in try (custom validateStatus)"
          description="Same endpoint with apiResolves4xx — 401 becomes a resolved response."
          config="apiResolves4xx (no 401 interceptor)"
          clientCode={CODE_CASE2}
          buttonLabel={busy === 'case2' ? 'Calling…' : 'Run Case 2'}
          buttonClass={styles.btnCase2}
          onClick={runCase2}
          disabled={busy !== null}
          result={case2}
        />
      </div>

      <section className={styles.summary}>
        <h2 className={styles.summaryTitle}>Try this flow</h2>
        <ol className={styles.whyList}>
          <li>Logged out → Run Case 1 → see <code>error.response.status: 401</code> and &quot;Not signed in&quot;.</li>
          <li>Sign in → Run Case 1 → <code>response.status: 200</code> with user payload.</li>
          <li>
            Sign in → <strong>Trigger expired session</strong> → 401 body + auto logout banner.
          </li>
          <li>Sign out → Run Case 1 → 401 + interceptor (same handler path).</li>
        </ol>
      </section>
    </main>
  );
}

function ScenarioCard({
  variant,
  title,
  description,
  config,
  clientCode,
  buttonLabel,
  buttonClass,
  onClick,
  disabled,
  result,
}: {
  variant: 1 | 2;
  title: string;
  description: string;
  config: string;
  clientCode: string;
  buttonLabel: string;
  buttonClass: string;
  onClick: () => void;
  disabled: boolean;
  result: ScenarioResult | null;
}) {
  const cardClass = variant === 1 ? styles.cardCase1 : styles.cardCase2;

  return (
    <article className={`${styles.card} ${cardClass}`}>
      <div className={styles.cardHeader}>
        <span className={styles.caseNumber} aria-hidden>
          {variant}
        </span>
        <div>
          <h2 className={styles.cardTitle}>{title}</h2>
          <p className={styles.cardDesc}>{description}</p>
        </div>
      </div>
      <p className={styles.configPill}>{config}</p>
      <div className={styles.cardCode}>
        <p className={styles.cardCodeLabel}>Client code</p>
        <pre className={styles.jsonBlock}>{clientCode}</pre>
      </div>
      <button
        type="button"
        className={`${styles.button} ${buttonClass}`}
        onClick={onClick}
        disabled={disabled}
      >
        {buttonLabel}
      </button>
      {result && <ResultPanel result={result} />}
    </article>
  );
}

function ResultPanel({ result }: { result: ScenarioResult }) {
  const path = result.printed.path as string | undefined;
  const pathClass = path === 'try' ? styles.pathTry : styles.pathCatch;

  return (
    <div className={styles.result}>
      <p className={styles.resultTitle}>Result</p>
      {path && (
        <span className={`${styles.pathBadge} ${pathClass}`}>Executed: {path} block</span>
      )}
      <pre className={styles.jsonBlock}>{JSON.stringify(result.printed, null, 2)}</pre>
      <ul className={styles.whyList}>
        {result.explanation.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}