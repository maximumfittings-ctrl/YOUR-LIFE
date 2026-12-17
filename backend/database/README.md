# Database

PostgreSQL via Prisma. The schema is in `../prisma/schema.prisma`, migrations are in `../prisma/migrations/`, and seed data is in `../prisma/seed.js`.

## Tables (Service Requests module)

| Table | Purpose |
| --- | --- |
| `users` | Customers and providers. `isAvailable` = provider is taking jobs |
| `service_categories` | Plumbing, Electrical, Cleaning… |
| `issue_types` | Presets per category, e.g. Plumbing → "Wash basin leakage" |
| `provider_categories` | Which categories each provider offers |
| `service_requests` | The issue: address, date/slot, urgency, status, assigned provider, quote |
| `request_dispatches` | Which providers were notified, and whether each accepted, declined or was closed |
| `request_events` | Timeline (created, accepted, quote_proposed, started, completed, …) |
| `notifications` | In-app notifications for both sides |

Request status: `PENDING → ACCEPTED → IN_PROGRESS → COMPLETED`, or `CANCELLED` from PENDING/ACCEPTED.
Quote status: `NONE → PROPOSED → APPROVED | REJECTED` (after REJECTED the provider can propose again).
Starting work requires an `APPROVED` quote.

Every status change is a guarded `UPDATE … WHERE status = <expected>` inside a transaction, so two
providers accepting at the same moment cannot both win.

## Still in memory

Diary, marketplace listings/bids, reviews, likes, comments, reports, blocks, location shares, news and
support tickets still live in `server.js` (`createInitialDemoStore`). Move them into Prisma models in the
same way when you are ready.
