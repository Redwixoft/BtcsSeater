// The office's bookable spaces, and which of them exist on which days.
//
// Spaces: what a space is (name, unit, whether it is a room). Capacity lives in LAYOUTS.
// LAYOUTS: the office layout from a date onwards, oldest first. Each layout lists the
// spaces in use (in display order) and their capacities. To change a capacity or the
// rooms from some day on, add a new layout with that `from` date; earlier days keep theirs.
//
// `replaces` moves bookings made in a retired room onto the room that takes its place
// (run once at start-up, so bookings made before the change are not lost).

export const SPACE_INFO = {
  moca: { id: 'moca', name: 'Moca room', short: 'Moca', unit: 'place', room: true },
  contractors: { id: 'contractors', name: 'Contractors room', short: 'Contractors', unit: 'place', room: true },
  office: { id: 'office', name: 'Office', short: 'Office', unit: 'place', room: true },
  parking: { id: 'parking', name: 'Parking', short: 'Parking', unit: 'space', room: false },
};

export const ALL_SPACE_IDS = Object.keys(SPACE_INFO);

export const LAYOUTS = [
  {
    from: null, // from the beginning
    spaces: [
      { id: 'moca', capacity: 11 },
      { id: 'contractors', capacity: 9 },
      { id: 'parking', capacity: 8 },
    ],
  },
  {
    from: '2027-02-01', // Moca and Contractors become one Office
    spaces: [
      { id: 'office', capacity: 32 },
      { id: 'parking', capacity: 8 },
    ],
    replaces: { moca: 'office', contractors: 'office' },
  },
];

const resolve = (layout) => ({
  from: layout.from,
  spaces: layout.spaces.map((s) => ({ ...SPACE_INFO[s.id], capacity: s.capacity })),
});

export const RESOLVED_LAYOUTS = LAYOUTS.map(resolve);

// The layout in force on a day (YYYY-MM-DD).
export function layoutOn(day) {
  let found = RESOLVED_LAYOUTS[0];
  for (const l of RESOLVED_LAYOUTS) if (!l.from || l.from <= day) found = l;
  return found;
}

export const spacesOn = (day) => layoutOn(day).spaces;
export const spaceOn = (day, id) => spacesOn(day).find((s) => s.id === id) || null;

// The day range [from, to) each layout covers, for moving bookings out of retired rooms.
export function replacements() {
  const out = [];
  LAYOUTS.forEach((l, i) => {
    if (!l.replaces) return;
    const until = LAYOUTS[i + 1]?.from || null;
    for (const [oldId, newId] of Object.entries(l.replaces)) out.push({ oldId, newId, from: l.from, until });
  });
  return out;
}
