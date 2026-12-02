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
  withCredentials: true,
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

export type UnauthorizedPayload = {
  message: string;
  status: number;
  data: unknown;
};

type UnauthorizedHandler = (payload: UnauthorizedPayload) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let interceptorInstalled = false;

/**
 * Register client-side logout when any apiDefault request gets HTTP 401.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function installUnauthorizedInterceptor() {
  if (interceptorInstalled) return;
  interceptorInstalled = true;

  apiDefault.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        const url = error.config?.url ?? '';
        const isLoginAttempt = url.includes('/api/auth/login');
        if (!isLoginAttempt) {
          const body = error.response?.data;
          const apiMessage =
            body && typeof body === 'object' && 'message' in body
              ? String((body as { message: unknown }).message)
              : 'Unauthorized';
          unauthorizedHandler?.({
            message: apiMessage,
            status: error.response.status,
            data: body,
          });
        }
      }
      return Promise.reject(error);
    },
  );
}