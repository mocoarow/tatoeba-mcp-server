# base image
FROM node:22-slim AS base

# Install better-sqlite3 dependencies
FROM base AS builder

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends python3=3.* make=4.* g++=4:* && \
    rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY src ./src
COPY tsconfig.json ./
RUN npx tsc && npm prune --omit=dev

# production image
FROM base

RUN groupadd --system appgroup && useradd --system --gid appgroup appuser

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

RUN mkdir /app/data && chown appuser:appgroup /app/data

ENV TATOEBA_DB_PATH=/app/data/tatoeba.db

USER appuser

CMD ["node", "dist/cmd/server/main.js"]
