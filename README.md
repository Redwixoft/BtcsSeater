# Seater

Reserve a place in the office, one weekday at a time.

- Until 31 January 2027: **Moca room** 11 places, **Contractors room** 9 places, **Parking** 8 spaces
- From 1 February 2027: one **Office** with 32 places, **Parking** 8 spaces

Which spaces exist on which day is set in `server/spaces.js` (`LAYOUTS`). To change the Office's size
from some date on, add a new layout with that `from` date; earlier days keep their old numbers.
At start-up, bookings already made in a room for days after it was retired move to the room that
replaces it (`replaces`), and the log says how many moved.

Sign in by typing your name (no password). Take a place for yourself, or book extra places for
visitors (names optional). You can only cancel bookings made under your own name. Day, week and month
views show how many places are left.

## Run it

Needs Node 20.12 or newer.

```
npm install
cp .env.example .env    # then paste your Neon connection string into DATABASE_URL
npm start               # http://localhost:3000
```

The `reservations` table is created automatically on first start.
Without `DATABASE_URL`, bookings are kept in memory only, which is handy for trying it out.

## Deploy to Railway

1. Push this folder to a GitHub repository.
2. In Railway: **New Project > Deploy from GitHub repo** and pick the repository.
   Railway detects Node, runs `npm install` and starts the app with `npm start` (see `railway.json`).
3. Open the service's **Variables** tab and add:
   - `DATABASE_URL`: the connection string from Neon (**Connect** panel), e.g.
     `postgresql://USER:PASSWORD@ep-xxxx.REGION.aws.neon.tech/neondb?sslmode=require`
   - `TZ`: your office time zone, e.g. `Europe/Zagreb`. Railway servers run on UTC, and "today" decides
     which days can still be booked.
   Railway redeploys by itself when you save variables.
4. **Settings > Networking > Generate Domain** gives the app its public address.

Do not set `PORT`; Railway provides it. The first start creates the `reservations` table.

Checks built in:

- **Health check**: `/healthz` answers `{"ok":true,"storage":"postgres"}` only when the database responds.
  Railway waits for it before switching traffic to a new deploy, so a broken connection string never
  replaces a working version.
- **No silent data loss**: on Railway the app refuses to start without `DATABASE_URL` and says why in the
  deploy logs, instead of quietly keeping bookings in memory. (`ALLOW_MEMORY_STORE=1` overrides this for a demo.)
- **Clear errors**: a mistyped or unreachable connection string stops the deploy with a message in the logs.
- **Encryption**: TLS is used for any non-local database, even if `?sslmode=require` was left off.
- The deploy log's first line shows what's in use, e.g.
  `Seater running on port 8080 (storage: postgres, time zone: Europe/Zagreb, today: 2026-12-10)`.

## Rules

- Monday to Friday only; no past days; at most a year ahead.
- One place per person per day across the rooms; parking is separate.
- Capacity is enforced on the server inside a transaction, so two people can't take the last place at once.
- Names are matched case-insensitively. Anyone who types the same name is treated as the same person.

## Layout

- `server/`: Express API (`/api/config`, `/api/reservations`, `/healthz`) and the Postgres / in-memory stores
- `public/`: the app (plain HTML, CSS and JS, no build step)
- `design/`: the original week and month sketches
