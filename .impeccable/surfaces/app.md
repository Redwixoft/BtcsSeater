---
version: 1
slug: "app"
primary_target: "app"
related_targets: []
---

# Booking app (Seater)

Scope: the whole reservation app (day view, week overview, month overview, booking for others). Mode: Operate.
Audience: office colleagues booking a place for a weekday, desktop and phone equally.
Task: see places left per space (until 31 Jan 2027: Contractors 9, Moca 11, Parking 8; from 1 Feb 2027: Office 32, Parking 8), claim one, book extra places for guests with optional names, cancel own bookings.
Unresolved: booking horizon; app stack (talks to Neon Postgres).

## Direction contract

THESIS: Every place is a numbered cloakroom ticket; booking tears one off with your name on it. Refuses the generic blue-chip calendar grid.
OWN-WORLD: Ink rail (#1d2230) over a cool grey ground (#eef0f4) with white work sheets. One ticket colour per space: Contractors orange #f2683a, Moca mint #2fb38f, Parking yellow #f2c12e, Office red #f25c72. Perforated dashed edges between stubs, Barlow Condensed for numerals and space names, Barlow for text, tabular numerals everywhere.
STORY: The visitor sees how many places are left, sees who is in, takes a ticket in one action, and can tear off extra tickets for guests.
FIRST VIEWPORT: Ink top bar (name, period nav, view switch Day/Week/Month, signed-in name). Day: weekday tabs with coloured counts, then three ticket strips for the selected day; side column with your tickets and Book for others. Week/Month: overview of places left per space per day; clicking a day opens the day view.
FORM: Cloakroom ticket rolls, candidate 5 of 7 on the grounded list. seed:b61cc7eede0c9962
Raises: only the selected day in full colour (from catalog sleeve); Cancel isolated from Take (from console); hovering a day previews who is in (from streaming wall); tabular numerals (from datamatics).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
