# Architecture overview

Kaarigar is structured as a modular monolith using Next.js App Router and PostgreSQL through Prisma.

## Modules

- Identity: account registration, password hashing, signed HTTP-only session cookie.
- Marketplace: categories, filtered job discovery, verified provider discovery, provider skills, offers, offer revisions and booking lifecycle.
- Trust: provider verification status, completed-booking reviews, support cases and audit events.
- Communication: participant-authorized job conversations, messages, read state and user-scoped notifications.
- Operations: service categories, support cases, dispute workflows, platform configuration and audit logs, protected by server-side Super Admin authorization.

## Important invariants

1. A customer can accept an offer only for a job they own.
2. A job has at most one booking (`Booking.jobId` unique).
3. An offer can be accepted only while the job is open and the offer is active/countered and unexpired.
4. Offer acceptance uses a transaction and conditional job-state update to protect against competing requests.
5. Prices are integer paisa.
6. Public job feed does not return private address fields.
7. Provider offer submission requires an active provider profile, verified status and matching skill.
8. Offer history is append-only; counteroffers use the expected current revision, alternate between job participants, and are written with a conditional revision update.
9. Offer acceptance must match the exact current revision, so a concurrent counteroffer cannot be accepted using stale terms.
10. Booking transitions require the correct participant and prior state, and update the booking and job in one transaction.
11. Only the customer of a completed booking can review its provider; provider rating aggregates are derived from completed-job reviews.
12. Public provider profiles are limited to active, available, verified accounts; contact details and private assets are not exposed by discovery APIs.
13. Conversation reads and writes are authorized against the customer/provider participants stored on the conversation.
14. Unpublished job drafts are visible and editable only by their customer owner; publishing validates the complete job before making it discoverable.
15. Job discovery and photo reads require an available, verified provider with a matching active service category, except for job participants.
16. Job photos are stored outside the public directory and served through an authorization-checked route.
17. A booking dispute can be opened by either participant only while its booking and job are in a matching non-terminal lifecycle state.

## Deployment boundaries

Production must configure PostgreSQL, a high-entropy `AUTH_SECRET`, TLS, rate limiting, centralized error monitoring, database backups, and any external service credentials. SMS, object storage, maps, email and payment integrations are deliberately not represented as connected when credentials/adapters are not configured.
