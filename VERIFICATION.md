# Axios 404 handling — verified results

## Locations

| Piece | Path |
| --- | --- |
| Backend `GET /api/test-not-found` | `app/api/test-not-found/route.ts` |
| Axios instance | `lib/api.ts` |
| Frontend test UI | `app/test-axios/page.tsx` |

## How to run

```bash
npm install
npm run dev
```

Open `http://localhost:3000/test-axios`, click **Run both scenarios**, and check the on-page log plus the browser console.

## Scenario 1 — default `validateStatus`

Axios treats status codes outside **200–299** as errors. A **404** rejects the promise, so execution goes to **`catch`**.

**Observed console output (captured via `node scripts/verify-axios.mjs` with `PORT=3001`):**

```
--- Default validateStatus (reject 4xx/5xx) ---
Caught error: Request failed with status code 404
Error response status: 404
Error data: {"success":false,"message":"Resource not found","statusCode":404}
```

- Success-path `response.status` does **not** run.
- HTTP status is available on **`error.response.status`**.
- JSON body is on **`error.response.data`**.

## Scenario 2 — `validateStatus: (status) => status < 500`

While this is set on the shared instance, **404** is treated as success; the promise resolves and **`try`** runs.

**Observed console output (same run):**

```
--- validateStatus: status < 500 ---
Success response data: {"success":false,"message":"Resource not found","statusCode":404}
Success status: 404
```

- **`catch`** does not run for 404.
- Status and body are on the normal **`response`** object: `response.status`, `response.data`.

## API smoke check (actual HTTP status)

```bash
curl -i http://localhost:3000/api/test-not-found
```

Expect `HTTP/1.1 404` and the JSON payload in the body.

## Conclusion

With Axios defaults, HTTP error statuses (including **404**) do **not** appear on a successful `response` in `try`. They surface as a rejected promise; for Axios errors, use **`error.response.status`** and **`error.response.data`**. Custom **`validateStatus`** changes which status codes resolve vs reject without changing the wire response.