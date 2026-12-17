/* Seater: office place reservations. Plain ES module, no build step. */

const $ = (sel, root = document) => root.querySelector(sel);
const NAME_KEY = 'seater.name';
const VIEW_KEY = 'seater.view';
const POLL_MS = 30000;

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, v) { try { localStorage.setItem(key, v); } catch { /* private mode: ignore */ } },
  del(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } },
};

/* ---------- Dates (local calendar dates, YYYY-MM-DD strings) ---------- */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const snapWeekday = (d) => (d.getDay() === 6 ? addDays(d, 2) : d.getDay() === 0 ? addDays(d, 1) : d);
const isoWeek = (d) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
};
const fmt = (d, opts) => d.toLocaleDateString('en-GB', opts);
const shortDay = (d) => `${fmt(d, { weekday: 'short' })} ${d.getDate()}`;

/* ---------- State ---------- */
const state = {
  layouts: [], // [{ from: 'YYYY-MM-DD' | null, spaces: [...] }], oldest first
  spaceInfo: {}, // every space ever used, by id (for names of past bookings)
  today: iso(new Date()),
  name: store.get(NAME_KEY) || '',
  view: 'day',
  date: null, // Date: selected day (day/week) or any day in the month (month)
  rows: [],
  range: null,
  rowsKey: '',
  fresh: new Set(),
  guest: { space: 'moca', qty: 1, names: [''] },
  busy: false,
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const isMine = (r) => same(r.bookedBy, state.name);
const spaceById = (id) => state.spaceInfo[id];
// The office layout in force on a day: which spaces exist and their capacities.
function layoutOn(dayIso) {
  let found = state.layouts[0];
  for (const l of state.layouts) if (!l.from || l.from <= dayIso) found = l;
  return found;
}
const spacesOn = (dayIso) => layoutOn(dayIso).spaces;
const isRoom = (s) => s.room;
const todayDate = () => parse(state.today);
const isPast = (d) => iso(d) < state.today;

/* ---------- API ---------- */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error(data?.error || 'Could not reach the server. Check your connection and try again.');
  return data;
}

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, kind = 'ok') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast show${kind === 'error' ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, kind === 'error' ? 6000 : 3200);
}

/* ---------- Routing ---------- */
function defaultDate() { return snapWeekday(todayDate()); }

function readHash() {
  const [, view, arg] = location.hash.split('/');
  if (view === 'month') {
    const m = /^(\d{4})-(\d{2})$/.exec(arg || '');
    state.view = 'month';
    state.date = m ? new Date(+m[1], +m[2] - 1, 1) : defaultDate();
  } else if (view === 'day' || view === 'week') {
    state.view = view;
    state.date = snapWeekday(parse(arg) || defaultDate());
  } else {
    state.view = ['day', 'week', 'month'].includes(store.get(VIEW_KEY)) ? store.get(VIEW_KEY) : 'day';
    state.date = defaultDate();
  }
  store.set(VIEW_KEY, state.view);
}

function hashFor(view, date) {
  if (view === 'month') return `#/month/${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  return `#/${view}/${iso(snapWeekday(date))}`;
}
function go(view, date) {
  const h = hashFor(view, date);
  if (location.hash === h) route(); else location.hash = h;
}

function rangeFor(view, date) {
  if (view === 'month') {
    // Start at the week of the month's first weekday, so no row is all last month.
    const first = snapWeekday(new Date(date.getFullYear(), date.getMonth(), 1));
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return { from: mondayOf(first), to: addDays(mondayOf(last), 4) };
  }
  const mon = mondayOf(date);
  return { from: mon, to: addDays(mon, 4) };
}

async function load(force = false) {
  const r = rangeFor(state.view, state.date);
  const key = `${iso(r.from)}_${iso(r.to)}`;
  if (!force && state.range === key) return false;
  const data = await api(`/api/reservations?from=${iso(r.from)}&to=${iso(r.to)}`);
  state.today = data.today;
  const rowsKey = JSON.stringify(data.reservations);
  const changed = state.range !== key || rowsKey !== state.rowsKey;
  state.range = key;
  state.rows = data.reservations;
  state.rowsKey = rowsKey;
  return changed;
}

async function route() {
  readHash();
  const view = $('#view');
  if (!state.range || state.range !== (() => { const r = rangeFor(state.view, state.date); return `${iso(r.from)}_${iso(r.to)}`; })()) {
    view.innerHTML = '<p class="loading">Loading bookings…</p>';
  }
  try {
    await load();
    render();
  } catch (err) {
    view.innerHTML = `<div class="sheet"><p class="notice">${esc(err.message)}</p><button class="btn btn-ink" type="button" data-act="retry">Try again</button></div>`;
  }
}

/* ---------- Derived data ---------- */
function dayRows(dayIso) { return state.rows.filter((r) => r.day === dayIso); }
function spaceRows(dayIso, spaceId) { return dayRows(dayIso).filter((r) => r.space === spaceId).sort((a, b) => a.id - b.id); }
function leftIn(dayIso, space) { return Math.max(0, space.capacity - spaceRows(dayIso, space.id).length); }
function selfIn(dayIso) { return dayRows(dayIso).filter((r) => !r.isGuest && isMine(r)); }

/* ---------- Render: chrome ---------- */
function renderChrome() {
  const d = state.date;
  let label;
  let short;
  if (state.view === 'day') {
    label = fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    short = fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
  } else if (state.view === 'week') {
    const mon = mondayOf(d); const fri = addDays(mon, 4);
    const span = mon.getMonth() === fri.getMonth()
      ? `${mon.getDate()}–${fri.getDate()} ${fmt(fri, { month: 'short' })}`
      : `${fmt(mon, { day: 'numeric', month: 'short' })} – ${fmt(fri, { day: 'numeric', month: 'short' })}`;
    label = `Week ${isoWeek(mon)} · ${span} ${fri.getFullYear()}`;
    short = `Week ${isoWeek(mon)} · ${span}`;
  } else {
    label = fmt(d, { month: 'long', year: 'numeric' });
    short = label;
  }
  $('#period-label').innerHTML = `<span class="lbl-long">${esc(label)}</span><span class="lbl-short" aria-hidden="true">${esc(short)}</span>`;
  const unit = { day: 'day', week: 'week', month: 'month' }[state.view];
  $('#prev').setAttribute('aria-label', `Previous ${unit}`);
  $('#next').setAttribute('aria-label', `Next ${unit}`);
  document.querySelectorAll('.views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  $('#who-name').textContent = state.name;
  document.title = `${label} · Seater`;
}

function render() {
  renderChrome();
  const focusKey = document.activeElement?.dataset?.key;
  const html = state.view === 'day' ? renderDay() : state.view === 'week' ? renderWeek() : renderMonth();
  $('#view').innerHTML = html;
  if (focusKey) $(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  state.fresh.clear();
}

/* ---------- Layout change note ---------- */
const nameList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const countOf = (s) => `${s.capacity} ${s.capacity === 1 ? s.unit : `${s.unit}s`}`;

// Shown when the period on screen includes, or is the week before, a day the layout changes.
function changeNoticeHtml(from, to) {
  const lo = iso(from);
  const hi = iso(to);
  for (let i = 1; i < state.layouts.length; i++) {
    const next = state.layouts[i];
    const start = parse(next.from);
    if (next.from > hi && iso(addDays(start, -7)) > hi) continue; // not yet near
    if (next.from < lo && iso(addDays(start, 7)) <= lo) continue; // long past
    if (iso(addDays(start, 14)) < state.today) continue; // old news
    const prev = state.layouts[i - 1].spaces;
    const removed = prev.filter((s) => isRoom(s) && !next.spaces.some((n) => n.id === s.id));
    const added = next.spaces.filter((s) => isRoom(s) && !prev.some((p) => p.id === s.id));
    const parts = [];
    if (removed.length && added.length === 1) {
      parts.push(`${nameList(removed.map((s) => s.short))} become one ${added[0].name} with ${countOf(added[0])}.`);
    } else {
      added.forEach((s) => parts.push(`New: ${s.name} with ${countOf(s)}.`));
      removed.forEach((s) => parts.push(`${s.name} closes.`));
    }
    next.spaces.filter((s) => prev.some((p) => p.id === s.id)).forEach((s) => {
      const old = prev.find((p) => p.id === s.id);
      parts.push(old.capacity === s.capacity ? `${s.name} stays at ${countOf(s)}.` : `${s.name} goes from ${old.capacity} to ${countOf(s)}.`);
    });
    const inView = next.from >= lo && next.from <= hi;
    const when = fmt(start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const sw = added[0] || next.spaces.find(isRoom) || next.spaces[0];
    return `<div class="change" role="note"><span class="mini-stub sw-${sw.id}" aria-hidden="true"></span>
      <p><b>${next.from < state.today ? 'Since' : 'From'} ${esc(when)}</b> ${esc(parts.join(' '))}</p>
      ${inView ? '' : `<button type="button" class="change-go" data-act="day" data-day="${next.from}" data-key="change-${next.from}">See ${esc(fmt(start, { day: 'numeric', month: 'short' }))}</button>`}</div>`;
  }
  return '';
}

/* ---------- Render: day ---------- */
function countsHtml(dayIso) {
  return spacesOn(dayIso).map((s) => {
    const left = leftIn(dayIso, s);
    return `<span class="${left === 0 ? 'is-full' : ''}"><i class="swatch sw-${s.id}"></i>${left === 0 ? 'Full' : left}<span class="sr-only"> ${s.short} ${left === 0 ? '' : 'left'}</span></span>`;
  }).join('');
}

// A roll wraps into rows of equal length: at most 12 stubs per row on wide screens
// (32 = 11+11+10) and 4 on phones (9 = 3x3, 11 = 4+4+3, 8 = 4x2, 32 = 8x4).
const ROW_MAX = { w: 12, p: 4 };
function rollCols(n, max) {
  const rows = Math.ceil(n / max);
  return Math.ceil(n / rows);
}
// Classes marking the start (ws/ps) and end (we/pe) of each row, for wide and phone layouts.
function rowCls(i, total) {
  let cls = '';
  for (const k of ['w', 'p']) {
    const c = rollCols(total, ROW_MAX[k]);
    if (i % c === 0) cls += ` ${k}s`;
    if (i % c === c - 1 || i === total - 1) cls += ` ${k}e`;
  }
  return cls;
}

function renderDay() {
  const d = state.date;
  const dayIso = iso(d);
  const past = isPast(d);
  const mon = mondayOf(d);

  const tabs = [0, 1, 2, 3, 4].map((i) => {
    const t = addDays(mon, i);
    const ti = iso(t);
    const cur = ti === dayIso;
    return `<button type="button" class="daytab${isPast(t) ? ' past' : ''}" data-act="day" data-day="${ti}" data-key="tab-${ti}" ${cur ? 'aria-current="date"' : ''}>
      <span class="daytab-name">${shortDay(t)}${ti === state.today ? ' <span class="you-tag">Today</span>' : ''}</span>
      <span class="counts">${countsHtml(ti)}</span></button>`;
  }).join('');

  const mySelf = selfIn(dayIso);
  const myRoom = mySelf.find((r) => spaceById(r.space)?.room);
  const spaces = spacesOn(dayIso);

  const strips = spaces.map((s) => {
    const rows = spaceRows(dayIso, s.id);
    const left = Math.max(0, s.capacity - rows.length);
    const total = rows.length + left;
    const hasHere = mySelf.some((r) => r.space === s.id);
    const blockedByRoom = isRoom(s) && myRoom && myRoom.space !== s.id;
    const canTake = !past && left > 0 && !hasHere && !blockedByRoom;
    const prefix = s.id === 'parking' ? 'P' : '';
    const num = (i) => (prefix ? `${prefix}${i + 1}` : pad(i + 1));

    let action = '';
    if (past) action = '';
    else if (hasHere) action = `<span class="strip-note">You have a ${s.unit} here</span>`;
    else if (blockedByRoom && left > 0) action = `<span class="strip-note">You're in ${esc(spaceById(myRoom.space).name)} this day</span>`;
    else if (canTake) action = `<button type="button" class="btn btn-ink" data-act="take" data-space="${s.id}" data-key="take-${s.id}">Take a ${s.unit}</button>`;

    const taken = rows.map((r, i) => {
      const mine = isMine(r) && !r.isGuest;
      const name = r.isGuest ? (r.guestName || 'Guest') : r.bookedBy;
      const by = r.isGuest ? `<span class="stub-by" title="Booked by ${esc(r.bookedBy)}">by ${esc(r.bookedBy.split(' ')[0])}</span>` : '';
      return `<div class="stub taken${rowCls(i, total)}${mine ? ' mine' : ''}${state.fresh.has(r.id) ? ' fresh' : ''}" title="${esc(name)}${r.isGuest ? ` (booked by ${esc(r.bookedBy)})` : ''}">
        <span class="stub-n">${num(i)}</span><span><span class="stub-name">${esc(name)}</span>${by}</span></div>`;
    }).join('');
    const free = Array.from({ length: left }, (_, j) => {
      const n = num(rows.length + j);
      return canTake
        ? `<button type="button" class="stub free${rowCls(rows.length + j, total)}" data-act="take" data-space="${s.id}" data-key="free-${s.id}-${j}" aria-label="Take ${s.unit} ${n} in ${esc(s.name)}"><span class="stub-n">${n}</span><span class="take">Take</span></button>`
        : `<div class="stub free${rowCls(rows.length + j, total)}" aria-label="Free ${s.unit} ${n}"><span class="stub-n">${n}</span></div>`;
    }).join('');

    const leftTxt = left === 0
      ? `<span class="strip-left is-full"><b>0</b> of ${s.capacity} left · full</span>`
      : `<span class="strip-left"><b>${left}</b> of ${s.capacity} left</span>`;
    return `<section class="strip s-${s.id}" aria-labelledby="h-${s.id}">
      <div class="strip-head"><h2 id="h-${s.id}"><i class="swatch sw-${s.id}"></i>${esc(s.short)}</h2>${leftTxt}${action}</div>
      <div class="roll" style="--cw:${rollCols(total, ROW_MAX.w)};--cp:${rollCols(total, ROW_MAX.p)}">${taken}${free}</div></section>`;
  }).join('');

  // Your bookings for this day (own places and guests you booked).
  const mine = dayRows(dayIso).filter(isMine).sort((a, b) => (a.isGuest - b.isGuest) || a.id - b.id);
  const mineHtml = mine.length
    ? `<ul class="mine-list">${mine.map((r) => {
      const s = spaceById(r.space);
      const what = r.isGuest ? `Guest: ${esc(r.guestName || 'no name given')}` : `Your ${s.unit}`;
      return `<li><span class="mini-stub sw-${s.id}" aria-hidden="true"></span><span class="what">${esc(s.name)}<small>${what}</small></span>
        ${past ? '' : `<button type="button" class="cancel" data-act="cancel" data-id="${r.id}" data-key="cancel-${r.id}" aria-label="Cancel ${esc(s.name)}, ${r.isGuest ? 'guest ' + esc(r.guestName || '') : 'your ' + s.unit}">Cancel</button>`}</li>`;
    }).join('')}</ul>`
    : `<p class="empty">${past ? 'You had no bookings this day.' : `No bookings yet. Take ${spaces.filter(isRoom).length > 1 ? 'a place in a room' : `a place in the ${esc(spaces.find(isRoom)?.name || 'office')}`}, a parking space, or both.`}</p>`;

  return `<div class="daytabs" role="group" aria-label="Days of this week">${tabs}</div>
    <div class="sheet day-sheet">
      <div>${past ? '<p class="notice">This day has passed. Bookings are shown for reference.</p>' : ''}${changeNoticeHtml(mon, addDays(mon, 4))}${strips}</div>
      <aside class="side" aria-label="Your bookings">
        <div><h3>Your bookings · ${shortDay(d)}</h3>${mineHtml}</div>
        ${past ? '' : guestFormHtml(dayIso)}
      </aside>
    </div>`;
}

function guestFormHtml(dayIso) {
  const g = state.guest;
  const spaces = spacesOn(dayIso);
  const lefts = Object.fromEntries(spaces.map((s) => [s.id, leftIn(dayIso, s)]));
  if (!(g.space in lefts)) g.space = spaces[0].id;
  if (lefts[g.space] === 0) {
    const open = spaces.find((s) => lefts[s.id] > 0);
    if (open) g.space = open.id;
  }
  const max = lefts[g.space];
  g.qty = Math.max(1, Math.min(g.qty, Math.max(max, 1)));
  while (g.names.length < g.qty) g.names.push('');
  g.names.length = g.qty;
  const s = spaces.find((sp) => sp.id === g.space);
  const none = max === 0;
  const opts = spaces.map((sp) => `<option value="${sp.id}" ${sp.id === g.space ? 'selected' : ''} ${lefts[sp.id] === 0 ? 'disabled' : ''}>${esc(sp.short)} · ${lefts[sp.id] === 0 ? 'full' : `${lefts[sp.id]} left`}</option>`).join('');
  const names = g.names.map((n, i) => `<input class="input" data-act="gname" data-i="${i}" data-key="gname-${i}" maxlength="60" value="${esc(n)}" placeholder="Guest ${i + 1} name (optional)" aria-label="Guest ${i + 1} name, optional">`).join('');
  const plural = g.qty === 1 ? s.unit : `${s.unit}s`;
  return `<form class="guests" data-act="guests" novalidate>
    <h3>Book for others</h3>
    <p>Colleagues from another branch? Reserve extra ${s.unit}s. Names are optional; each booking shows it was made by you.</p>
    <div class="row2">
      <div><label for="g-space">Where</label><select id="g-space" class="input" data-act="gspace" data-key="gspace">${opts}</select></div>
      <div><span class="qty-label" id="g-qty-l">How many</span>
        <div class="stepper" role="group" aria-labelledby="g-qty-l">
          <button type="button" data-act="qty" data-d="-1" data-key="qty-minus" aria-label="One fewer" ${g.qty <= 1 || none ? 'disabled' : ''}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10"/></svg></button>
          <output aria-live="polite">${none ? 0 : g.qty}</output>
          <button type="button" data-act="qty" data-d="1" data-key="qty-plus" aria-label="One more" ${g.qty >= max ? 'disabled' : ''}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M10 5v10"/></svg></button>
        </div></div>
    </div>
    ${none ? '<p class="hint">Everything is full this day.</p>' : `<fieldset><legend>Names</legend><div class="guest-names">${names}</div></fieldset>`}
    <button class="btn btn-ticket" type="submit" data-key="gsubmit" ${none || state.busy ? 'disabled' : ''}>Book ${none ? 0 : g.qty} ${plural}</button>
  </form>`;
}

/* ---------- Render: week ---------- */
function notchHtml(capacity, taken) {
  return `<span class="notch" style="--pc:${rollCols(capacity, ROW_MAX.w)}" aria-hidden="true">${Array.from({ length: capacity }, (_, i) => `<i${i < taken ? '' : ' class="e"'}></i>`).join('')}</span>`;
}

function daySummary(dayIso) {
  const spaces = spacesOn(dayIso);
  const rooms = spaces.filter(isRoom).reduce((n, s) => n + leftIn(dayIso, s), 0);
  const parking = spaces.find((s) => s.id === 'parking');
  const park = parking ? leftIn(dayIso, parking) : 0;
  return `${rooms} ${rooms === 1 ? 'place' : 'places'} · ${park === 0 ? 'parking full' : `${park} parking`}`;
}

function renderWeek() {
  const mon = mondayOf(state.date);
  const head = `<div class="sheet-head"><h1>Week ${isoWeek(mon)}</h1><p>Places left each day. Open a day to book or see who is in.</p>
    <div class="legend"><span><i class="swatch" style="background:var(--taken-notch)"></i>Taken</span><span><i class="swatch" style="background:#fff;box-shadow:inset 0 0 0 1.5px var(--line-strong)"></i>Free</span><span><span class="you-tag">You</span>Your booking</span></div></div>`;

  // Rows are every space in use on any day of this week (a layout can change mid-week).
  const days = [0, 1, 2, 3, 4].map((i) => iso(addDays(mon, i)));
  const rowsOf = [];
  days.forEach((di) => spacesOn(di).forEach((s) => { if (!rowsOf.some((x) => x.id === s.id)) rowsOf.push(s); }));
  let cells = `<div class="wk-corner" style="grid-row:1;grid-column:1"></div>`;
  rowsOf.forEach((s, r) => {
    const caps = [...new Set(days.map((di) => spacesOn(di).find((x) => x.id === s.id)?.capacity).filter(Boolean))];
    cells += `<div class="wk-rh" style="grid-row:${r + 2};grid-column:1"><h3><i class="swatch sw-${s.id}"></i>${esc(s.short)}</h3><p>${caps.join(' / ')} ${s.unit}s</p></div>`;
  });
  for (let i = 0; i < 5; i++) {
    const d = addDays(mon, i);
    const di = iso(d);
    const past = isPast(d);
    let day = `<div class="wk-day" style="--k:${spacesOn(di).length}"><button type="button" class="wk-dh${past ? ' past' : ''}" data-act="day" data-day="${di}" data-key="wdh-${di}" style="grid-row:1;grid-column:${i + 2}">
      <h2>${shortDay(d)}${di === state.today ? ' <span class="you-tag">Today</span>' : ''}</h2><p>${daySummary(di)}</p></button>`;
    rowsOf.forEach((row, r) => {
      const s = spacesOn(di).find((x) => x.id === row.id);
      if (!s) {
        day += `<div class="wk-cell wk-none" style="grid-row:${r + 2};grid-column:${i + 2}" aria-hidden="true"><span>Not in use</span></div>`;
        return;
      }
      const rows = spaceRows(di, s.id);
      const left = Math.max(0, s.capacity - rows.length);
      const mine = rows.some((x) => isMine(x) && !x.isGuest);
      const guestsOfMine = rows.filter((x) => isMine(x) && x.isGuest).length;
      const peek = rows.length
        ? `<ul>${rows.map((x) => `<li>${esc(x.isGuest ? (x.guestName || 'Guest') : x.bookedBy)}${x.isGuest ? `<span>by ${esc(x.bookedBy)}</span>` : isMine(x) ? '<span>you</span>' : ''}</li>`).join('')}</ul>`
        : '<p class="none">Nobody yet.</p>';
      const label = `${s.name}, ${shortDay(d)}: ${left === 0 ? 'full' : `${left} of ${s.capacity} left`}${mine ? ', you are booked' : ''}. Open day.`;
      day += `<div class="wk-cell s-${s.id}${i >= 3 ? ' right' : ''}" style="grid-row:${r + 2};grid-column:${i + 2}">
        <span class="lbl">${esc(s.short)}</span>
        <button type="button" class="tk${left === 0 ? ' is-full' : ''}${past ? ' past' : ''}" data-act="day" data-day="${di}" data-key="wk-${di}-${s.id}" aria-label="${esc(label)}">
          ${mine ? '<span class="you-tag">You</span>' : guestsOfMine ? `<span class="you-tag">+${guestsOfMine} ${guestsOfMine === 1 ? 'guest' : 'guests'}</span>` : ''}
          <span class="big">${left === 0 ? '<b>FULL</b>' : `<b>${left}</b><span>left of ${s.capacity}</span>`}</span>
          ${notchHtml(s.capacity, rows.length)}
        </button>
        <div class="peek" aria-hidden="true"><h4>${esc(s.short)} · ${shortDay(d)}</h4>${peek}<p class="open">Open ${fmt(d, { weekday: 'long' })} →</p></div>
      </div>`;
    });
    cells += `${day}</div>`;
  }
  return `<div class="sheet">${head}${changeNoticeHtml(mon, addDays(mon, 4))}<div class="week-grid">${cells}</div></div>`;
}

/* ---------- Render: month ---------- */
function renderMonth() {
  const d = state.date;
  const month = d.getMonth();
  const { from, to } = rangeFor('month', d);
  let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((w) => `<div class="cal-wd" aria-hidden="true">${w}</div>`).join('');
  let ahead = 0;
  let busiest = null;
  const seen = []; // spaces in use on this month's days, for the legend

  for (let w = mondayOf(from); w <= to; w = addDays(w, 7)) {
    for (let i = 0; i < 5; i++) {
      const day = addDays(w, i);
      const di = iso(day);
      const inMonth = day.getMonth() === month;
      const label = fmt(day, { weekday: 'long', day: 'numeric', month: 'long' });
      if (!inMonth) {
        cells += `<button type="button" class="md other" data-act="day" data-day="${di}" data-key="md-${di}" aria-label="${label}"><span class="md-n">${day.getDate() === 1 || i === 0 || addDays(day, -1).getMonth() !== day.getMonth() ? fmt(day, { day: 'numeric', month: 'short' }) : day.getDate()}</span></button>`;
        continue;
      }
      const mineSelf = selfIn(di);
      if (isPast(day)) {
        const where = mineSelf.filter((r) => spaceById(r.space)?.room).map((r) => spaceById(r.space).short)[0];
        cells += `<button type="button" class="md past" data-act="day" data-day="${di}" data-key="md-${di}" aria-label="${label}, past"><span class="md-n">${day.getDate()}</span><p>Past${where ? ` · you were in ${esc(where)}` : ''}</p></button>`;
        continue;
      }
      ahead += dayRows(di).filter(isMine).length;
      const spaces = spacesOn(di);
      spaces.forEach((s) => { if (!seen.some((x) => x.id === s.id)) seen.push(s); });
      const minis = spaces.map((s) => {
        const left = leftIn(di, s);
        const mine = mineSelf.some((r) => r.space === s.id);
        return `<span class="mt mt-${s.id}${left === 0 ? ' is-full' : ''}${mine ? ' mine' : ''}">${left === 0 ? '<b>FULL</b>' : `<b>${left}</b><span>left</span>`}</span>`;
      }).join('');
      const rooms = spaces.filter(isRoom);
      const roomsLeft = rooms.reduce((n, s) => n + leftIn(di, s), 0);
      const roomsCap = rooms.reduce((n, s) => n + s.capacity, 0);
      if (!busiest || roomsLeft < busiest.left) busiest = { day, left: roomsLeft, cap: roomsCap, rooms };
      const sr = spaces.map((s) => { const l = leftIn(di, s); return `${s.short} ${l === 0 ? 'full' : `${l} left`}`; }).join(', ');
      const isToday = di === state.today;
      cells += `<button type="button" class="md${isToday ? ' today' : ''}" data-act="day" data-day="${di}" data-key="md-${di}" aria-label="${label}: ${sr}${mineSelf.length ? '. You are booked' : ''}">
        <span class="md-n"><span><span class="md-wd">${fmt(day, { weekday: 'short' })} </span>${day.getDate()}</span>${isToday ? '<span class="you-tag">Today</span>' : ''}</span><span class="md-row" style="--k:${spaces.length}" aria-hidden="true">${minis}</span></button>`;
    }
  }

  const foot = [];
  if (ahead) foot.push(`<span>You have <b>${ahead} ${ahead === 1 ? 'booking' : 'bookings'}</b> ahead this month</span>`);
  if (busiest && busiest.left < busiest.cap) {
    const one = busiest.rooms.length === 1;
    const fullTxt = one ? `${esc(busiest.rooms[0].name)} full` : busiest.rooms.length === 2 ? 'both rooms full' : 'all rooms full';
    const leftTxt = `${busiest.left} ${one ? '' : 'room '}${busiest.left === 1 ? 'place' : 'places'} left`;
    foot.push(`<span>Busiest: <b>${shortDay(busiest.day)}</b> (${busiest.left === 0 ? fullTxt : leftTxt})</span>`);
  }
  foot.push('<span class="end">Open any day to book</span>');

  return `<div class="sheet"><div class="sheet-head"><h1>${fmt(d, { month: 'long', year: 'numeric' })}</h1>
    <div class="legend">${seen.map((s) => `<span><i class="swatch sw-${s.id}"></i>${esc(s.short)}</span>`).join('')}
    <span><i class="swatch" style="box-shadow:inset 0 0 0 2.5px var(--ink)"></i>You're booked</span><span>Numbers are places left</span></div></div>
    ${changeNoticeHtml(from, to)}
    ${iso(new Date(d.getFullYear(), d.getMonth(), 1)) < state.today ? '<p class="past-note">Earlier days this month have passed.</p>' : ''}
    <div class="cal">${cells}</div><div class="cal-foot">${foot.join('')}</div></div>`;
}

/* ---------- Actions ---------- */
async function book(body, successMsg) {
  if (state.busy) return;
  state.busy = true;
  try {
    const { reservations } = await api('/api/reservations', { method: 'POST', body: { ...body, name: state.name } });
    reservations.forEach((r) => state.fresh.add(r.id));
    await load(true);
    render();
    toast(successMsg);
    return true;
  } catch (err) {
    toast(err.message, 'error');
    await load(true).then(render).catch(() => {});
    return false;
  } finally {
    state.busy = false;
  }
}

async function cancel(id) {
  const row = state.rows.find((r) => r.id === id);
  try {
    await api(`/api/reservations/${id}`, { method: 'DELETE', body: { name: state.name } });
    await load(true);
    render();
    const s = row && spaceById(row.space);
    toast(row?.isGuest ? `Guest booking cancelled in ${s.name}.` : `Cancelled your ${s?.unit || 'place'} in ${s?.name || 'that space'}.`);
  } catch (err) {
    toast(err.message, 'error');
    await load(true).then(render).catch(() => {});
  }
}

function onClick(e) {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'day') { go('day', parse(t.dataset.day)); }
  else if (act === 'take') {
    const s = spaceById(t.dataset.space);
    book({ day: iso(state.date), space: s.id, self: true, guests: [] }, `Booked: you have a ${s.unit} in ${s.name}.`);
  } else if (act === 'cancel') { cancel(Number(t.dataset.id)); }
  else if (act === 'qty') { state.guest.qty += Number(t.dataset.d); render(); }
  else if (act === 'retry') { state.range = null; route(); }
}

function onInput(e) {
  const t = e.target;
  if (t.dataset.act === 'gname') state.guest.names[Number(t.dataset.i)] = t.value;
  if (t.dataset.act === 'gspace') { state.guest.space = t.value; render(); }
}

async function onSubmit(e) {
  const form = e.target;
  if (form.dataset.act !== 'guests') return;
  e.preventDefault();
  const g = state.guest;
  const s = spaceById(g.space);
  const ok = await book(
    { day: iso(state.date), space: g.space, self: false, guests: g.names.map((n) => n.trim()) },
    `Booked ${g.qty} ${g.qty === 1 ? s.unit : s.unit + 's'} in ${s.name}.`,
  );
  if (ok) { state.guest = { space: g.space, qty: 1, names: [''] }; render(); }
}

function step(dir) {
  const d = state.date;
  if (state.view === 'month') go('month', new Date(d.getFullYear(), d.getMonth() + dir, 1));
  else if (state.view === 'week') go('week', addDays(mondayOf(d), 7 * dir));
  else {
    let n = addDays(d, dir);
    while (isWeekend(n)) n = addDays(n, dir);
    go('day', n);
  }
}

/* ---------- Sign-in ---------- */
function showSignin() {
  $('#app').hidden = true;
  $('#signin').hidden = false;
  $('#signin-name').value = '';
  $('#signin-name').focus();
}
function showApp() {
  $('#signin').hidden = true;
  $('#app').hidden = false;
}

$('#signin-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#signin-name').value.replace(/\s+/g, ' ').trim();
  if (!v) { $('#signin-error').textContent = 'Enter your name so colleagues know who booked.'; return; }
  if (v.length > 60) { $('#signin-error').textContent = 'Keep it under 60 characters.'; return; }
  $('#signin-error').textContent = '';
  state.name = v;
  store.set(NAME_KEY, v);
  showApp();
  route();
});

const whoBtn = $('#who-name');
const whoMenu = $('#who-menu');
function toggleWho(open) {
  whoMenu.hidden = !open;
  whoBtn.setAttribute('aria-expanded', String(open));
}
whoBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleWho(whoMenu.hidden); });
document.addEventListener('click', (e) => { if (!whoMenu.hidden && !whoMenu.contains(e.target)) toggleWho(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !whoMenu.hidden) { toggleWho(false); whoBtn.focus(); } });
$('#change-name').addEventListener('click', () => {
  toggleWho(false);
  state.name = '';
  store.del(NAME_KEY);
  showSignin();
});

/* ---------- Wiring ---------- */
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
$('#today-btn').addEventListener('click', () => go(state.view, defaultDate()));
document.querySelectorAll('.views button').forEach((b) => b.addEventListener('click', () => {
  const target = b.dataset.view;
  go(target, state.view === 'month' && target !== 'month' ? monthToDay(state.date) : state.date);
}));
$('#view').addEventListener('click', onClick);
$('#view').addEventListener('input', onInput);
$('#view').addEventListener('change', onInput);
$('#view').addEventListener('submit', onSubmit);
window.addEventListener('hashchange', () => { if (state.name) route(); });

// From month view, jump to today when looking at the current month, else the first weekday.
function monthToDay(d) {
  const t = todayDate();
  if (t.getFullYear() === d.getFullYear() && t.getMonth() === d.getMonth()) return defaultDate();
  return snapWeekday(new Date(d.getFullYear(), d.getMonth(), 1));
}

// Keep the board current: other people book too.
async function refresh() {
  if (!state.name || document.hidden || state.busy) return;
  const typing = document.activeElement?.closest?.('.guests') && document.activeElement.tagName === 'INPUT';
  try {
    if (await load(true) && !typing) render();
  } catch { /* offline: try again next tick */ }
}
setInterval(refresh, POLL_MS);
document.addEventListener('visibilitychange', refresh);

async function boot() {
  try {
    const cfg = await api('/api/config');
    state.layouts = cfg.layouts;
    state.spaceInfo = {};
    cfg.layouts.forEach((l) => l.spaces.forEach((s) => { state.spaceInfo[s.id] = state.spaceInfo[s.id] || s; }));
    state.today = cfg.today;
  } catch (err) {
    document.body.innerHTML = `<p class="notice" style="margin:24px">${esc(err.message)}</p>`;
    return;
  }
  if (!state.name) { showSignin(); return; }
  showApp();
  route();
}
boot();
