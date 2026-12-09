# Kaarigar
## Product Requirements, Brand System & Engineering Blueprint

**Version 1.0 | 18 October 2026**  
**Tagline:** Find Work. Hire Right.

> Working product blueprint. This is a specification for building and validating the product; production readiness must be demonstrated by the implemented system.

![Kaarigar concept logo](../public/kaarigar-logo-concept.png)


## 1. Executive Summary


### Purpose

Kaarigar is a two-sided local-services and skilled-labor marketplace for Pakistan. It connects people and businesses who need work completed with local skilled professionals and general helpers. Customers publish a structured job request; eligible providers receive relevant requests and submit offers; customers compare providers and negotiate a mutually agreed scope and price; the selected offer becomes a booking; both sides confirm completion and can review the experience.


### Launch geography

Initial launch: selected service zones in Islamabad and Rawalpindi. Do not activate the entire twin cities on day one. Expand zone-by-zone when provider coverage, response times, completed jobs and safety operations meet defined thresholds.


### Core differentiation

A combined marketplace for (1) household repairs and maintenance and (2) construction and daily-wage labor. The experience should support single-provider jobs, teams of workers, hourly work, daily wages, fixed-price projects and longer-term work. Do not copy another company's brand, UI, text or proprietary assets.


### Product principle

Trust before scale. A large provider directory is not enough: every launch zone must have active, relevant supply, clear quotations, reliable job status, dispute handling and responsive support.


### Readiness note

This document is an implementation-ready product blueprint, not proof that a future implementation is production-safe. Before launch, complete the security review, privacy/legal review, provider-verification procedures, load testing, operational runbooks and real-device acceptance testing.


## 2. Product Vision and Scope


### Vision

Make it easier for households, landlords, contractors and small businesses to find suitable local workers, compare transparent offers and agree the work terms without relying entirely on informal phone calls and personal referrals.


### Mission

Help customers hire with clarity and help workers access relevant jobs with transparent terms and a fair opportunity to build a reputation.


### Product goals

1) Increase the chance a job receives relevant offers. 2) Reduce time to first offer and time to confirmed booking. 3) Make scope, price, availability and material responsibility explicit. 4) Improve trust through identity/skill checks, reviews and a traceable job history. 5) Enable future city expansion through configurable zones and categories.


### Non-goals for MVP

No nationwide launch; no guaranteed provider earnings; no algorithmically fixed price for every job; no unmoderated public phone-number directory; no complex escrow system until payment-provider, legal and operational requirements are assessed; no AI-based worker ranking as a launch dependency; no claim that identity verification guarantees safety.


## 3. Brand Platform


### Recommended working name

Kaarigar

### Name rationale

Kaarigar is a familiar name for a skilled craftsperson or tradesperson. It can cover household services, construction labor and future professional categories without tying the brand to only cleaning or one trade.


### Tagline

Find Work. Hire Right.


### Brand promise

Local work, clearer offers, more confident hiring.


### Brand personality

Capable, dependable, practical, respectful, modern and locally understandable. Avoid a luxury-only tone or a bargain-basement tone. The brand must respect workers and customers equally.


### Naming/legal caveat

Kaarigar is a proposed working brand, not a confirmed legally available name. Before public launch, perform a Pakistan trademark search, company-name search, domain and social-handle checks, and review for confusingly similar products. This is not a legal clearance or availability guarantee.


### Logo concept

Use the supplied concept artwork: a geometric location-pin/letterform mark with navy, teal and amber. The icon should work independently as an app icon, while the wordmark is used on the website, documents and launch material. Commission or redraw a clean vector SVG from the concept before final production; image-generated concept art is not a substitute for editable vector master files.


### Voice and copy

Use plain, action-oriented language. Example: “Post a job”, “Compare offers”, “Confirm booking”, “Mark work complete”. For worker-facing copy, use respectful terms such as “provider”, “professional”, “worker” or “helper” rather than demeaning labels. Plan English and Urdu localization from the architecture stage.


## 4. Visual Identity and Design Tokens


### Primary palette

Deep Navy #102A43 — trust, headings, primary brand anchor. Teal #0F9D8A — positive actions and the “connection” accent. Warm Amber #F4B740 — secondary highlight and attention, used sparingly. White #FFFFFF — main surfaces. Cloud #F5F7FA — page background. Slate #52606D — secondary text. Success #16803D, Warning #B45309, Danger #B42318, Info #175CD3.


### Usage rules

Primary buttons: navy background with white text, or teal for the single most important positive action. Amber is not for long text or low-contrast text. Never use color alone to convey status; pair with a label/icon. Reserve red for destructive/error states. Keep category illustrations consistent and simple.


### Typography

Use Inter or a comparable legible sans-serif for English. For Urdu, choose a tested Urdu-supporting font such as Noto Nastaliq Urdu where appropriate, and verify layout in real devices. Use a type scale: 12/14 px metadata, 16 px body, 20 px section heading, 24–28 px page heading, 32–40 px marketing hero. Avoid tiny labels.


### Spacing and shape

Base spacing scale: 4, 8, 12, 16, 24, 32, 48, 64 px. Use 8–12 px corner radii for controls/cards and 16–20 px for larger panels. Use subtle borders and restrained shadows. Prefer a clean layout with clear hierarchy over gradients and excessive animation.


### Accessibility

Target WCAG 2.2 AA where practical: keyboard operation, visible focus, semantic labels, screen-reader support, sufficient contrast, accessible error messages, reduced-motion support, and touch targets of approximately 44×44 CSS px. Test Urdu/RTL layouts separately.


### Logo asset requirements

Deliverables before launch: editable SVG master, dark/light variants, monochrome variant, icon-only version, horizontal and stacked lockups, app icon exports, favicon, social avatar, minimum-size and clear-space rules. Keep the supplied PNG as a concept reference only.


## 5. Users, Roles and Permissions


### Customer

Creates requests, adds job photos, chooses a location and schedule, receives offers, chats, counteroffers, accepts one offer, tracks status, confirms completion, reports issues and reviews the provider.


### Provider

Can be a skilled professional, a general helper, or both a customer and provider under one verified account. Creates a provider profile, chooses trades and service zones, submits verification documents, sets availability, receives relevant jobs, sends/updates offers, manages bookings and views reviews/earnings.


### Contractor / business customer

Posts jobs requiring multiple workers or recurring services. Can specify worker count, duration, trade mix, shift times and whether materials/tools are supplied. This may be represented as a customer account with an optional business profile in MVP.


### Support agent

Views assigned tickets and the minimum job/account information required to resolve them. Cannot access private verification documents unless explicitly authorized.


### Moderator / verification reviewer

Reviews provider identity and trade evidence, manages flags and reports, and records a reasoned decision. Sensitive-document access must be audited.


### Operations manager

Manages service zones, category availability, support queues, safety escalations, metrics and operational configuration.


### Administrator

Manages role permissions, categories, service zones, platform configuration and audit logs. High-impact actions require least privilege and audit trails.


### Role design

Use role-based access control plus resource ownership checks. A user may have customer and provider capabilities without maintaining separate accounts. Do not rely on hidden UI buttons for authorization; enforce all permissions on the server.


## 6. Profession Taxonomy and Launch Priorities


### Priority 1 — household services

Plumbing: leaks, taps, pipes, drainage, water motors, bathroom fittings. Electrical: switches, fans, lights, fault diagnosis, UPS/inverter maintenance. AC and appliances: AC service/repair, refrigerator, washing machine and geyser. Carpentry/handyman: doors, cabinets, furniture assembly, shelves and minor repairs. Cleaning: regular home cleaning, deep cleaning and move-in/move-out cleaning.


### Priority 2 — construction and labor

Masons: brickwork, plaster, blockwork, minor wall repair. General labor/helpers: daily-wage labor, site assistance, loading/unloading and material handling. Painters: interior/exterior, putty and repainting. Tile/marble workers: flooring, bathroom/kitchen tiling, repairs.


### Priority 3 — expansion

Welding/fabrication: gates, grills, metal frames. Movers/shifting helpers: packing, furniture moving and loading. Solar technicians: installation/maintenance by suitably qualified providers. Later candidates: gardeners, pest control, glass/aluminum, CCTV/networking, vehicle mechanics, tutors, tailoring and event services.


### Category configuration

Categories and subcategories must be database-driven and manageable by authorized admins. Each subcategory should support: name and localized labels, description, icon key, required fields, verification level, allowed job types, active service zones, risk level, and whether qualifications are required.


### Safety gates

High-risk work such as electrical systems, gas, structural work and elevated/roof work requires stronger qualification checks and clear warnings. The platform should not represent an unqualified person as certified. Do not launch a high-risk trade in a zone until verification and escalation procedures are operational.


## 7. Customer and Provider Journeys


### Customer journey

Landing/home → choose category or post a job → enter details and optional photos → choose service area and preferred time → select job type and budget/range → review request → publish → receive offers → compare profile, rating, verification, price, availability and scope → chat/counteroffer → accept one offer → booking confirmation → job start confirmation → work progress → completion confirmation → review or dispute.


### Provider journey

Create account → verify phone → choose provider mode → create profile → choose trades and zones → provide identity and trade evidence → await review → set availability → receive relevant job notifications → inspect request → submit offer with scope/price/time/material assumptions → answer customer questions → booking accepted → travel/arrival status if enabled → start-code confirmation → complete work → customer confirmation → review and earnings history.


### Job request fields

Category/subcategory; short title; description; photos; address/zone; approximate map pin; preferred date/time window; urgency; job type (hourly/daily/fixed project/recurring); worker count; duration; budget (optional but encouraged); material responsibility; tools/equipment responsibility; access notes; language preference; contact/privacy preferences.


### Offer fields

Total quoted amount in PKR; labor amount; material amount or “not included”; transport/call-out fee; expected duration; earliest start; number of workers; included work; excluded work; warranty/rework terms if offered; quote expiry; notes.


### Negotiation

Allow a counteroffer with an amount, scope, schedule and expiry. Store each offer revision as an immutable version or event. Only one offer can become the active accepted offer for a job. Acceptance must be transactional to prevent two providers being booked simultaneously.


### Completion and disputes

Use a one-time start code or equivalent confirmation for job start. Completion should record both parties' confirmation and optional evidence. If either party disputes, freeze the normal completion flow and create a support case. Never make reviews conditional on a positive rating.


## 8. Pricing, Payments and Monetization


### Pricing philosophy

The customer may set a proposed budget or leave it open to offers. Providers quote based on scope, timing, worker count, materials and travel. The UI must label estimates as estimates and never present invented rates as verified market prices.


### Job pricing models

Hourly, daily, fixed project, recurring schedule and team/multi-worker quote. Store currency as PKR and money in integer minor units (paisa) or a carefully documented integer rupee representation; never use floating-point arithmetic for money.


### Scope and change orders

Before acceptance, show included/excluded work and material responsibility. After acceptance, any scope/price change requires an explicit change request accepted by both parties. Preserve original quote and revised quote history.


### MVP payments

For the pilot, cash/direct payment may be supported if the operating model permits it, with clear disclosure that the platform records the agreed amount but does not process or guarantee cash settlement. Never claim a payment has been received unless confirmed. Keep payment status separate from job status.


### Later payments

Before adding online payments or escrow, assess provider availability, settlement rules, refunds, chargebacks, tax/accounting, fraud controls and applicable Pakistan legal/regulatory requirements. Do not hold customer funds without appropriate legal and provider arrangements.


### Revenue options

Test a transparent completed-job commission, optional subscription/business tools for high-volume contractors, or clearly disclosed paid lead tools. Do not charge a registration fee by default before supply and demand are proven. Show every fee before a user commits.


### Refunds and cancellation

Define cancellation windows, no-show rules, material purchases, partial work, disputes and refund handling in plain language. Avoid automatic punitive fees until there is a documented fair process and legal review.


## 9. Functional Requirements


### Authentication and accounts

Phone OTP with rate limits; optional email/password or social login only if needed; secure session rotation; logout from all sessions; account recovery; account deletion request; consent and terms acceptance timestamps.


### Profiles

Display name, profile image, language, bio, experience, trade skills, service zones, work samples, availability, verification badges with clear meanings, aggregate ratings and completed-job count. Keep CNIC and private verification data out of public profiles.


### Search and matching

Filter by category, subcategory, service zone/radius, availability, job type and verification state. Rank using relevance, availability, distance, quality signals and fairness. Avoid ranking solely by cheapest price. Explain paid placement if introduced.


### Notifications

In-app notifications first; push/email/SMS/WhatsApp integrations only with consent and appropriate providers. Notify for new relevant requests, new offers, counteroffers, booking changes, reminders, cancellation, dispute updates and verification outcomes. Provide notification preferences.


### Messaging

Job-scoped chat with text and optional image attachments; report/block controls; retention policy; moderation hooks; rate limiting; no public exposure of personal phone numbers by default. Inform users if any message is reviewed for safety/support.


### Reviews

One review per completed booking per eligible party; provider and customer review policy; abuse detection; report/reply flow; moderation for personal data, threats and irrelevant content. Do not let a provider remove legitimate negative feedback simply by paying.


### Admin

Search users/jobs; review provider applications; manage categories/zones; handle reports/disputes; suspend/restore accounts; view audit logs; export limited operational reports; manage support content and service announcements.


### Localization

English and Urdu at launch if resources allow; support RTL layout; store translated labels separately from business logic; use localized date/time/number formats. Use Asia/Karachi for display and storage timestamps in UTC.


## 10. Information Architecture and Screens


### Public website

Landing page; how it works; service categories; how provider offers work; safety/trust; provider registration; FAQs; contact/support; terms; privacy policy; community/safety guidelines.


### Customer app

Home; category directory; create job wizard; request preview; request status; offer comparison; offer detail; chat; booking detail; location/address manager; job history; reviews; help/disputes; profile/settings.


### Provider app

Provider onboarding; verification checklist; skill/category selector; service-zone selector; availability; job feed; job detail; offer builder; active bookings; chat; earnings/job ledger; reviews; profile/work samples; help and safety.


### Admin portal

Operations overview; user/provider queue; verification review; job/offer monitor; disputes/tickets; category/subcategory manager; service zones; risk flags; notification templates; analytics; audit log; staff roles/permissions.


### UX principles

Mobile-first; low-bandwidth friendly; clear empty/loading/error/success states; autosave long job forms; recover from network failure; show timestamps and status labels; avoid hidden fees; provide Urdu labels; never make a critical action dependent on color alone.


## 11. Technical Architecture


### Recommended initial stack

Web/PWA: Next.js App Router, TypeScript, React and Tailwind CSS. UI components: an accessible component system such as shadcn/ui. Backend: Next.js server routes/actions for the first modular monolith, with clear service-layer boundaries. Database: PostgreSQL. ORM: Prisma. Validation: Zod. Forms: React Hook Form where useful. Tests: Vitest and Playwright. Observability: structured logs and error monitoring.


### Architecture style

Start as a modular monolith rather than premature microservices. Modules: identity/access, profiles, taxonomy, locations/zones, job requests, offers/negotiation, bookings, messaging, notifications, reviews, verification, support/disputes, payments/ledger, admin, analytics.


### Storage

PostgreSQL for transactional data. Private object storage for identity evidence and job attachments with signed URLs and access policies. Avoid storing large files directly in database rows.


### Real-time

MVP can use polling or managed realtime for offer/chat updates; use WebSockets when justified. Design events so notifications can be retried without duplicating user-visible actions.


### Background jobs

Use a queue or managed task service for SMS/push delivery, image processing, scheduled reminders, expired offers, moderation tasks and analytics. Jobs must be idempotent and retry-safe.


### External services

OTP/SMS provider, map/geocoding provider, push notification provider, object storage, email service, monitoring and optional payment gateway. Wrap providers behind interfaces so vendors can be changed without rewriting domain logic.


### Environments

Separate local development, staging and production. Use separate database/storage/OTP keys, no production customer data in development, migration review, feature flags and rollback plans.


### Repository layout

Suggested: apps/web; src/modules/{auth,users,providers,categories,locations,jobs,offers,bookings,messages,reviews,verification,support,admin}; src/components; src/lib; src/server; prisma; tests/unit; tests/integration; tests/e2e; docs; scripts. Adapt to the chosen framework without duplicating domain logic.


## 12. Data Model (Logical)


### User

id (UUID), phone_e164, email nullable, display_name, avatar_url, locale, status, created_at, updated_at, deleted_at nullable. Sensitive fields must be minimized and protected.


### Role/Permission

UserRole(user_id, role), RolePermission(role, permission), with server-side checks and audited privileged actions.


### ProviderProfile

id, user_id unique, bio, years_experience, onboarding_status, availability_status, public_rating_aggregate, completed_jobs_count, created_at, updated_at.


### Skill / Category

Category(id, parent_id nullable, slug, localized_name_key, description, risk_level, verification_policy, is_active, sort_order). ProviderSkill(provider_id, category_id, experience, evidence_status).


### ServiceZone

id, city, zone_name, boundary/geospatial representation, is_active. ProviderZone(provider_id, zone_id, travel_radius_km nullable). Keep exact customer address private.


### VerificationCase

id, provider_id, document_type, secure_object_key, status, reviewer_id, decision_reason_code, submitted_at, reviewed_at. Do not expose raw document keys publicly. Audit document views.


### JobRequest

id, customer_id, category_id, title, description, job_type, urgency, preferred_start_at, preferred_end_at, worker_count, budget_min, budget_max, currency, zone_id, approximate_lat/lng where justified, private_address_ref, materials_responsibility, status, published_at, created_at.


### JobAttachment

id, job_id, object_key, content_type, file_size, uploaded_by, created_at. Validate file type/size and scan where feasible.


### Offer / OfferRevision

Offer(id, job_id, provider_id, current_revision_id, status, created_at). OfferRevision(id, offer_id, amount, labor_amount, material_amount, transport_amount, currency, scope_included, scope_excluded, estimated_duration, earliest_start_at, worker_count, expires_at, created_at). Preserve revision history.


### Conversation / Message

Conversation(id, job_id, customer_id, provider_id, status). Message(id, conversation_id, sender_id, type, body, attachment_ref, created_at, edited_at nullable, moderation_status). Enforce conversation membership on every read/write.


### Booking

id, job_id unique active booking constraint as appropriate, accepted_offer_revision_id, customer_id, provider_id, agreed_total, currency, status, start_code_hash, scheduled_at, started_at, completed_at, cancelled_at, created_at. Define transactional rules to prevent conflicting acceptance.


### JobEvent / AuditLog

Append-only events for state changes and sensitive admin actions: actor, entity, action, reason, timestamp, correlation_id, minimal metadata. Never log secrets or full identity documents.


### Review

id, booking_id, reviewer_id, reviewee_id, rating, comment, status, created_at; unique constraint per reviewer/booking.


### SupportCase

id, created_by, job_id nullable, category, priority, status, assigned_to, summary, resolution_code, created_at, closed_at.


### Notification

id, user_id, type, payload_minimal, channel, status, scheduled_at, sent_at, retry_count, idempotency_key.


### Money representation

Use integer amounts with a documented unit and currency. Validate min/max and prevent negative or overflowing values. Keep any future fee/ledger records immutable and auditable.


## 13. API and Domain Operations


### API conventions

Version public APIs where needed; JSON request/response; consistent error envelope; request IDs; pagination; Zod/server validation; authentication and authorization; rate limiting; idempotency keys for actions that may be retried.


### Representative endpoints

POST /api/v1/auth/otp/request; POST /api/v1/auth/otp/verify; GET/PATCH /api/v1/me; POST /api/v1/provider/onboarding; GET /api/v1/categories; GET /api/v1/zones; POST /api/v1/jobs; GET /api/v1/jobs/:id; POST /api/v1/jobs/:id/publish; POST /api/v1/jobs/:id/offers; POST /api/v1/offers/:id/counteroffers; POST /api/v1/offers/:id/accept; POST /api/v1/bookings/:id/start; POST /api/v1/bookings/:id/complete; POST /api/v1/bookings/:id/cancel; POST /api/v1/bookings/:id/reviews; POST /api/v1/support/cases.


### Authorization examples

Only the customer who owns a job can edit or close it. Only an eligible provider can submit an offer. Only the two participants and authorized support roles can access a conversation. Only a reviewer with the verification permission can see verification evidence. All checks happen server-side.


### State transitions

Job: draft → published → receiving_offers → offer_accepted/booking_created → in_progress → completion_pending → completed; alternate terminal states: cancelled, expired, disputed. Offer: draft → submitted → countered/updated → accepted, rejected, withdrawn or expired. Booking transitions must be centrally validated and logged.


### Concurrency

Offer acceptance must run in a database transaction and enforce that only one provider wins the job. If a competing request loses, return a clear conflict response and notify the user. Use optimistic locking/version fields where concurrent edits are possible.


### Errors

Use stable machine-readable codes such as AUTH_REQUIRED, FORBIDDEN, VALIDATION_ERROR, JOB_NOT_OPEN, OFFER_EXPIRED, OFFER_ALREADY_ACCEPTED, RATE_LIMITED and RESOURCE_NOT_FOUND. Do not leak whether a private account exists when that enables enumeration.


## 14. Security, Privacy and Trust


### Authentication

OTP expiry, attempt limits, resend cooldown, IP/device risk controls, abuse monitoring, session revocation and secure cookies. Do not store OTPs in plaintext logs. Protect against SIM-swap/social-engineering risks by limiting high-risk account changes.


### Authorization

Use deny-by-default RBAC and per-resource ownership checks. Test for IDOR/BOLA vulnerabilities on every endpoint that accepts a job, booking, user or conversation ID.


### Data protection

TLS in transit, managed encryption at rest, secret manager, least-privilege service accounts, database backups, retention policy, data export/deletion workflow and documented breach response. Keep CNIC/identity documents private and minimize copies.


### File security

Allowlist file types, enforce size limits, inspect actual file signatures where feasible, randomize storage keys, prevent executable uploads, use signed URLs with short expiry, and scan uploaded content where possible.


### Abuse prevention

Rate-limit requests/offers/messages; detect spam and fake accounts; provide report/block tools; moderate threats and harassment; maintain a documented suspension/appeal path; protect workers from discriminatory or exploitative job postings.


### Location privacy

Request location permission only when useful. Allow manual zone/address entry. Show approximate area before booking; reveal exact address only to the selected provider at the appropriate stage. Avoid retaining live location longer than necessary.


### Operational safety

Define emergency escalation, serious incident handling, no-show process, safe cancellation, job start confirmation, and evidence preservation. Clearly state the platform's role and limitations. Verification is a signal, not a guarantee.


### Compliance checklist

Before launch, obtain Pakistan-specific legal review of privacy/data handling, consumer protection, labor/contractor status, tax, payment processing, electronic records, terms, cancellation policies and any applicable local requirements. Do not present this document as legal advice.


## 15. Quality, Reliability and Performance


### Suggested targets

Set measurable targets before release. Initial engineering goals: core pages usable on mid-range Android devices; key customer pages load quickly on typical mobile networks; APIs have documented latency/error budgets; critical booking operations are transaction-safe; zero known critical/high vulnerabilities at launch.


### Availability and recovery

Choose an availability objective suitable for the team and hosting budget. Automate database backups and test restores. Document incident contacts, rollback steps, service degradation behavior and status communication.


### Observability

Structured logs with request/correlation IDs; error tracking; performance traces; metrics for API errors, job publication, offer delivery, acceptance, notification failures, queue lag and database health. Never include OTPs, secrets, private messages or CNIC values in logs.


### Accessibility and devices

Test mobile-first on Android Chrome, iOS Safari if supported, common desktop browsers, keyboard-only operation, screen readers, zoom, reduced motion and Urdu/RTL.


### Low connectivity

Autosave job drafts, retry safe operations, show network state and prevent duplicate submissions. Do not silently claim a request or offer was submitted when the server did not confirm it.


## 16. Testing Strategy and Release Gates


### Unit tests

Pricing calculations, fee calculations, category validation, role permissions, state machines, quote expiry, review eligibility, cancellation rules and localization utilities.


### Integration tests

Database transactions for offer acceptance; OTP provider adapter; file upload authorization; notification retries; job and booking state transitions; message access control; audit logging.


### End-to-end tests

Customer creates job → provider submits offer → customer counteroffers → accepts → booking starts → completes → review submitted. Also test cancellation, expired offer, two providers accepting concurrently, blocked provider, disputed job and failed notifications.


### Security tests

Authorization/IDOR checks; brute-force/rate-limit tests; XSS/CSRF protections appropriate to architecture; SQL injection defenses; upload validation; session invalidation; secret scanning; dependency vulnerability scanning.


### Acceptance gates

No open critical/high security issue; core flows pass on supported devices; backup restore tested; privacy/terms reviewed; support and dispute workflows staffed; provider verification operating; monitoring and rollback ready; seed/test data removed from production.


## 17. Analytics and Success Metrics


### Marketplace health

Active providers per zone/category; percentage of jobs with at least two relevant offers; median time to first offer; offer-to-booking conversion; completed jobs per active provider; cancellation and no-show rates.


### Customer trust

Repeat booking rate; support contacts per 100 bookings; disputes per 100 bookings; average review response; refund/adjustment rate where applicable; reported safety incidents.


### Provider health

Provider activation and retention; offer response rate; accepted jobs; provider cancellation; earnings records accuracy; fairness of job distribution; verification turnaround.


### North-star metric

Completed, non-disputed jobs per active service zone per week, paired with safety and satisfaction guardrails. Avoid optimizing only registrations, app downloads or lowest price.


### Privacy-safe analytics

Collect only events needed for product improvement. Avoid putting names, phone numbers, addresses, message bodies or identity information into analytics events.


## 18. Launch and Go-to-Market Plan


### Pre-launch discovery

Interview roughly 20 potential customers and 20 workers/contractors. Ask about recent real jobs, current discovery methods, price negotiation, no-shows, trust concerns and willingness to use an offer-based marketplace. Treat this as directional research, not a statistically representative survey.


### Supply-first onboarding

Recruit a balanced pool of plumbers, electricians, AC technicians, carpenters, cleaners, masons, painters, tile workers and general helpers in one pilot zone. Verify identity and required qualifications before public activation. Train providers to quote scope, timing, materials and travel clearly.


### Pilot area

Select one compact cluster based on provider availability and operational access. Candidate clusters to validate include G-9/G-10 in Islamabad or Satellite Town/Chaklala in Rawalpindi. Choose one, not all, for the first controlled pilot.


### Pilot process

Start with a controlled group of customers and providers. Manually monitor early jobs, gather feedback after completion, resolve issues quickly, and fix workflow problems before paid marketing. Expand only when there is reliable offer coverage and completed work.


### Marketing

Use local community groups, neighborhood associations, property managers, small contractors, hardware shops and provider referrals. Avoid misleading claims such as “100% safe”, “lowest price guaranteed” or “all workers certified”.


### Competitive positioning

Local services platforms already operate in Pakistan, including marketplaces for cleaning and home maintenance. Differentiate through a combined household-services plus construction-labor model, multi-worker hiring, structured quote negotiation and transparent scope/change records. Validate this differentiation with users before investing heavily.


## 19. Development Roadmap


### Phase 0 — discovery and foundation

Finalize working brand after legal checks; conduct interviews; select pilot zone; define policies; create design system; confirm categories and verification requirements.


### Phase 1 — core MVP

Authentication; user/customer/provider profiles; category taxonomy; service zones; job creation; provider feed; offers/counteroffers; booking state machine; job-scoped chat; basic notifications; admin portal; audit logs; safety/report flow.


### Phase 2 — controlled pilot

Provider onboarding and verification operations; analytics; review system; support cases; cancellation/dispute workflow; production monitoring; backup/restore; security review; staged launch.


### Phase 3 — operational maturity

Multi-worker hiring; recurring jobs; richer availability; localized Urdu experience; business/contractor profiles; better matching; support tooling; provider performance insights.


### Phase 4 — expansion

More Islamabad/Rawalpindi zones; additional trades; payment integration after legal/provider review; native mobile apps if usage justifies; additional cities after zone-level success.


### Definition of done

A feature is done only when UI, server validation, authorization, error/loading/empty states, logs/metrics, automated tests, documentation, accessibility review and support implications are covered.


## 20. Deployment and Operations


### CI/CD

Pull-request checks: lint, typecheck, unit tests, build, dependency/security scan. Deploy to staging first; run smoke/e2e tests; require human approval for production migrations and sensitive config changes.


### Database changes

Use reviewed migrations and backward-compatible rollout patterns. Back up before risky migrations. Avoid destructive schema changes in the same release that still depends on old columns.


### Secrets

Use environment-specific secret storage. Keep .env files out of source control. Provide .env.example with variable names and safe placeholders only. Rotate credentials after suspected exposure.


### Runbooks

Document: provider verification backlog; SMS/OTP outage; notification outage; database restore; leaked credentials; suspected account takeover; serious safety incident; payment reconciliation if payments are added; and production rollback.


### Support coverage

Publish realistic support hours and response expectations. Assign ownership for disputes and safety reports. Do not launch a service area without a process for handling incidents and account appeals.


## 21. Required Documentation and Deliverables


### Product and design

Product requirements document; user stories and acceptance criteria; journey maps; Figma/design source; design tokens; logo SVG master; brand usage guide; English/Urdu content glossary; accessibility checklist.


### Engineering

Architecture decision records; database ERD; API specification; state-machine diagrams; environment setup guide; coding standards; test plan; migration guide; deployment/rollback guide; monitoring dashboard definitions.


### Operations and policy

Provider verification SOP; support and dispute SOP; safety escalation playbook; moderation policy; retention/deletion schedule; incident response plan; terms of service; privacy policy; cancellation and refund policy; provider agreement. Legal counsel should review legal documents.


### Release evidence

Passing CI report; e2e test evidence; security review findings; backup restore evidence; staging sign-off; production smoke-test checklist; support training; provider onboarding readiness.


## 22. Risks and Mitigations


### Cold-start problem

Risk: customers post jobs but receive no offers. Mitigation: launch in a compact zone, recruit providers before marketing, limit categories initially, and manually assist early matches.


### Trust and safety

Risk: fraud, unsafe work, harassment or property damage. Mitigation: verification, scoped job records, reporting/blocking, start confirmation, clear support process, qualification checks and audited incident response.


### Price disputes

Risk: unclear materials, scope changes or hidden fees. Mitigation: structured quote fields, explicit exclusions, accepted change orders and immutable quote history.


### Low-quality supply

Risk: inactive or unqualified providers. Mitigation: onboarding checks, availability controls, quality signals, feedback loops and suspension/appeal rules.


### Operational overload

Risk: launching too many trades/zones. Mitigation: gate expansion on offer coverage, completed jobs, dispute rates and support capacity.


### Brand/domain conflict

Risk: working name conflicts with an existing mark/domain. Mitigation: legal search and registration/domain checks before spending on public branding.


### Technical complexity

Risk: premature microservices, complex payments or live tracking. Mitigation: modular monolith first; add real-time, payment and tracking complexity only when a validated need exists.


## 23. Decisions to Confirm Before Implementation


### Must decide

1) Final legal brand and domain. 2) Exact first pilot zone. 3) Whether customer phone OTP is mandatory. 4) Provider verification levels per trade. 5) Cash/direct payment policy and platform revenue model. 6) Cancellation/no-show/dispute policy. 7) Support hours and escalation ownership. 8) Whether launch is PWA-first or includes native apps.


### Recommended defaults

Use Kaarigar as a working name pending clearance; PWA-first; one pilot zone; English and Urdu-ready architecture; no integrated payment/escrow in initial pilot; cash/direct payment recorded as an agreed method if operationally appropriate; no public exact addresses before booking; no high-risk trade activation without verification policy; modular monolith; PostgreSQL; transaction-safe offers and bookings.


### Final release rule

Do not describe the product as fully production-ready until the deployed implementation has passed the release gates in this document and the real operating team can handle provider verification, customer support and safety incidents.


## Appendix A. Suggested Initial Acceptance Criteria


### Create job

Given an authenticated customer, when required fields are valid and the customer publishes the request, then the job is persisted, receives a public-safe identifier, becomes discoverable only to eligible providers in relevant zones, and the customer sees a confirmed success state.


### Submit offer

Given an approved provider with matching skills and zone eligibility, when the provider submits a valid quote, then the offer is recorded with price, scope, timing and expiry; the customer is notified; duplicate retries do not create duplicate offers.


### Accept offer

Given an open job and valid unexpired offer, when the customer accepts, then the operation is atomic; exactly one offer becomes accepted; the booking is created; competing offers are closed or marked not selected; both parties are notified.


### Private chat

Given a conversation between a customer and selected provider, when an unrelated user attempts to read or send a message, then the server denies access and logs a security event without revealing message content.


### Complete job

Given a booking in progress, when required completion checks pass, then completion is recorded; eligible users can review; the job becomes unavailable for new offers; any dispute diverts to the support workflow.


### Admin verification

Given a reviewer with the correct permission, when a verification case is approved or rejected, then the decision reason and reviewer are recorded; the provider receives an appropriate notification; access is audited.


## Appendix B. External Research Notes


### Market context

Public web research during drafting found existing Pakistan home-service and offer-based marketplaces. Examples include Saafify (home/vehicle cleaning in Islamabad/Rawalpindi), KAAMKAAR (home services and technician verification in Islamabad/Rawalpindi), Wolfin (bid-based home services), and Kaam Raabta (local workers/services). This reinforces that the broad idea is not unique by itself; execution, supply density, trust and construction-labor depth must be differentiated.


### Reference links

Saafify: https://www.saafify.com/ | KAAMKAAR: https://kaamkaar.pk/help-center/ | Wolfin: https://tecveq.com/products/wolfin/ | Kaam Raabta: https://www.kaamraabta.pk/


### Research limitation

Competitor information can change. Re-check services, operating areas, pricing, app-store status, legal names and product features before using these claims in a pitch or investment decision. Do not treat public website statements as independently verified performance data.
