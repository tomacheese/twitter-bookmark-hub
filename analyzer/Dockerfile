FROM ghcr.io/pnpm/pnpm:12.28.0-alpine AS pnpm

# ---- Stage 1: ビルドとデプロイパッケージの作成 ----
FROM node:26-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

# pnpm は公式イメージからコピーする (corepack は使わない)
COPY --from=pnpm /opt/pnpm /opt/pnpm

# better-sqlite3 のネイティブモジュールコンパイルに必要
RUN apk add --no-cache python3 make g++ gcompat libc6-compat && \
    ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm

WORKDIR /app

COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json ./shared/
COPY crawler/package.json ./crawler/
COPY viewer/frontend/package.json ./viewer/frontend/
COPY viewer/backend/package.json ./viewer/backend/
COPY analyzer/package.json ./analyzer/

RUN --mount=type=cache,id=pnpm-analyzer,target=/pnpm/store pnpm fetch

COPY shared/ ./shared/

RUN --mount=type=cache,id=pnpm-analyzer,target=/pnpm/store pnpm install --offline --frozen-lockfile --filter twitter-bookmark-hub-analyzer

COPY analyzer/ ./analyzer/

RUN pnpm --filter @twitter-bookmark-hub/shared build && \
    pnpm --filter twitter-bookmark-hub-analyzer build && \
    pnpm --filter twitter-bookmark-hub-analyzer deploy --prod /deploy

# ---- Stage 2: ランタイム ----
FROM node:26-alpine AS runner

RUN apk add --no-cache tzdata gcompat libc6-compat && \
    cp /usr/share/zoneinfo/Asia/Tokyo /etc/localtime && \
    echo "Asia/Tokyo" > /etc/timezone

WORKDIR /app

ENV DATA_DIR=/data \
    LOG_DIR=/data/logs \
    ANALYZER_PORT=3002

COPY --from=builder /deploy .

# 最終イメージで workspace 依存が解決できることをビルド時に検証
RUN node -e "import('@twitter-bookmark-hub/shared').then(() => console.log('shared import ok'))"

CMD ["node", "dist/main.js"]
