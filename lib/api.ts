import axios from 'axios';

/** Base URL for same-origin API calls (set at runtime on the client). */
function getBaseURL(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

/**
 * Dedicated Axios instance for HTTP status / error-handling tests.
 * Default validateStatus is unchanged unless toggled in the test UI.
 */
export const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
});