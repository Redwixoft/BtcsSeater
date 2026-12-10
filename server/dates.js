const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function toIso(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Parse YYYY-MM-DD as a local calendar date; returns null when invalid.
export function parseIso(s) {
  if (typeof s !== 'string' || !ISO.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function todayIso() {
  return toIso(new Date());
}

export function isWeekday(date) {
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

export function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

export function formatDay(iso) {
  const d = parseIso(iso);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
