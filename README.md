# VNUA Cinema

React/Vite frontend và Express API, PostgreSQL. Dùng Node.js 22 và pnpm 10.14.0 theo `packageManager`.

## Phát triển

Copy `.env.example` thành `.env`, cấu hình `DATABASE_URL` đến database phát triển. Chạy `pnpm install --frozen-lockfile`, `pnpm dev` rồi mở http://localhost:6969.

`pnpm typecheck` kiểm tra TypeScript; `pnpm test` chạy Vitest cho client/server/shared. Playwright chạy riêng trong `e2e/` và chỉ được dùng với database kiểm thử khi test có ghi dữ liệu.

## Production

- Frontend: https://movie.pfxsoft.com.vn — Vercel project `movie`, root directory `.`, Node.js 22, build `pnpm build:client`, output `dist/spa`.
- API: https://movie-api.pfxsoft.com.vn, Docker image `movie-api:r<RUN>-<SHA>`, VPS `/opt/movie`.
- Vercel đặt `VITE_API_URL=https://movie-api.pfxsoft.com.vn` ở Production/Preview/Development. Git integration tự build khi push `main`, tạo preview cho PR. Các route SPA dùng rewrite trong `vercel.json`.
- Database production hiện có: `movie_db`, container `postgres_db` trên network `backend`. Trailer được giữ trong volume `movie_uploads`.

Workflow `CI` chạy TypeScript, Vitest, build frontend, build Docker API và các test API/khuyến mại trên PostgreSQL 16 tạm. Workflow `Deploy backend` chỉ chạy khi CI thành công cho commit push vào nhánh mặc định, không triển khai code từ PR.

GitHub secrets: `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`. Variables: `DEPLOY_HOST`, `DEPLOY_PORT`, `DEPLOY_USER`, `DEPLOY_PATH`, `VITE_API_URL`. Job deploy dùng environment `production`.

Server lưu credentials tại `/opt/movie/.env`, theo `.env.production.example`. Script deploy kiểm tra checksum, backup database vào `/opt/movie/backups`, cập nhật API, kiểm tra health nội bộ/public và rollback image khi lỗi. Backup database không tự restore để tránh ghi đè các giao dịch mới. Release nằm trong `/opt/movie/incoming`.

Đăng nhập Google cần cấu hình `GOOGLE_CLIENT_ID` riêng trên server và thêm origin frontend trong Google Cloud Console.
