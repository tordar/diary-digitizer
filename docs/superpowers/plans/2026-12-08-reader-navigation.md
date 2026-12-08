# Reader-first Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the control-panel UI with three reading views (Les, Søk, Oversikt) and context-aware entry navigation.

**Architecture:** One server-side "reading order" (book by earliest date → date asc nulls last → createdAt asc) computed in SQL and shared by the reader window API, the contents API and entry prev/next. UI pages are client components fetching these APIs, as today.

**Tech Stack:** Next 16 app router, React 19, Prisma 7 / Postgres, Tailwind 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-reader-navigation-design.md`

## Global Constraints
- No schema changes; no changes to upload/worker/review pipeline.
- No charts, emoji or coloured chips in reading views. Serif for diary text, sans for UI, neutral greys + one accent, follows system light/dark.
- UI copy in Norwegian (bokmål), matching existing app.

## Review Focus
- Undated entries: must appear at the end of their book in reader and prev/next, never vanish.
- `?at=` with an unknown id: reader falls back to the start, no crash.
- Search with no query and no filters: shows nothing-yet state, not all 1,633.
- Search query with regex characters (`(`, `*`): highlight must not throw.
- First/last entry: prev/next disabled, no wraparound.

---

### Task 1: Reading order + window helpers
**Files:** Create `src/lib/reading-order.ts`, Test `tests/lib/reading-order.test.ts`
**Produces:**
- `type OrderedEntry = { id: string; bookId: string; bookName: string; date: string | null }`
- `getReadingOrder(): Promise<OrderedEntry[]>` (raw SQL, approved only)
- `sliceWindow<T>(list: T[], index: number, before: number, after: number): { items: T[]; start: number }` (clamped)
- `highlightParts(text: string, q: string): { text: string; match: boolean }[]` (case-insensitive, escapes regex)
- [ ] Tests: sliceWindow clamps at 0 and at end; highlightParts splits "Hei hei" on "hei" into 2 matches; q `"(a"` does not throw.
- [ ] Implement, run `npx vitest run tests/lib/reading-order.test.ts` → PASS.

### Task 2: APIs
**Files:** Create `src/app/api/read/route.ts`, `src/app/api/toc/route.ts`, `src/app/api/entries/[id]/position/route.ts`; modify `src/app/api/entries/route.ts` (accept `sort=asc`).
- `/api/read?at=<id>|month=YYYY-MM|book=<id>&before=N&after=N` → `{ entries: FullEntry[], start: number, total: number }` where FullEntry = id, title, date, book{id,name}, text, pageCount.
- `/api/toc` → `{ books: { id, name, count, firstId, months: { key: 'YYYY-MM' | 'none', count, firstId }[] }[] }`.
- `/api/entries/[id]/position` → `{ prev, next, indexInBook, bookCount, bookName }`.
- [ ] Verify with curl: toc returns 8 books summing to 1633; read window around a known id contains it.

### Task 3: Shell + Les
**Files:** Modify `src/app/layout.tsx`, `src/components/Nav.tsx`, `src/app/globals.css`, `src/app/page.tsx`; create `src/components/Contents.tsx`.
- Nav: Les · Søk · Oversikt + ⚙ dropdown (admin links, review count).
- Reader: contents left (sticky, scrolls to active), entries column, load more above/below via IntersectionObserver, active entry tracked → URL `?at=` (replaceState) + localStorage `dagbok:at`.
- [ ] Verify in browser: scrolling loads more both ways; clicking a month jumps there; reload restores position.

### Task 4: Søk
**Files:** Create `src/app/search/page.tsx`.
- Search input + selects (book, year, person, place, topic, mood) from `/api/explore` + `/api/books`; results via `/api/entries?sort=asc`; snippet with highlightParts; click → `/?at=<id>`.
- [ ] Verify: query "Oslo" shows highlighted results; clicking opens reader at that entry.

### Task 5: Oversikt
**Files:** Rewrite `src/app/explore/page.tsx`.
- Year × month table of counts (→ `/?month=`), books list (→ `/?book=`), people / places / topics lists (→ `/search?person=` etc.).
- [ ] Verify links land correctly.

### Task 6: Entry page
**Files:** Modify `src/app/entries/[id]/page.tsx`, `src/components/ImageViewer.tsx` (neutral styling).
- Header breadcrumb `Bok 3 · juni 2019 · 12 av 139`, ← → from position API, arrow keys (ignored while editing), "Tilbake til lesing" → `/?at=<id>`, "Slå sammen med neste" in edit mode via `/api/entries/merge`.
- [ ] Verify: next goes forward in time; merge works on a test copy? (no — confirm button with `confirm()`).

### Task 7: Clean-up + checks
- Remove now-unused imports; leave old components on disk (uncommitted user work).
- [ ] `npx tsc --noEmit`, `npx vitest run`, `npx eslint src` clean.
