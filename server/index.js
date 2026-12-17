import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACE_INFO, RESOLVED_LAYOUTS, spacesOn, spaceOn } from './spaces.js';
import { parseIso, todayIso, isWeekday, daysBetween } from './dates.js';
import { createMemoryStore, createPgStore, BookingError } from './store.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the real environment.
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const MAX_DAYS_AHEAD = 366;
const NAME_MAX = 60;

const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const onRailway = Boolean(process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RAILWAY_PROJECT_ID);

// On Railway an in-memory store would silently lose every booking at each redeploy,
// so refuse to start until DATABASE_URL is set (override with ALLOW_MEMORY_STORE=1).
if (!DATABASE_URL && onRailway && process.env.ALLOW_MEMORY_STORE !== '1') {
  console.error(
    'DATABASE_URL is not set. Add your Neon connection string as the DATABASE_URL variable ' +
      'in Railway (service > Variables); Railway redeploys automatically.',
  );
  process.exit(1);
}

let store;
try {
  store = DATABASE_URL ? createPgStore(DATABASE_URL) : createMemoryStore();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: '20kb' }));

const cleanName = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const bad = (message) => new BookingError(400, message);

// Health check for Railway: 200 only when the database answers.
app.get('/healthz', async (_req, res) => {
  try {
    await store.ping();
    res.json({ ok: true, storage: store.kind, today: todayIso() });
  } catch (err) {
    res.status(503).json({ ok: false, storage: store.kind, error: 'Database unreachable.' });
    console.error('Health check failed:', err.message);
  }
});

app.get('/api/config', (_req, res) => {
  const today = todayIso();
  res.json({ spaces: spacesOn(today), layouts: RESOLVED_LAYOUTS, today, storage: store.kind });
});

app.get('/api/reservations', async (req, res, next) => {
  try {
    const from = parseIso(req.query.from);
    const to = parseIso(req.query.to);
    if (!from || !to || to < from) throw bad('Give a valid from and to date (YYYY-MM-DD).');
    if (daysBetween(from, to) > 62) throw bad('Ask for at most 62 days at a time.');
    const rows = await store.list(req.query.from, req.query.to);
    res.json({ today: todayIso(), reservations: rows });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reservations', async (req, res, next) => {
  try {
    const { day, space } = req.body || {};
    const bookedBy = cleanName(req.body?.name);
    const self = req.body?.self !== false;
    const rawGuests = Array.isArray(req.body?.guests) ? req.body.guests : [];

    if (!bookedBy) throw bad('Enter your name first.');
    if (bookedBy.length > NAME_MAX) throw bad(`Names can be at most ${NAME_MAX} characters.`);
    if (!SPACE_INFO[space]) throw bad('Unknown space.');
    const date = parseIso(day);
    if (!date) throw bad('Invalid day.');
    const info = spaceOn(day, space);
    if (!info) {
      const now = spacesOn(day).filter((s) => s.room).map((s) => s.name).join(' or ');
      throw bad(`${SPACE_INFO[space].name} is not in use on that day. Book ${now || 'another space'} instead.`);
    }
    if (!isWeekday(date)) throw bad('Bookings are only possible Monday to Friday.');
    const today = parseIso(todayIso());
    if (date < today) throw bad('That day has already passed.');
    if (daysBetween(today, date) > MAX_DAYS_AHEAD) throw bad('You can book at most a year ahead.');

    const guests = rawGuests.map(cleanName);
    if (guests.some((g) => g.length > NAME_MAX)) throw bad(`Names can be at most ${NAME_MAX} characters.`);
    if (!self && guests.length === 0) throw bad('Choose how many places to book.');
    if (guests.length > info.capacity) throw bad(`${info.name} has only ${info.capacity} ${info.unit}s.`);

    const created = await store.book({ day, space, bookedBy, self, guests });
    res.status(201).json({ reservations: created });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/reservations/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const name = cleanName(req.body?.name);
    if (!Number.isInteger(id) || id < 1) throw bad('Invalid reservation.');
    if (!name) throw bad('Enter your name first.');
    const row = await store.get(id);
    if (row && parseIso(row.day) < parseIso(todayIso())) throw bad('Past reservations cannot be cancelled.');
    const removed = await store.cancel(id, name);
    res.json({ removed });
  } catch (err) {
    next(err);
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

app.use('/fonts/barlow', express.static(path.join(root, 'node_modules/@fontsource/barlow/files'), { maxAge: '30d' }));
app.use(
  '/fonts/barlow-condensed',
  express.static(path.join(root, 'node_modules/@fontsource/barlow-condensed/files'), { maxAge: '30d' }),
);
app.use(express.static(path.join(root, 'public')));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof BookingError) return res.status(err.status).json({ error: err.message });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server. Try again in a moment.' });
});

try {
  await store.init();
} catch (err) {
  console.error(`Could not connect to the database: ${err.message}`);
  console.error('Check that DATABASE_URL is the full connection string from Neon (Connect panel) and the Neon project is active.');
  process.exit(1);
}

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const server = app.listen(PORT, () => {
  console.log(`Seater running on port ${PORT} (storage: ${store.kind}, time zone: ${tz}, today: ${todayIso()})`);
  if (store.kind === 'memory') {
    console.log('No DATABASE_URL set: bookings are kept in memory and lost on restart.');
  }
  if (!process.env.TZ) {
    console.log('TZ is not set: "today" follows the server clock. Set TZ (e.g. Europe/Zagreb) to your office time zone.');
  }
});

// Railway sends SIGTERM before replacing the container: finish requests, then close the pool.
function shutdown(signal) {
  console.log(`${signal} received, shutting down.`);
  server.close(() => store.close().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
