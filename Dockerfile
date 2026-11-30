# API Express. Frontend được deploy riêng trên Vercel.
FROM node:22-bookworm-slim AS build

WORKDIR /app

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN corepack enable \
	&& corepack prepare pnpm@10.14.0 --activate

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json vite.config.server.ts ./
COPY server ./server
COPY shared ./shared

RUN pnpm build:server

FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN corepack enable \
	&& corepack prepare pnpm@10.14.0 --activate \
	&& groupadd --system --gid 1001 nodejs \
	&& useradd --system --uid 1001 --gid nodejs --home /app app

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --prod \
	&& rm -rf "$(pnpm store path)"

COPY --from=build /app/dist/server ./dist/server
COPY --from=build /app/server/db/schema.sql ./server/db/schema.sql

RUN mkdir -p /app/uploads/trailers \
	&& chown -R app:nodejs /app

USER app

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/server/node-build.mjs"]
