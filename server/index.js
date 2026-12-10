import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACES, SPACE_BY_ID } from './spaces.js';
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

const store = process.env.DATABASE_URL ? createPgStore(process.env.DATABASE_URL) : createMemoryStore();

const app = express();
app.use(express.json({ limit: '20kb' }));

const cleanName = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const bad = (message) => new BookingError(400, message);

app.get('/api/config', (_req, res) => {
  res.json({ spaces: SPACES, today: todayIso(), storage: store.kind });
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
    const info = SPACE_BY_ID[space];
    if (!info) throw bad('Unknown space.');
    const date = parseIso(day);
    if (!date) throw bad('Invalid day.');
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

await store.init();
app.listen(PORT, () => {
  console.log(`Seater running on http://localhost:${PORT} (storage: ${store.kind})`);
  if (store.kind === 'memory') {
    console.log('No DATABASE_URL set: bookings are kept in memory and lost on restart.');
  }
});
