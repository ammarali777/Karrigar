# Architecture overview

Kaarigar is structured as a modular monolith using Next.js App Router and PostgreSQL through Prisma.

## Modules

- Identity: account registration, password hashing, signed HTTP-only session cookie.
- Marketplace: categories, jobs, provider skills, offers, offer revisions and booking acceptance.
- Trust: provider verification status, reviews, support cases and audit events (partially implemented).
- Communication: conversations, messages and notifications (schema present; UI/provider integrations pending).
- Operations: service categories, support cases, audit logs (schema present; admin interface pending).

## Important invariants

1. A customer can accept an offer only for a job they own.
2. A job has at most one booking (`Booking.jobId` unique).
3. An offer can be accepted only while the job is open and the offer is active/countered and unexpired.
4. Offer acceptance uses a transaction and conditional job-state update to protect against competing requests.
5. Prices are integer paisa.
6. Public job feed does not return private address fields.
7. Provider offer submission requires an active provider profile, verified status and matching skill.

## Deployment boundaries

Production must configure PostgreSQL, a high-entropy `AUTH_SECRET`, TLS, rate limiting, centralized error monitoring, database backups, and any external service credentials. SMS, object storage, maps, email and payment integrations are deliberately not represented as connected when credentials/adapters are not configured.
