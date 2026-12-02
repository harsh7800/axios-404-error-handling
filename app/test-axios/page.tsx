'use client';

import axios from 'axios';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';

type LogLine = { text: string; kind: 'info' | 'success' | 'error' };

const ENDPOINT = '/api/test-not-found';

async function runDefaultValidateStatus(): Promise<LogLine[]> {
  const lines: LogLine[] = [];
  lines.push({ text: '--- Default validateStatus (reject 4xx/5xx) ---', kind: 'info' });

  try {
    const response = await api.get(ENDPOINT);
    lines.push({ text: `Success response: ${JSON.stringify(response.data)}`, kind: 'success' });
    lines.push({ text: `Success status: ${response.status}`, kind: 'success' });
  } catch (error) {
    lines.push({ text: `Caught error: ${error instanceof Error ? error.message : String(error)}`, kind: 'error' });

    if (axios.isAxiosError(error)) {
      lines.push({
        text: `Error response status: ${error.response?.status ?? 'undefined'}`,
        kind: 'error',
      });
      lines.push({
        text: `Error data: ${JSON.stringify(error.response?.data ?? null)}`,
        kind: 'error',
      });
    }
  }

  return lines;
}

async function runCustomValidateStatus(): Promise<LogLine[]> {
  const lines: LogLine[] = [];
  lines.push({ text: '--- validateStatus: status < 500 ---', kind: 'info' });

  const prev = api.defaults.validateStatus;
  api.defaults.validateStatus = (status) => status < 500;

  try {
    const response = await api.get(ENDPOINT);
    lines.push({ text: `Success response data: ${JSON.stringify(response.data)}`, kind: 'success' });
    lines.push({ text: `Success status: ${response.status}`, kind: 'success' });
  } catch (error) {
    lines.push({ text: `Caught error: ${error instanceof Error ? error.message : String(error)}`, kind: 'error' });

    if (axios.isAxiosError(error)) {
      lines.push({
        text: `Error response status: ${error.response?.status ?? 'undefined'}`,
        kind: 'error',
      });
      lines.push({
        text: `Error data: ${JSON.stringify(error.response?.data ?? null)}`,
        kind: 'error',
      });
    }
  } finally {
    api.defaults.validateStatus = prev;
  }

  return lines;
}

export default function TestAxiosPage() {
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);

  const runBoth = useCallback(async () => {
    setRunning(true);
    setLogs([]);

    const all: LogLine[] = [];
    for (const line of await runDefaultValidateStatus()) {
      all.push(line);
      console.log(line.text);
    }
    for (const line of await runCustomValidateStatus()) {
      all.push(line);
      console.log(line.text);
    }

    setLogs(all);
    setRunning(false);
  }, []);

  return (
    <main>
      <h1>Axios 404 error handling</h1>
      <p>
        Calls <code>{ENDPOINT}</code> (HTTP 404). Open DevTools console for raw logs.
      </p>
      <button type="button" onClick={runBoth} disabled={running}>
        {running ? 'Running…' : 'Run both scenarios'}
      </button>
      {logs.length > 0 && (
        <pre
          style={{
            marginTop: '1.5rem',
            padding: '1rem',
            background: '#111',
            color: '#eee',
            borderRadius: '8px',
            whiteSpace: 'pre-wrap',
          }}
        >
          {logs.map((l, i) => (
            <span key={i}>
              {l.text}
              {'\n'}
            </span>
          ))}
        </pre>
      )}
    </main>
  );
}