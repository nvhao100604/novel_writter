# Minimal multi-stage Dockerfile for deploying @repo/api (e.g., Google Cloud Run)
# Build from monorepo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY packages/tsconfig ./packages/tsconfig
COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @repo/api... build
RUN pnpm --filter @repo/api --prod deploy /prod/api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder --chown=node:node /prod/api ./
COPY --from=builder --chown=node:node /app/apps/api/dist ./dist

USER node
EXPOSE 8080
CMD ["node", "dist/entrypoints/node.js"]
