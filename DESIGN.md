---
name: Seater
description: Office place booking where every place is a numbered cloakroom ticket.
colors:
  ink: "#1d2230"
  ink-2: "#2c3244"
  ink-3: "#3a4157"
  on-ink-mute: "#c3c8d4"
  ground: "#eef0f4"
  sheet: "#ffffff"
  sunk: "#e3e6ed"
  line: "#d7dbe3"
  line-strong: "#b8bdc9"
  mute: "#555c6d"
  full: "#a8321a"
  contractors: "#f2683a"
  moca: "#2fb38f"
  parking: "#f2c12e"
  office: "#f25c72"
  free-notch: "rgba(255,255,255,.78)"
  taken-notch: "rgba(29,34,48,.8)"
typography:
  display:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "normal"
  headline:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
  title:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.02em"
  numeral-hero:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 0.9
    fontFeature: "tnum"
  numeral:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  label:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.4
  caption:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  gutter: "clamp(16px, 3vw, 40px)"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-ink-hover:
    backgroundColor: "{colors.ink-3}"
  button-ticket:
    backgroundColor: "{colors.contractors}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-disabled:
    backgroundColor: "{colors.sunk}"
    textColor: "{colors.mute}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "46px"
  stepper:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "46px"
  view-switch:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.on-ink-mute}"
    padding: "4px"
  view-switch-active:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    height: "34px"
  sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.lg}"
    padding: "24px 32px"
  stub-taken-contractors:
    backgroundColor: "{colors.contractors}"
    textColor: "{colors.ink}"
    padding: "10px 9px"
    height: "100px"
  stub-taken-moca:
    backgroundColor: "{colors.moca}"
    textColor: "{colors.ink}"
    padding: "10px 9px"
    height: "100px"
  stub-taken-parking:
    backgroundColor: "{colors.parking}"
    textColor: "{colors.ink}"
    padding: "10px 9px"
    height: "100px"
  stub-free:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.mute}"
    padding: "10px 9px"
    height: "100px"
  stub-free-hover:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
  week-ticket:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
    height: "116px"
  week-ticket-full:
    backgroundColor: "{colors.sunk}"
    textColor: "{colors.full}"
  month-mini-ticket:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "6px 8px 5px"
  you-tag:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    typography: "{typography.caption}"
    padding: "2px 7px"
---

# Design System: Seater

## Overview

**Creative North Star: "The Cloakroom Roll"**

Every place in the office is a numbered cloakroom ticket, and booking tears one off with your name on it. The interface is a working counter: an ink rail across the top, a cool grey ground, white work sheets laid on it, and on those sheets rolls of coloured tickets, one colour per space. Taken places are solid coloured stubs carrying a name; free places are white stubs with an outlined edge, waiting to be torn. Counts of places left are the loudest thing on every screen, set in condensed heavy numerals with tabular figures.

The world is dense but legible: perforated dashed seams between stubs, half-moon punched notches at the ends of every roll and on every ticket's sides, uppercase condensed names for spaces and days. Depth is almost entirely flat; tickets lift only when touched or when freshly torn. The system refuses the generic blue-chip calendar grid: availability is never a coloured dot in a cell, it is a ticket you could hold.

**Key Characteristics:**
- Ink rail, cool grey ground, white sheets; three ticket colours, one per space.
- Ticket silhouettes everywhere: perforated dashed seams and circular punched notches cut in the colour of the surface beneath.
- Barlow Condensed 800 uppercase for numerals, space names and day names; Barlow for everything else; tabular numerals globally.
- Ink text on every ticket colour.
- Flat at rest; lift and shadow are responses to hover, overlay or the tear.

## Colors

A cool ink-and-paper neutral set carrying three saturated ticket colours and one dedicated warning red.

### Primary
- **Contractors Orange** (contractors): the Contractors room's ticket colour; also the house accent, so it carries the wordmark's "er", the favicon ticket, the text caret, the input focus halo and the "Tear off" ticket button.

### Secondary
- **Moca Mint** (moca): the Moca room's ticket colour, on taken stubs, week tickets, month mini tickets, swatches and mini-stubs.
- **Office Red** (office): the Office's ticket colour. The Office (32 places) replaces the Moca and Contractors rooms from 1 Feb 2027; days before that keep the Moca and Contractors colours, so history never changes colour. A rose red, kept clear of Contractors Orange and of Full Brick; ink text on it stays above 4.5:1.
- **Parking Yellow** (parking): the car park's ticket colour; also the text-selection colour and the focus-ring colour on ink surfaces (top bar, sign-in), and the "Open day" link inside the ink peek.

### Tertiary
- **Full Brick** (full): the full state and destructive emphasis only. "FULL" on sold-out tickets, full counts in day tabs and strip heads, field errors, the cancel button's hover, the error toast.

### Neutral
- **Ink** (ink): the top bar, sign-in backdrop, primary buttons, peek and toast surfaces, the "You" tag, the own-ticket ring, and all text on ticket colours.
- **Ink Raised / Ink Hover** (ink-2, ink-3): controls sitting on the ink rail (icon buttons, view switch track, name button) and their hover; ink-3 also divides peek rows.
- **Rail Mute** (on-ink-mute): secondary text on ink.
- **Cool Ground** (ground): the page; also the fill of list rows in "Your tickets" and of free stubs on hover.
- **Sheet White** (sheet): work sheets, the selected day tab, free stubs, inputs; also the colour every punched notch is cut in.
- **Sunk Grey** (sunk): unselected day tabs, notices, disabled buttons, the fill of full tickets.
- **Hairline** (line) and **Firm Line** (line-strong): free-stub outlines and dividers; outlines of inputs, stepper, outline buttons and the dashed "Book for others" frame.
- **Mute** (mute): secondary text on light surfaces.
- **Notch Taken / Notch Free** (taken-notch, free-notch): the capacity pips on week tickets.

### Named Rules
**The One Colour Per Space Rule.** Each space owns exactly one ticket colour, used identically on stubs, week tickets, month mini tickets, swatches and mini-stubs. A new space gets a new ticket colour, never a tint of an existing one; a retired space keeps its colour on the days it existed.

**The Layout Follows The Day Rule.** Which spaces exist, and their capacities, depend on the day shown (dated layouts in `server/spaces.js`). Every view draws the spaces of each day it shows: until 31 Jan 2027 Moca, Contractors and Parking; from 1 Feb 2027 Office and Parking.

**The Ink On Tickets Rule.** Text on a ticket colour is always ink, never white. The only white-on-orange in the build is the decorative "er" of the sign-in wordmark at 44px.

**The Full Is Grey Rule.** A sold-out ticket loses its colour: sunk grey fill with "FULL" in Full Brick. Colour means places remain.

**The Selected Day Rule.** Only the selected day is in full colour; swatches on unselected day tabs drop to 55% opacity.

## Typography

**Display Font:** Barlow Condensed (with Arial Narrow, sans-serif), self-hosted, weights 700 and 800
**Body Font:** Barlow (with system-ui, sans-serif), self-hosted, weights 400 to 700, latin and latin-ext subsets so names like Kovač render in the face.

**Character:** A condensed, heavy, uppercase face stamped on tickets like a printed number, paired with its own regular-width sibling for names and sentences. Tabular numerals are set on the body, so every count aligns.

### Hierarchy
- **Display** (800, 44px, line-height 1, uppercase): the sign-in heading and the vertical wordmark on the sign-in stub; 36px and 30px below 560px.
- **Headline** (800, 34px, line-height 1, uppercase): sheet headings ("Week 48").
- **Title** (800, 30px, 0.02em, uppercase): space names on day strips; 24px for week day and row heads, 22px for day tabs and month day numbers, 20px for side-column headings with 0.04em tracking; the brand at 28px.
- **Numeral Hero** (800, 52px, line-height 0.9): places left on week tickets; 42px below 1180px, 36px below 820px; "FULL" at 40px with 0.04em tracking.
- **Numeral** (800, 26px, line-height 1): the stub number on roll stubs; 28px on month mini tickets.
- **Body** (400, 16px, line-height 1.4): sentences; secondary copy capped near 42ch.
- **Label** (700, 14 to 15px): button text, counts, field labels, legends.
- **Caption** (700, 12px): stub "by" lines, the "You" tag, mini-ticket "left"; the phone week ticket's space label is caption in uppercase with 0.05em tracking.

### Named Rules
**The Tabular Everywhere Rule.** Numerals are tabular on every surface; counts must never shift width as they change.

**The Condensed Is Stamped Rule.** Barlow Condensed is for numbers and for names of spaces, days and periods, always uppercase. Sentences, buttons and people's names are Barlow.

## Layout

The page is an ink top rail (sticky on desktop, at least 72px) over a centred working area of up to 1520px with a fluid gutter (clamp 16px to 40px). Spacing follows a 4px-based scale (4, 8, 12, 16, 24, 32, 48).

- **Day:** five weekday tabs as folders across the top of a white sheet (tabs rounded only on top, the sheet only at the bottom), then a two-column sheet: ticket strips on the left, a 340px side column ("Your tickets", "Book for others") divided by a hairline. Each strip is a roll whose stubs are 96px maximum each; a roll of more than 12 wraps into equal rows of at most 12 (the 32-place Office is three rows: 11, 11 and 10), each row a roll of its own with rounded ends and punched notches.
- **Week:** a grid with a 170px row-head column (130px below 1180px) and five day columns; rows are spaces, cells are week tickets. Hovering a cell previews who is in.
- **Month:** five weekday columns of day cards; past days collapse to a single short line; days from other months are dashed outlines.
- **Below 1180px:** the top bar wraps, the day sheet stacks, the side column becomes two columns.
- **Below 820px (phone):** the top rail reorders to brand and name, then the view switch, then a full-width period row, and stops sticking. Day tabs show short labels and stacked counts. Rolls wrap into per-space stub rows of at most 4, balanced so rows are equal (Contractors 3 per row, Moca 4, Parking 4, Office 4 in eight rows), each row keeping its own rounded ends and punched notches. Week becomes a list of days, each with its tickets side by side (three, or two once the Office replaces the rooms) and a caption label above each. Month becomes a list of weekdays with past and other-month days hidden and a note in their place. Peeks are not shown.
- **Below 560px:** the sign-in stub narrows to 64px.

## Elevation & Depth

Flat by default. Surfaces separate by tone (ink, ground, sheet, sunk), not by shadow. Shadows appear for three reasons only: an element is hovered, an overlay floats (menu, peek, toast), or a ticket has just been torn.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 12px 28px rgba(29,34,48,.28)`; .32 on the peek, .3 on the toast): floating ink and sheet panels.
- **Ticket lift** (`box-shadow: 0 6px 14px rgba(29,34,48,.16)` with `translateY(-2px)`): hovered week tickets.
- **Card hover** (`box-shadow: 0 4px 12px rgba(29,34,48,.1)`): hovered month day cards, with the border going ink.
- **Tear** (`box-shadow: 0 10px 18px rgba(29,34,48,.25)` at the start of the tear keyframes): a freshly torn stub.
- **Inset rings** (`inset 0 0 0 2px` line on free stubs, `inset 0 0 0 3px` ink on your own stub, 2.5px on your own mini ticket): outlines drawn inside the ticket so the silhouette does not grow.

### Named Rules
**The Flat At Rest Rule.** Nothing casts a shadow at rest. Depth is a response to touch, overlay or the tear.

## Shapes

Gently rounded rectangles (6px for controls, 10px for tickets and cards, 14px for sheets) cut by ticket geometry:
- **Punched notches:** circles cut half into a ticket's sides, filled with the colour of the surface beneath (sheet on sheets, ground in the "Your tickets" list). 16px on rolls and week tickets, 14px on phone roll rows, 8px on mini tickets and mini-stubs, 22px on the sign-in ticket's stub corners. On free outlined stubs the notch keeps the outline as a ring clipped to the stub's side.
- **Perforations:** 2px dashed seams between stubs (ink at 35%), on week-ticket pip rows (ink at 45%), and 3px dashed ink on the sign-in stub.
- **Rolls:** only the roll's outer ends are rounded; inner stubs meet square at the perforation.
- **Dashed frames:** a 2px dashed firm-line border marks the "Book for others" area; dashed outlines mark out-of-month days.

## Components

### Buttons
Solid, compact and confident; they press down 1px.
- **Shape:** gently rounded (6px), at least 44px tall, 16px side padding, Barlow 700 at 15px.
- **Ink:** the default action (Take a place, Continue, Try again); hover lifts to ink-3.
- **Ticket:** Contractors Orange with ink text, reserved for tearing off tickets for others; hover brightens 6%.
- **Outline:** transparent with a 1.5px firm-line border, hover border goes ink (Change name).
- **Disabled:** sunk grey with mute text, not-allowed cursor.
- **On the rail:** 40px square icon buttons and the name button in ink-2, hover ink-3; the Today button is an outline in ink-3 that brightens to rail mute on hover.
- **Cancel:** a 36px outline button isolated at the end of each own-ticket row, turning Full Brick on hover and focus.

### Inputs / Fields
- **Style:** white, 1.5px firm-line border, 6px radius, 46px tall (48px with 17px text on sign-in). Selects use a drawn chevron and 600 weight.
- **Focus:** border goes ink with a 3px Contractors Orange halo at 35%.
- **Error:** Full Brick text at 14px/600 below the field.

### Stepper
A 46px bordered group in the input style: 40px minus and plus buttons with stroked SVG glyphs, the count as a 17px/700 tabular output between them; a disabled end goes firm-line grey.

### Navigation
- **View switch:** a segmented control on the rail: ink-2 track (8px radius, 4px inset), 34px segments in rail mute; the pressed segment is a white chip with ink text.
- **Period:** previous and next icon buttons around a centred 16px/600 label that switches to a short form on phones.
- **Day tabs:** folder tabs in sunk grey with a condensed day name and coloured counts; the selected tab is white and joins the sheet; past days at 70% opacity.

### Roll Stubs (signature)
Each space's day is one roll of numbered stubs, one per place (01 to 09, 01 to 11, 01 to 32, P1 to P8). Taken stubs are solid ticket colour with the number, the person's name (two lines max) and "by" the booker for guests. Free stubs are white with a hairline inset outline and a grey number; when bookable they are buttons that read "Take" and go ground with an ink outline on hover. Your own stub carries a 3px ink inset ring and a "You" tag after its number.

### Week Tickets
One ticket per space per day: ticket colour, 10px radius, side notches, a hero numeral of places left with "left of N", and a perforated row of capacity pips (dark for taken, pale for free). Full tickets go sunk grey with "FULL". A "You" or "+N guests" tag sits in the corner. Hover lifts the ticket and, after 120ms, drops an ink peek listing who is in.

### Month Mini Tickets
One small ticket per space per day card (three in the old layout, two from 1 Feb 2027), sharing the row equally: 6px radius, 8px notches, a 28px numeral over "left"; full ones go grey with "FULL"; yours carries a 2.5px ink ring. Today's card has a 2.5px ink border.

### Layout Change Note
A ground-coloured note with a mini-stub in the incoming room's colour, a condensed uppercase date ("From Mon, 1 Feb 2027") and one sentence on what changes. It appears on day, week and month views that show the change week or the week before, until two weeks after the change. When the change day is not on screen it carries an outline "See 1 Feb" button that opens that day.

### Your Tickets
List rows in ground with a 22 by 28px mini-stub (ticket colour, 8px ground notches), the space name and a muted detail line, and the isolated Cancel button.

### You Tag
A small ink chip (12px/700, white, 4px radius) marking your own bookings and today.

### Sign-in Ticket
A white ticket on the ink backdrop with a Contractors Orange stub carrying the vertical condensed wordmark, separated by a 3px dashed ink perforation and punched at its corners in ink.

### Motion
- **Tear:** a freshly booked stub springs from 10px up, rotated -5deg and scaled 1.08 with a tear shadow, settling over 0.55s on `cubic-bezier(.16,1,.3,1)`.
- **Issue:** the sign-in ticket enters from 16px below, rotated -1.5deg, over 0.7s on the same curve.
- **State changes:** 0.15s colour and border transitions; buttons press 1px; toasts rise 20px over 0.3s.
- **Reduced motion:** all animation and transitions are removed under `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** make every place a ticket: rolls of stubs on the day, one ticket per space per day on the week, mini tickets on the month.
- **Do** cut punched notches in the colour of the surface the ticket sits on, and separate stubs with dashed perforations.
- **Do** set ink text on every ticket colour (Contractors, Moca, Parking) and on full tickets use Full Brick on sunk grey.
- **Do** show the count of places left as the largest element, in Barlow Condensed 800 with tabular numerals.
- **Do** keep focus visible: a 3px ink outline offset 2px on light surfaces, a Parking Yellow outline on the ink rail and sign-in, and the orange halo on fields.
- **Do** keep tap targets at 40px or more on the rail and 44px for buttons.
- **Do** isolate Cancel from Take: Cancel lives only in your own ticket rows.
- **Do** strip motion entirely under reduced motion.

### Don't:
- **Don't** draw a generic calendar grid of coloured dots or chips for availability.
- **Don't** put white text on a ticket colour.
- **Don't** keep a ticket coloured once it is full.
- **Don't** shadow anything at rest.
- **Don't** let a phone roll row end with a single orphan stub.
- **Don't** rely on colour alone: every ticket carries its number, count, name or space label.
