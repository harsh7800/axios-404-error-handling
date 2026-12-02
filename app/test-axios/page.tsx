'use client';

import { useCallback, useState } from 'react';
import { apiDefault, apiResolves4xx } from '@/lib/api';
import styles from './page.module.css';

const ENDPOINT = '/api/test-not-found';

const CODE_LIB_API = `// lib/api.ts — this line is the whole behavioral difference

export const apiDefault = axios.create(sharedConfig);
// Default validateStatus: only HTTP 2xx resolve as success.
// 404 → promise rejects → catch

export const apiResolves4xx = axios.create({
  ...sharedConfig,
  validateStatus: (status) => status < 500,
});
// 404 counts as success → promise resolves → try gets response.status`;

const CODE_CASE1_CLIENT = `// Case 1 handler (this page)

try {
  const response = await apiDefault.get('${ENDPOINT}');
  responseStatus = response.status; // never runs when API returns 404
  responseData = response.data;
} catch (error) {
  // lands here on 404 — demo only logs error.message
  // real apps: error.response.status === 404
}`;

const CODE_CASE2_CLIENT = `// Case 2 handler (this page)

try {
  const response = await apiResolves4xx.get('${ENDPOINT}');
  responseStatus = response.status; // 404
  responseData = response.data;     // JSON body
} catch (error) {
  // not executed for 404 with validateStatus < 500
}`;

type ScenarioResult = {
  title: string;
  printed: Record<string, unknown>;
  explanation: string[];
};

async function runCase1OnlySuccessPath(): Promise<ScenarioResult> {
  let responseStatus: number | null = null;
  let responseData: unknown = null;
  let branch: 'try' | 'catch' = 'try';
  let catchMessage: string | undefined;

  try {
    const response = await apiDefault.get(ENDPOINT);
    responseStatus = response.status;
    responseData = response.data;
    branch = 'try';
  } catch (error) {
    branch = 'catch';
    catchMessage = error instanceof Error ? error.message : String(error);
  }

  const printed = {
    path: branch,
    'response.status': responseStatus,
    'response.data': responseData,
    'catch message (only)': catchMessage ?? null,
    note:
      branch === 'catch'
        ? 'No response object was returned to try — status is not on response.status'
        : undefined,
  };

  return {
    title: 'Case 1 — Default Axios (success path only)',
    printed,
    explanation: [
      'Axios default validateStatus accepts only HTTP 2xx as success.',
      'Our API returns 404, so the promise rejects and code jumps to catch.',
      'Because we only assign response.status inside try, response.status stays null.',
      'The error message mentions "404" as text, but there is no response.status on the Error object.',
      'The real HTTP status exists on error.response.status — only if you read it in catch.',
    ],
  };
}

async function runCase2SeeStatusOnResponse(): Promise<ScenarioResult> {
  let responseStatus: number | null = null;
  let responseData: unknown = null;
  let branch: 'try' | 'catch' = 'try';
  let catchMessage: string | undefined;

  try {
    const response = await apiResolves4xx.get(ENDPOINT);
    responseStatus = response.status;
    responseData = response.data;
    branch = 'try';
  } catch (error) {
    branch = 'catch';
    catchMessage = error instanceof Error ? error.message : String(error);
  }

  const printed = {
    path: branch,
    'response.status': responseStatus,
    'response.data': responseData,
    'catch message': catchMessage ?? null,
  };

  return {
    title: 'Case 2 — Custom validateStatus (status < 500)',
    printed,
    explanation: [
      'This instance sets validateStatus: (status) => status < 500.',
      '404 is no longer treated as a failed request, so the promise resolves.',
      'The try block runs: response.status is 404 and response.data is the JSON error body.',
      'You can branch on response.status inside try instead of using catch.',
    ],
  };
}

export default function TestAxiosPage() {
  const [case1, setCase1] = useState<ScenarioResult | null>(null);
  const [case2, setCase2] = useState<ScenarioResult | null>(null);
  const [loading, setLoading] = useState<'case1' | 'case2' | null>(null);

  const runCase1 = useCallback(async () => {
    setLoading('case1');
    setCase1(null);
    const result = await runCase1OnlySuccessPath();
    console.log('[Case 1]', result.printed);
    setCase1(result);
    setLoading(null);
  }, []);

  const runCase2 = useCallback(async () => {
    setLoading('case2');
    setCase2(null);
    const result = await runCase2SeeStatusOnResponse();
    console.log('[Case 2]', result.printed);
    setCase2(result);
    setLoading(null);
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.title}>Where does HTTP status show up?</h1>
        <p className={styles.lead}>
          Both buttons call the same backend. The only difference is how Axios is configured and
          which object you read in your code.
        </p>
        <div className={styles.endpointRow}>
          <span className={styles.endpointLabel}>Test endpoint</span>
          <code>{ENDPOINT}</code>
          <span className={styles.statusBadge}>HTTP 404</span>
        </div>
      </header>

      <section className={styles.codeShowcase} aria-labelledby="code-heading">
        <h2 id="code-heading" className={styles.codeShowcaseTitle}>
          The code that makes the difference
        </h2>
        <p className={styles.codeShowcaseLead}>
          The API route is identical for both buttons. Behavior changes only because of the Axios
          instance and which branch runs after the request.
        </p>
        <div className={styles.codeFile}>
          <p className={styles.codeFilePath}>lib/api.ts</p>
          <pre className={styles.jsonBlock}>{CODE_LIB_API}</pre>
          <p className={styles.codeExplain}>
            <strong>Case 1</strong> uses <code>apiDefault</code> (Axios treats 404 as failure).{' '}
            <strong>Case 2</strong> uses <code>apiResolves4xx</code> so 404 still returns a normal{' '}
            <code>response</code> object in <code>try</code>.
          </p>
        </div>
      </section>

      <div className={styles.grid}>
        <ScenarioCard
          variant={1}
          title="Status missing on response"
          description="Default Axios. Code only reads response.status inside try — a common pattern that fails on 4xx."
          config="validateStatus: default (2xx only)"
          clientCode={CODE_CASE1_CLIENT}
          buttonLabel={loading === 'case1' ? 'Calling API…' : 'Run Case 1'}
          buttonClass={styles.btnCase1}
          onClick={runCase1}
          disabled={loading !== null}
          result={case1}
        />
        <ScenarioCard
          variant={2}
          title="Status visible on response"
          description="Custom validateStatus. 404 resolves as success, so try receives a full response object."
          config="validateStatus: (status) => status < 500"
          clientCode={CODE_CASE2_CLIENT}
          buttonLabel={loading === 'case2' ? 'Calling API…' : 'Run Case 2'}
          buttonClass={styles.btnCase2}
          onClick={runCase2}
          disabled={loading !== null}
          result={case2}
        />
      </div>

      <section className={styles.summary} aria-labelledby="compare-heading">
        <h2 id="compare-heading" className={styles.summaryTitle}>
          Quick comparison
        </h2>
        <table className={styles.compareTable}>
          <thead>
            <tr>
              <th scope="col"> </th>
              <th scope="col">Case 1</th>
              <th scope="col">Case 2</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Promise on 404</th>
              <td>Rejects → <code>catch</code></td>
              <td>Resolves → <code>try</code></td>
            </tr>
            <tr>
              <th scope="row"><code>response.status</code></th>
              <td>
                <code>null</code> (never assigned)
              </td>
              <td>
                <code>404</code>
              </td>
            </tr>
            <tr>
              <th scope="row">Where to read status</th>
              <td>
                Need <code>error.response.status</code> in catch (not used in Case 1 demo)
              </td>
              <td>
                <code>response.status</code> in try
              </td>
            </tr>
          </tbody>
        </table>
        <p className={styles.hint}>
          Tip: Open DevTools → Console when you run either case; the same JSON is logged there.
        </p>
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
        <p className={styles.cardCodeLabel}>Client code for this button</p>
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
        <span className={`${styles.pathBadge} ${pathClass}`}>
          Executed: {path} block
        </span>
      )}
      <p className={styles.outputLabel}>Printed output</p>
      <pre className={styles.jsonBlock}>{JSON.stringify(result.printed, null, 2)}</pre>
      <ul className={styles.whyList}>
        {result.explanation.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
