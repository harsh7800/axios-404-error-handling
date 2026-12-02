import axios from 'axios';

function getBaseURL(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

const sharedConfig = {
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
};

/**
 * Case 1 — Axios default: only 2xx resolve. 4xx/5xx reject; there is no `response` in `try`.
 */
export const apiDefault = axios.create(sharedConfig);

/**
 * Case 2 — Treats 4xx as success: non-5xx statuses resolve, so `response.status` is available in `try`.
 */
export const apiResolves4xx = axios.create({
  ...sharedConfig,
  validateStatus: (status) => status < 500,
});

/** @deprecated Use apiDefault or apiResolves4xx in tests */
export const api = apiDefault;