# Reader-first navigation redesign

## Intent
1,633 approved entries across 8 books (May 2018 – Dec 2022). The app was built as a
digitisation tool; now the job is reading and looking things up. Current UI makes both hard:
six top-level tabs (four are admin), a dense home page, newest-first order, entry prev/next
that ignores context and runs backwards.

## Goals
- Read straight through, chronologically, without clicking into each entry.
- Find things fast (text, person, place, topic, mood, year, book) and continue reading from a hit.
- Always know where you are (book, month, position).

## Non-goals / anti-goals
- No charts, emoji, coloured tag chips, or decorative design. Plain, typographic.
- No DB schema changes. No changes to upload/worker/review pipeline.

## Approaches considered
1. **Reader-first with three views (chosen):** Les (continuous reader + contents), Søk, Oversikt. Admin in a ⚙ menu.
2. Polish the current browse page (fewer filters, chronological): keeps the cramped control-panel layout.
3. Book-only paged reader: good for reading, bad for lookup.

## Design
- **Top bar:** Les · Søk · Oversikt, ⚙ menu (Last opp, Gjennomgå (with count), Bøker, Innstillinger).
- **Les (`/`):** left contents (books → months with counts, current highlighted); main column shows
  entries in full, oldest first, continuous scroll loading in both directions. URL `?at=<entryId>`
  or `?month=YYYY-MM`; last position saved in localStorage. Undated entries come at the end of
  their book. Each entry: date heading, serif text, link to entry page ("Side / rediger").
- **Søk (`/search`):** one search box + select dropdowns (bok, år, person, sted, tema, stemning).
  Results: date, book, snippet with matches highlighted. Click → reader at that entry.
- **Oversikt (`/explore`):** year × month grid of counts (click → reader at month); plain lists of
  people, places, topics with counts (click → Søk filtered); book list (click → reader at book start).
- **Entry page:** header `Bok 3 · juni 2019 · 12 av 139` with ← → (chronological, arrow keys).
  Text and scan side by side. Edit unchanged. "Slå sammen med neste" replaces multi-select merge.
- **Look:** serif for diary text, system sans for UI, neutral greys, one accent, follows system light/dark.

## Ordering
Canonical reading order everywhere: book (by earliest date), then date asc nulls last, then
createdAt asc. Prev/next and reader paging use this order.

## Left to the builder
API shape for ordered windows, component split, exact spacing.
