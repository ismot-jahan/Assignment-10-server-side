# KrishiHaat Server

Express.js + MongoDB/Mongoose backend for the KrishiHaat farm-to-home harvest pre-order platform.

## Features
- BetterAuth JWT verification via `jose` JWKS (`verifyToken`) + DB-backed role/verification guards.
- Crop management with delete protection when referenced by batches.
- Harvest batches with server-side search, filtering, sorting, pagination, and state transitions.
- SSLCommerz sandbox payment initiation, server-side validation, IPN, idempotency, and atomic `findOneAndUpdate` overselling protection (`refund_pending` fallback).
- Operator & Admin MongoDB aggregation analytics.
- Gemini AI Harvest Assistant grounded on live open batches.

## Deployment (Vercel / Node.js)
1. Set `MONGODB_URI`, `DB_NAME`, `CLIENT_URL`, `SERVER_URL`, `BETTER_AUTH_URL`, `JWT_JWKS_URL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_SANDBOX`, and `GEMINI_API_KEY`.
2. Point SSLCommerz `success_url`, `fail_url`, `cancel_url`, and `ipn_url` to your deployed `SERVER_URL`.
3. Verify `GET /health`.

## Suggested Server Commit Cadence (12+ commits)
1. `chore(server): initialize express project and folder structure`
2. `feat(server): add env config and cached mongodb connection`
3. `feat(server): implement betterauth jwks token and role middlewares`
4. `feat(server): add user module and profile endpoints`
5. `feat(server): add crop module with usage-guarded deletion`
6. `feat(server): add batch module with search, pagination, and transitions`
7. `feat(server): add order module with server-side pricing`
8. `feat(server): integrate sslcommerz validation and atomic inventory lock`
9. `feat(server): add operator aggregation stats and buyer reports`
10. `feat(server): add admin aggregation analytics and verification`
11. `feat(server): add grounded gemini harvest assistant with rate limit`
12. `chore(server): add seed and makeAdmin scripts plus deployment docs`
