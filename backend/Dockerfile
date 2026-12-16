# LeadGen API + BullMQ workers (one process; the processors live in AppModule).
# Built by Northflank from this directory. Postgres (Neon) and Redis (Upstash)
# are external and configured through environment variables.

FROM node:22-bookworm-slim

# Prisma's query engine needs OpenSSL.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
# Dev dependencies stay installed: the Prisma CLI (and dotenv, which
# prisma.config.ts imports) are needed at start-up to apply migrations.
RUN npm ci

COPY . .
# prisma generate doesn't connect to the database, but a URL must be present at
# build time; the real one is supplied at runtime.
RUN DATABASE_URL="${DATABASE_URL:-postgresql://build:build@localhost:5432/build}" npm run build

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

# Apply any pending migrations, then start the API and the workers.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
