FROM node:22-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build
# Compile WS server TypeScript to JavaScript for production
RUN npx esbuild scripts/ws-server.ts --bundle --platform=node --target=node22 --outfile=dist/ws-server.js --external:ioredis --external:ws

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy standalone build
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Prisma client and migration files
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma

# WS server (compiled JS) and its runtime dependencies
COPY --from=builder /app/dist/ws-server.js ./dist/ws-server.js
COPY --from=builder /app/node_modules/ioredis ./node_modules/ioredis
COPY --from=builder /app/node_modules/ws ./node_modules/ws

# Entrypoint script to run both Next.js and WS server
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

EXPOSE 3000 3001
ENV PORT=3000
ENV WS_PORT=3001

CMD ["/app/docker-entrypoint.sh"]
