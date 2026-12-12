# Kaarigar — Local Services Marketplace MVP

**Tagline:** Find Work. Hire Right.  
**Launch market:** selected service zones in Islamabad and Rawalpindi, Pakistan.

This repository contains the existing Kaarigar marketplace application: account/workspace management, customer job posting, provider discovery, offers and counteroffers, bookings, completion reviews, notifications, and job-scoped messaging, backed by PostgreSQL through Prisma.

> **Important:** This is still an MVP and is not production-ready. Email/SMS delivery, payment processing, marketplace rate limiting, external object storage, comprehensive end-to-end testing, and an independent security/privacy review are not configured. Do not treat missing integrations as functional or deploy with real users and sensitive documents before completing operational and security readiness work.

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
# 3. Apply the existing database migrations / generate Prisma client
npx prisma generate
npx prisma migrate deploy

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
# After setting SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in the server environment:
npm run admin:bootstrap
```

If the framework's lint command differs for the installed Next.js version, use `npx eslint .` after adding/configuring ESLint.

## Included routes

- `/` — public landing page and launch categories
- `/provider` — provider introduction
- `/register` and `/login` — email/password account flows
- `/provider/onboarding` — add a provider profile and role to a customer account
- `/providers` and `/providers/:id` — browse verified, available professionals and their real completed-job reviews
- `/admin` — protected Super Admin overview and control center
- `/admin/users`, `/admin/providers`, `/admin/categories` — account, verification, and service-category management
- `/admin/marketplace`, `/admin/reports`, `/admin/settings`, `/admin/activity` — marketplace oversight, dispute/case resolution, registration configuration, and audit logs
- `/support/new` — authenticated customer/provider issue reporting
- `/jobs/new` — customer job composer with draft saving and a review-before-publish step
- `/jobs/:id/edit` — edit the customer's unpublished draft, including requirements and private photos
- `/dashboard` — customer/provider workspace with bookings, lifecycle actions, notifications, profile status and offer history
- `/offers` and `/offers/:id` — participant-only offer inbox, full revision history, counteroffers and acceptance
- `/messages` — private conversations available to the customer and provider on a job with an offer
- `GET /api/health` — database health check
- `GET/POST /api/jobs` — provider-authorized, skill-matched filtered job feed; create an unpublished draft or publish a complete job
- `GET /api/jobs/:id` — open-job details or participant-only access to a closed job, excluding private address and customer identity
- `PATCH /api/jobs/:id` and `POST /api/jobs/:id/publish` — customer-owned draft updates and validated publication
- `POST /api/jobs/:id/attachments` and `GET /api/jobs/:id/attachments/:attachmentId` — private, participant-authorized job photos (up to five)
- `POST /api/jobs/:id/offers` — provider offer endpoint (requires provider profile verified and matching skill)
- `GET /api/offers` and `GET/POST/DELETE /api/offers/:id` — participant-only offer history, revision-checked counteroffers, and provider withdrawal while an offer remains active
- `POST /api/offers/:id/accept` — customer-only acceptance of the displayed revision with database transaction
- `GET /api/providers` and `GET /api/providers/:id` — verified provider discovery and public profile/review data
- `GET /api/bookings`, `POST /api/bookings/:id` and `POST /api/bookings/:id/review` — participant-only booking lifecycle, dispute opening, activity history, and completed-job reviews
- `GET /api/notifications` and `PATCH /api/notifications/:id` — user-scoped notification inbox/read status
- `GET /api/conversations` and `GET/POST /api/conversations/:id` — participant-authorized messages and read state
- `POST /api/auth/logout` — session logout
- `POST /api/account/switch` — switch to a role already assigned to the signed-in user
- `/api/admin/*` — Super Admin-only account, provider, category, marketplace-case, and settings operations
- `POST /api/support` — authenticated customer/provider support reports

## Role management and Super Admin setup

User roles are stored as additive role assignments while the existing `User.role` column and its `PROVIDER` value remain for backward compatibility. Existing accounts are backfilled during the role-assignment migration. Customers can add provider access through `/provider/onboarding`; switching accounts never changes the signed-in user identity.

The Super Admin is a separate user record and cannot be created through public registration or assigned by an ordinary user or standard admin. To bootstrap it, set `SUPER_ADMIN_EMAIL` and a unique `SUPER_ADMIN_PASSWORD` (at least 16 characters, no more than 72 UTF-8 bytes) in the server-side `.env`, then run `npm run admin:bootstrap` once on the trusted server. The command hashes the password with the existing bcrypt flow, creates only the `SUPER_ADMIN` role assignment, separates any legacy Super Admin assignment without deleting those user accounts, and records the bootstrap in the audit log. It never promotes an existing account and cannot be repeated after success. Never expose these variables to the browser or commit them; remove `SUPER_ADMIN_PASSWORD` from the environment after successful bootstrap. Deploy database changes with `npm run db:deploy`; migrations are additive and preserve existing records.

The Super Admin can pause or resume new registrations, activate/deactivate existing service categories, review current jobs/bookings/quotations, resolve support cases and disputed jobs, and manage ordinary account roles. Financial operations are intentionally absent because the project has no connected payment processor.

## Security notes

- Passwords are hashed with bcrypt.
- Sessions are signed and stored in HTTP-only cookies.
- `AUTH_SECRET` is required and should be unique per environment.
- Exact customer address is not included in the public job feed; current form does not collect it.
- Job discovery requires an active, verified provider profile and only returns jobs in its registered service categories; customer identity and exact street addresses are excluded.
- Customer job drafts remain private to their owner until publication. Published job photos are served from private storage only to the owner or an eligible provider/offer participant.
- Offer revisions are append-only; each counteroffer must reference the latest revision and alternate between the two participants.
- Offer acceptance checks job ownership and the exact displayed revision, using conditional state updates inside a transaction.
- Booking transitions verify participant identity and expected booking/job states, record job events and audit entries, and notify the other participant.
- Only a customer on a completed booking can review its provider; duplicate reviews are prevented and rating aggregates are recomputed from completed work.
- Provider discovery only returns active, available, verified profiles; profile reviews are sourced from completed bookings.
- Conversations are created for provider offers and every read/send operation verifies the signed-in user is a participant.
- Production requires rate limiting, abuse protection, security headers, CSRF/origin review, monitoring, backups, incident response, and an independent security review.
- Email/password is the initial MVP login path. Phone OTP and real SMS integration are not implemented.
- No payment gateway, escrow, SMS, push notifications, map provider, or object storage is connected.

## Data and money

Amounts are stored in integer paisa (`PKR * 100`) to avoid floating-point money calculations. The job form accepts whole PKR and converts to paisa server-side. Timestamps are stored by PostgreSQL and should be presented in Asia/Karachi for user-facing screens.

The additive `20261212120000_extend_job_requirements` migration adds required-skill tags and additional job requirements. Job photos reuse the existing `JobAttachment` table and private upload storage; no public media bucket is introduced.

## Seed data

`prisma/seed.ts` creates the documented service taxonomy. Priority 1 and 2 categories are active for the MVP seed; priority 3 categories are stored but inactive by default. Seed contains category data only, not fake customer/provider activity.

## Remaining launch work

1. Configure production rate limiting, monitoring, backups, incident response, and secure external media storage.
2. Connect and test email/SMS verification and delivery only if those integrations are required.
3. Add a payment provider before enabling real payment or financial operations; no payment gateway is connected.
4. Expand automated tests to cover database-backed authorization, upload access, concurrent offer acceptance, transaction rollback, and complete browser journeys with separate customer/provider accounts.
5. Complete accessibility, privacy/terms, load, and independent security reviews before launch.

## Brand

Design tokens follow the supplied blueprint: Deep Navy `#102A43`, Teal `#0F9D8A`, Warm Amber `#F4B740`, Cloud `#F5F7FA`, Slate `#52606D`. The landing page and header use the supplied KAARIGAR artwork in `public/kaarigar-landing.png` and `public/kaarigar-green-logo.png`. The working name has not been legally cleared.

## Documentation

See [`docs/PRODUCT_BLUEPRINT.md`](docs/PRODUCT_BLUEPRINT.md) for the supplied product requirements and architecture blueprint.
