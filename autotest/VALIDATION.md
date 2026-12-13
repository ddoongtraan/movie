# Validation notes

Baseline: movie/main at 64da3cb9f57bf4342b67374d386f3ec7a93cc1eb, checked 2026-12-13.

- Deployed website/API with aligned Java tests: 19/20 passed. The remaining invalid-password case reproduces the admin login bypass in the old deployed frontend.
- New frontend production build and the real new password handler tested locally. A temporary verification gateway forwarded all other API requests to the deployed API. This verifies frontend/handler integration but is not a deployment test of the complete PostgreSQL backend.
- Final Java run from autotest/run-tests.ps1: 20 tests passed, zero failures/errors/skips against the local frontend/password handler and deployed data API gateway.
- Unit tests: 12 passed, including missing configuration, malformed payload, wrong credentials and valid credentials for password login.
- TypeScript check and client/server build passed.
- Additional focused home/admin checks passed (7 tests).

Deployment requires both frontend and backend updates plus server-only ADMIN_EMAIL and ADMIN_PASSWORD. Do not use the old demo password. Management API authorization remains outside these password-gate changes; the existing e2e/security.spec.ts suite has separate requirements and was not counted in the 20 Java tests.

Voucher fixtures use unique names and cleanup in finally. No payment is confirmed by the Java suite.
