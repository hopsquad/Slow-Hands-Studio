# Slow Hands Studio

Website, workshop booking, handmade shop and studio admin. Next.js 15, Prisma, Postgres, Tailwind 4. Built for Railway.

## What is in it

- Public site: home, workshops, handmade goods, private events, gallery, about, contact, policies, privacy.
- `/workshops/{slug}`: booking form, or a waitlist once it is full. `/b/{ref}?t=` is the guest's page with a calendar file.
- `/goods/{slug}`: one of a kind, small batch, in stock, made to order and custom pieces, with options, pickup and shipping. `/o/{ref}?t=` is the order page.
- `/admin`: workshops, bookings, goods, orders, inbox, photos, words, people, emails, connections, settings.

Every section can be switched off in Settings. Until a photo is added, each workshop and piece shows a drawing from `src/components/Art.tsx`.

## Switched on from the admin

No code change or server variable is needed. Keys are pasted on `/admin/connections` and stored AES-256-GCM encrypted under `AUTH_SECRET`.

| Feature | Provider | Until connected |
| --- | --- | --- |
| Card payments | Stripe Checkout | Seats are saved and orders come in as requests; payment is marked by hand |
| Email | Resend | Messages are saved under Emails as "Saved, not sent" |

## How the important parts work

- Seats and stock are checked inside a transaction with the workshop or product row locked, so the last one can only go once. While someone is on the Stripe page their seats are held for 36 minutes; the Stripe page closes after 31.
- A payment that arrives after the last seat or piece is gone is refunded in full and both sides are emailed.
- Payment is confirmed by the webhook and again when the guest lands back on their page. Both are safe to repeat.
- Photos are re-encoded on upload (which drops location data) and kept in Postgres. No file volume is needed.

Code map: `src/lib/server/bookings.ts`, `orders.ts`, `stripe.ts`, `messaging.ts`, `settings.ts`; `src/app/(site)/actions.ts` (public forms); `src/app/admin/actions.ts` (admin); `src/lib/site.ts` (default words and settings).

## Local

```
docker run -d --name slowhands-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=slowhands -p 5435:5432 postgres:16-alpine
copy .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Railway

One web service from this repo plus the Postgres plugin. `railway.json` sets the build, the start command (migrate, seed once, start) and the `/api/health` check.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `AUTH_SECRET` | 32+ random characters. Changing it signs everyone out, and saved keys must be entered again |
| `ADMIN_EMAILS` | Comma-separated emails allowed to sign in |
| `ADMIN_PASSWORD` | 10+ characters |
| `APP_URL` | Only with a custom domain. The stock Railway domain is picked up automatically |

## Before going public

The first deploy adds example workshops and goods. Their booking and order forms say they aren't open yet, they cannot take money, and come off with one button on the admin home page. The site stays hidden from Google until Settings, "Let Google find this site" is ticked.
