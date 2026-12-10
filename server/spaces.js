// The office's bookable spaces. Capacity is a hard limit per weekday.
export const SPACES = [
  { id: 'contractors', name: 'Contractors room', short: 'Contractors', capacity: 9, unit: 'place' },
  { id: 'moca', name: 'Moca room', short: 'Moca', capacity: 11, unit: 'place' },
  { id: 'parking', name: 'Parking', short: 'Parking', capacity: 8, unit: 'space' },
];

export const SPACE_BY_ID = Object.fromEntries(SPACES.map((s) => [s.id, s]));

// Rooms are exclusive per person per day; parking is independent of rooms.
export const ROOM_IDS = ['contractors', 'moca'];
