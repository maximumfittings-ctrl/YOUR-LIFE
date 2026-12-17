# LIFE backend

Node.js 22.14+ recommended. Express API on http://localhost:3000 (health: `/api/health`).

## Setup

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then put your PostgreSQL password in DATABASE_URL
npm run db:setup            # creates tables (migrations) and seeds categories + demo accounts
npm run dev                 # watch mode (or: npm start)
```

`npm test` runs the API tests. The service-request flow test runs only when `DATABASE_URL` is set.

## What uses which storage

| Feature | Storage |
| --- | --- |
| **Service Requests** (raise issue → providers notified → accept → price → complete) | PostgreSQL via Prisma (`src/serviceRequests/`, `prisma/schema.prisma`) |
| Everything else (diary, marketplace, profiles, news, support…) | In-memory demo store in `server.js`; resets on restart |

The demo account ids (`demo_user_ananya`, `demo_provider_a`, …) are seeded into the `users` table so the
account switcher works for both. Notifications from both sources are merged in `/api/demo/bootstrap`, and a
provider's SERVICE Present/Absent toggle updates `users.isAvailable`. Without `DATABASE_URL` the rest of the
app still works; only Service Requests return 503.

Demo authentication only: the caller sends `actorId`. Replace it with real sessions before handling real users.

## Service Request API (`/api/service-requests`)

| Method & path | Who | What |
| --- | --- | --- |
| `GET /meta` | anyone | Categories with issue presets, time slots, urgencies, date range |
| `GET /overview?actorId=` | any account | Customer: their requests. Provider: incoming requests + their jobs |
| `GET /stream?actorId=` | any account | Server-Sent Events: a "something changed" ping for this account |
| `POST /` | user | Raise an issue; matching providers are notified |
| `POST /:id/accept` | provider | Take the job. The first provider wins; others get `409` |
| `POST /:id/decline` | provider | Hide it from this provider |
| `POST /:id/quote` `{amount, note}` | assigned provider | Propose a price (whole ₹) |
| `POST /:id/quote/respond` `{approve}` | customer | Approve or reject the price |
| `POST /:id/start` | assigned provider | Start work (needs an approved price) |
| `POST /:id/complete` | assigned provider | Finish the job |
| `POST /:id/cancel` `{reason}` | customer | Cancel before work starts |

**Matching rule:** providers whose `accountType` is PROVIDER and `isAvailable` is true, who offer the
request's category, in the same locality (case-insensitive).

**Privacy:** before acceptance, providers see the locality only. The exact address and both phone numbers are
shared only between the customer and the assigned provider while the job is active.

## Database scripts

`npm run db:migrate` (create a new migration after editing the schema) · `npm run db:deploy` · `npm run db:seed` ·
`npm run db:studio` (browse data).
