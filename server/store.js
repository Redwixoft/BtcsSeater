import pg from 'pg';
import { SPACE_BY_ID, ROOM_IDS } from './spaces.js';
import { formatDay } from './dates.js';

export class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sameName = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

// Shared rules, run inside whatever lock the store provides.
// `existing` holds every reservation on that day.
function checkBooking(existing, { day, space, bookedBy, self, guests }) {
  const info = SPACE_BY_ID[space];
  const wanted = (self ? 1 : 0) + guests.length;
  const taken = existing.filter((r) => r.space === space).length;
  const left = info.capacity - taken;

  if (self) {
    const mine = existing.filter((r) => !r.isGuest && sameName(r.bookedBy, bookedBy));
    if (mine.some((r) => r.space === space)) {
      throw new BookingError(409, `You already have a ${info.unit} in ${info.name} on ${formatDay(day)}.`);
    }
    if (ROOM_IDS.includes(space)) {
      const other = mine.find((r) => ROOM_IDS.includes(r.space));
      if (other) {
        throw new BookingError(
          409,
          `You already have a place in ${SPACE_BY_ID[other.space].name} on ${formatDay(day)}. Cancel it first to switch rooms.`,
        );
      }
    }
  }

  if (wanted > left) {
    const what = info.unit === 'space' ? 'spaces' : 'places';
    throw new BookingError(
      409,
      left === 0
        ? `${info.name} is full on ${formatDay(day)}.`
        : `Only ${left} ${left === 1 ? info.unit : what} left in ${info.name} on ${formatDay(day)}.`,
    );
  }
}

function rowsToCreate({ day, space, bookedBy, self, guests }) {
  const rows = [];
  if (self) rows.push({ day, space, bookedBy, guestName: null, isGuest: false });
  for (const g of guests) rows.push({ day, space, bookedBy, guestName: g || null, isGuest: true });
  return rows;
}

/* In-memory store: used when DATABASE_URL is not set (local trying-out only). */
export function createMemoryStore() {
  let rows = [];
  let nextId = 1;
  return {
    kind: 'memory',
    async init() {},
    async list(from, to) {
      return rows.filter((r) => r.day >= from && r.day <= to).sort((a, b) => a.id - b.id);
    },
    async book(req) {
      checkBooking(rows.filter((r) => r.day === req.day), req);
      const created = rowsToCreate(req).map((r) => ({ ...r, id: nextId++, createdAt: new Date().toISOString() }));
      rows.push(...created);
      return created;
    },
    async cancel(id, name) {
      const row = rows.find((r) => r.id === id);
      if (!row) throw new BookingError(404, 'That reservation no longer exists.');
      if (!sameName(row.bookedBy, name)) throw new BookingError(403, 'You can only cancel reservations made under your name.');
      rows = rows.filter((r) => r.id !== id);
      return row;
    },
    async get(id) {
      return rows.find((r) => r.id === id) || null;
    },
  };
}

/* Postgres store (Neon). */
export function createPgStore(connectionString) {
  // Return DATE columns as plain YYYY-MM-DD strings, never shifted by time zone.
  pg.types.setTypeParser(1082, (v) => v);
  const pool = new pg.Pool({ connectionString, max: 5 });

  const map = (r) => ({
    id: Number(r.id),
    day: r.day,
    space: r.space,
    bookedBy: r.booked_by,
    guestName: r.guest_name,
    isGuest: r.is_guest,
    createdAt: r.created_at,
  });

  return {
    kind: 'postgres',
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reservations (
          id          BIGSERIAL PRIMARY KEY,
          day         DATE NOT NULL,
          space       TEXT NOT NULL CHECK (space IN ('contractors', 'moca', 'parking')),
          booked_by   TEXT NOT NULL,
          guest_name  TEXT,
          is_guest    BOOLEAN NOT NULL DEFAULT FALSE,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS reservations_day_idx ON reservations (day);
      `);
    },
    async list(from, to) {
      const { rows } = await pool.query(
        'SELECT * FROM reservations WHERE day BETWEEN $1 AND $2 ORDER BY id',
        [from, to],
      );
      return rows.map(map);
    },
    async book(req) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // One lock per day serialises capacity checks for that day.
        await client.query("SELECT pg_advisory_xact_lock(hashtext('seater:' || $1))", [req.day]);
        const { rows: existing } = await client.query('SELECT * FROM reservations WHERE day = $1', [req.day]);
        checkBooking(existing.map(map), req);
        const created = [];
        for (const r of rowsToCreate(req)) {
          const { rows } = await client.query(
            `INSERT INTO reservations (day, space, booked_by, guest_name, is_guest)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [r.day, r.space, r.bookedBy, r.guestName, r.isGuest],
          );
          created.push(map(rows[0]));
        }
        await client.query('COMMIT');
        return created;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async cancel(id, name) {
      const { rows } = await pool.query(
        'DELETE FROM reservations WHERE id = $1 AND lower(booked_by) = lower($2) RETURNING *',
        [id, name],
      );
      if (rows.length) return map(rows[0]);
      const { rows: still } = await pool.query('SELECT id FROM reservations WHERE id = $1', [id]);
      if (!still.length) throw new BookingError(404, 'That reservation no longer exists.');
      throw new BookingError(403, 'You can only cancel reservations made under your name.');
    },
    async get(id) {
      const { rows } = await pool.query('SELECT * FROM reservations WHERE id = $1', [id]);
      return rows.length ? map(rows[0]) : null;
    },
  };
}
