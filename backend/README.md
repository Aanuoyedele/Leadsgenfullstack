# LeadGen Backend

Production-grade SaaS backend for leads scraping and AI enrichment.

## Tech Stack

- **Runtime**: Node.js with NestJS + Fastify
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: BullMQ + Redis
- **Auth**: JWT with Passport
- **Billing**: Stripe

## Quick Start

### Prerequisites

1. Node.js 18+
2. PostgreSQL 14+
3. Redis 7+

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Copy environment file
cp .env.example .env
# Edit .env with your credentials

# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Start development server
npm run dev
```

### Environment Variables

See `.env.example` for all required variables.

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Create account
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token

### Jobs
- `POST /api/v1/jobs` - Create scrape job
- `GET /api/v1/jobs` - List jobs
- `GET /api/v1/jobs/:id` - Get job details
- `GET /api/v1/jobs/:id/leads` - Get job leads
- `POST /api/v1/jobs/:id/pause` - Pause job
- `POST /api/v1/jobs/:id/resume` - Resume job
- `DELETE /api/v1/jobs/:id` - Cancel job

### Leads
- `GET /api/v1/leads` - Search leads
- `GET /api/v1/leads/:id` - Get lead
- `PATCH /api/v1/leads/:id` - Update lead
- `DELETE /api/v1/leads/:id` - Delete lead

### Exports
- `POST /api/v1/exports` - Create export
- `GET /api/v1/exports` - List exports
- `GET /api/v1/exports/:id/download` - Download export

### Billing
- `GET /api/v1/billing/subscription` - Get subscription
- `GET /api/v1/billing/plans` - List plans
- `POST /api/v1/billing/checkout` - Create checkout
- `POST /api/v1/billing/portal` - Open customer portal

## Architecture

```
src/
├── main.ts              # Entry point
├── app.module.ts        # Root module
├── prisma/              # Database service
├── auth/                # Authentication
├── users/               # User management
├── organizations/       # Multi-tenancy
├── credits/             # Credit system
├── jobs/                # Scrape jobs
├── leads/               # Lead management
├── exports/             # File exports
├── billing/             # Stripe integration
└── workers/             # Background processors
    ├── processors/      # BullMQ workers
    └── services/        # Google/AI services
```

## Deployment

### VPS Setup

1. Install nginx, Node.js, PostgreSQL, Redis
2. Clone repository
3. Configure `.env`
4. Run migrations
5. Start with PM2

```bash
pm2 start ecosystem.config.js
```

See `ecosystem.config.js` for PM2 configuration.
