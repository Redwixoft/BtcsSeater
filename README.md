# Seater

Reserve a place in the office, one weekday at a time.

- **Contractors room**: 9 places
- **Moca room**: 11 places
- **Parking**: 8 spaces

Sign in by typing your name (no password). Take a place for yourself, or book extra places for
visitors (names optional). You can only cancel bookings made under your own name. Day, week and month
views show how many places are left.

## Run it

Needs Node 20 or newer.

```
npm install
cp .env.example .env    # then paste your Neon connection string into DATABASE_URL
npm start               # http://localhost:3000
```

The `reservations` table is created automatically on first start.
Without `DATABASE_URL`, bookings are kept in memory only, which is handy for trying it out.

## Rules

- Monday to Friday only; no past days; at most a year ahead.
- One place per person per day across the two rooms; parking is separate.
- Capacity is enforced on the server inside a transaction, so two people can't take the last place at once.
- Names are matched case-insensitively. Anyone who types the same name is treated as the same person.

## Layout

- `server/`: Express API (`/api/config`, `/api/reservations`) and the Postgres / in-memory stores
- `public/`: the app (plain HTML, CSS and JS, no build step)
- `design/`: the original week and month sketches
