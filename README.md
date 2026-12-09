# Kaarigar — Local Services Marketplace MVP

**Tagline:** Find Work. Hire Right.  
**Launch market:** selected service zones in Islamabad and Rawalpindi, Pakistan.

This repository is a development starter for the Kaarigar product blueprint. It contains a polished public homepage, registration/login routes, a customer job-posting flow, a database schema, seeded service taxonomy, a basic persisted dashboard, provider offer endpoint, and transaction-based offer acceptance endpoint.

> **Important:** This is an MVP foundation, not a fully production-ready or launch-approved marketplace. Provider self-service skills/verification, complete negotiation UI, messaging UI, admin operations, notifications delivery, media storage, rate limiting, comprehensive automated tests, and security/privacy review still need implementation and verification before public launch. Do not deploy it with real users or sensitive documents until those items are completed.

## Requirements

- Node.js 20.19+ (or a compatible current LTS)
- PostgreSQL 15+
- npm

## Quick start (Windows PowerShell)

```powershell
# 1. Extract this ZIP and open the extracted folder in VS Code
npm install

# 2. Copy environment template
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL` to your local PostgreSQL database and `AUTH_SECRET` to a random secret of at least 32 characters. Keep `.env` private and never commit it.

```powershell
# 3. Create tables / generate Prisma client
npx prisma generate
npx prisma migrate dev --name init

# 4. Seed the launch service categories
npm run db:seed

# 5. Start development server
npm run dev
```

Open http://localhost:3000. The database must be running before registration, login, dashboard, job creation, and API features can work.

## Useful commands

```bash
npm run dev
npm run typecheck
npm run test
npm run build
npm run db:seed
npm run db:deploy
```

If the framework's lint command differs for the installed Next.js version, use `npx eslint .` after adding/configuring ESLint.

## Included routes

- `/` — public landing page and launch categories
- `/provider` — provider introduction
- `/register` and `/login` — email/password account flows
- `/jobs/new` — job request form (requires customer login to submit)
- `/dashboard` — persisted customer/provider workspace summary
- `GET /api/health` — database health check
- `GET/POST /api/jobs` — public job feed and authenticated job publishing
- `POST /api/jobs/:id/offers` — provider offer endpoint (requires provider profile verified and matching skill)
- `POST /api/offers/:id/accept` — customer-only offer acceptance with database transaction
- `POST /api/auth/logout` — session logout

## Security notes

- Passwords are hashed with bcrypt.
- Sessions are signed and stored in HTTP-only cookies.
- `AUTH_SECRET` is required and should be unique per environment.
- Exact customer address is not included in the public job feed; current form does not collect it.
- Offer acceptance checks job ownership and uses a conditional job-state update within a transaction.
- Production requires rate limiting, abuse protection, security headers, CSRF/origin review, monitoring, backups, incident response, and an independent security review.
- Email/password is the initial MVP login path. Phone OTP and real SMS integration are not implemented.
- No payment gateway, escrow, SMS, push notifications, map provider, or object storage is connected.

## Data and money

Amounts are stored in integer paisa (`PKR * 100`) to avoid floating-point money calculations. The job form accepts whole PKR and converts to paisa server-side. Timestamps are stored by PostgreSQL and should be presented in Asia/Karachi for user-facing screens.

## Seed data

`prisma/seed.ts` creates the documented service taxonomy. Priority 1 and 2 categories are active for the MVP seed; priority 3 categories are stored but inactive by default. Seed contains category data only, not fake customer/provider activity.

## Next implementation milestones

1. Provider profile editor, skills, service zones, and an audited admin verification queue.
2. Offers/counteroffers UI with complete revision history and robust conflict handling.
3. Job-scoped conversation UI, access controls, unread state and abuse reporting.
4. Booking state transition endpoints and screens for start/completion/cancellation/disputes.
5. Admin console, support case workflows, audit log views and operational analytics.
6. Rate limiting, secure uploads, notifications, privacy/terms review, tests, monitoring and backup/restore rehearsal.
7. CI, staging deployment, accessibility testing, load testing, penetration testing and release checklist.

## Brand

Design tokens follow the supplied blueprint: Deep Navy `#102A43`, Teal `#0F9D8A`, Warm Amber `#F4B740`, Cloud `#F5F7FA`, Slate `#52606D`. The PNG in `public/kaarigar-logo-concept.png` is concept artwork; redraw/export an editable SVG logo suite before brand launch. The working name has not been legally cleared.

## Documentation

See [`docs/PRODUCT_BLUEPRINT.md`](docs/PRODUCT_BLUEPRINT.md) for the supplied product requirements and architecture blueprint.
