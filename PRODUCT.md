# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Database: PostgreSQL hosted on Neon (user-provided; connection string supplied later).
App stack: delegated. To be chosen at implementation; the only binding constraint is that it talks to the Neon Postgres database.

## Users

Office colleagues who need a place to work (or park) on a given day. They book from a work desktop during the week and from a phone the evening before or on arrival, roughly equally. Occasionally someone books on behalf of visitors from another branch.

## Product Purpose

A simple shared calendar for reserving office places day by day. Each weekday shows how many places are left in each space, and who has taken them. Success: anyone can see at a glance whether there is room tomorrow and claim a place in a couple of taps, and nobody turns up to a full room.

## Positioning

Built for exactly this office: two named rooms (one shared Office from 1 Feb 2027) and a small car park, with interchangeable spots. No floor plans, no desk numbers, no accounts.

## Operating Context

- Spaces (capacities depend on the date; dated layouts in `server/spaces.js`):
  - Until 31 Jan 2027: **Contractors room** 9 places, **Moca room** 11 places, **Parking** 8 spaces.
  - From 1 Feb 2027: one **Office** with 32 places (number may change later), **Parking** 8 spaces. Moca and Contractors no longer exist from that day; bookings already made in them for those days move to the Office.
- Places are interchangeable spots; you claim *a* place, not a specific desk or bay.
- Bookable days: Monday to Friday only.
- "Log in" is lightweight: the user types their name; no password. Their name is shown on the places they reserve.
- Multi-place booking: a user may reserve several places at once (e.g. visitors from another branch). A name for each extra place is optional; unnamed places still show who booked them.

## Capabilities and Constraints

- Reserve one place for yourself in a room and/or a parking space for a given weekday.
- Reserve additional places on behalf of others, with optional names.
- Cancel only reservations made under your own name (including the extra places you booked for guests).
- Capacity is a hard limit per space per day.
- Undecided: how far ahead bookings are allowed; whether one person may hold places in both rooms on the same day; handling of duplicate names.

## Evidence on Hand

No existing brand assets, logos, or content. Space names (Contractors, Moca) and capacities are real. Do not invent company names, branding, or usage statistics.

## Product Principles

1. Availability at a glance: the remaining-places count for each space and day is the main piece of information.
2. Booking takes seconds: one action for yourself, and guests are a small extension of the same action.
3. Names are the record: who's in is as useful as how many are in.
4. Trust-light, not trust-free: no passwords, but you can only undo your own bookings.

## Accessibility & Inclusion

Must work equally well on phone and desktop; full keyboard operation and readable counts without relying on colour alone.
