# Visual redesign, stage 3 (fretboard) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the shared fretboard look like a guitar neck: strings that thicken from string 1 to string 6 with wound bass strings, a solid nut, the octave frets (12 and 24) emphasized, larger dots with a short pop-in, and enough room below the board that no dot or ring touches the fret numbers.

**Architecture:** Structure changes (classes, per-string stroke width, radii, paddings) live in `src/ui/Fretboard.tsx` and are tested through the rendered SVG; the look (colors, nut, octave emphasis, animation) lives in `src/app/styles.css`. Fret spacing in `src/ui/geometry.ts` is already the real twelfth-root-of-two rule and does not change.

**Tech Stack:** Vite + React 19 + TypeScript + Vitest (jsdom) + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-14-visual-redesign-design.md` (stage 3). Visual reference: `design/mockup-v1.html` (the fretboard drawing in "Reconocer tríadas").

## Global Constraints

- STRING 1 IS ALWAYS THE THINNEST (high E) and string 6 the thickest. Core string index 0 is the lowest string (string 6).
- Keep the lightning-bolt markers (singles at 3, 5, 7, 9, 15, 17, 19, 21; doubles at 12 and 24) and every existing class the tests and other components use: `.fretboard`, `.nut`, `.fret-line`, `.string-line`, `.inlay`, `.fret-number`, `.note-dot`, `.note-ring`, `.ghost-dot`, `.shape-outline`, `.shape-tag`, `.open-mark`, `.hit`.
- No `<defs>`/`id` in the SVG (several fretboards can be on one page); no new runtime dependencies.
- Animations ≤ 400 ms with `--ease`; the global reduced-motion rule turns them off.
- Practice tabs must not give answers away: the pop-in animates every dot the same way (no role-specific motion).
- Code, comments, test titles, commits in English; conventional commits; no AI attribution. Strict TDD. Every task ends with `npm test`, `npx tsc --noEmit`, `npm run build` green.

## Review Focus

1. A marked dot on string 6 at any fret (ring included) stays clear of the fret numbers — Task 1 test `keeps the lowest ring clear of the fret numbers` (ring bottom + 4 < number top, using the rendered coordinates).
2. The open-string column and the muted "×" still fit left of the nut with the wider nut — Task 1 test `keeps open marks left of the nut`.
3. Shape tags (Tríadas tab) still sit above the highest string with the larger dots — the existing tag tests stay green.
4. Click targets are unchanged in size and position — the existing hit-target tests stay green.
5. 24 frets: the octave emphasis applies to 12 and 24 only — Task 1 test `emphasizes only the octave frets`.

---

### Task 1: Fretboard structure

**Files:**
- Modify: `src/ui/Fretboard.tsx`, `src/ui/Fretboard.test.tsx`

**Interfaces:**
- Produces (rendered SVG contract used by Task 2's CSS):
  - Each `line.string-line` gets `data-string` = guitarist number (1..6) and an inline `stroke-width` attribute: `1 + (6 - n) * 0.45` for string `n`, so string 1 = 1 and string 6 = 3.25; strings 4, 5 and 6 also get the class `wound`.
  - Fret lines at frets 12 and 24 get the extra class `octave`; their `text.fret-number` gets `octave` too.
  - `DOT_RADIUS` 12 → 14 (`RING_RADIUS` stays `DOT_RADIUS + 2`).
  - Fret numbers sit at `BOARD_HEIGHT + RING_RADIUS + 18`; `PAD_BOTTOM` grows so the numbers stay inside the viewBox (keep the existing viewBox test green).

- [ ] **Step 1: Write the failing tests:** `thickens the strings from string 1 to string 6` (stroke widths strictly increase from `data-string="1"` to `"6"`, string 1 is 1 and string 6 is 3.25); `marks strings 4 to 6 as wound`; `emphasizes only the octave frets` (12 frets: only fret 12; 24 frets: 12 and 24); `draws larger dots` (r = 14, ring r = 16); `keeps the lowest ring clear of the fret numbers`; `keeps open marks left of the nut`.
- [ ] **Step 2: Run** `npx vitest run src/ui/Fretboard.test.tsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — green (other components' fretboard tests included).
- [ ] **Step 5: Commit** `feat: give the fretboard graded strings, octave frets and larger dots`.

### Task 2: Fretboard look, docs

**Files:**
- Modify: `src/app/styles.css`, `src/app/styles.test.ts`
- Modify: `CHANGELOG.md` (Unreleased), `docs/superpowers/STATUS.md` (where we stopped), `README.md` if it describes the fretboard look

**Interfaces:**
- Consumes: the classes and attributes from Task 1.

Look (values from the mockup): board background a slightly lighter surface than the panel; `.nut` ivory `#e8e2d0`, stroke-width 6; `.string-line` plain strings `#c9d2e0`, `.string-line.wound` bronze `#b8a98a` (stroke width comes from the attribute, so the CSS must not set `stroke-width` on `.string-line`); `.fret-line.octave` lighter and thicker (`#8d9ab0`, 3); `.fret-number.octave` bold and lighter; `.note-dot` runs a `dot-pop` keyframe (scale 0 → 1, opacity 0 → 1, 0.3 s, `--ease`, `transform-box: fill-box; transform-origin: center`); dot text size grows with the radius.

- [ ] **Step 1: Write the failing tests** in `styles.test.ts`: `styles the wound strings and the octave frets` (rules for `.string-line.wound`, `.fret-line.octave`, `.fret-number.octave`); `does not override the string width` (no `stroke-width` inside the `.fretboard .string-line` rule); `pops the dots in` (`@keyframes dot-pop` exists and `.note-dot` uses it with a duration ≤ 0.4s).
- [ ] **Step 2: Run** `npx vitest run src/app/styles.test.ts` — FAIL.
- [ ] **Step 3: Implement**; update CHANGELOG Unreleased ("Fretboard: graded and wound strings, ivory nut, octave frets emphasized, larger dots with a pop-in") and STATUS (stages 1 and 2 merged into local main, not pushed; stage 3 done on `feat/redesign-fretboard`, not merged).
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — green. The controller checks Notas y escalas, Tríadas, Reconocer tríadas and Detector de acordes in the browser at 1280×800 and 900×600.
- [ ] **Step 5: Commit** `feat: give the fretboard a guitar-neck look`.

## Progress log

2026-11-14, executed subagent-driven on `feat/redesign-fretboard` (base `d634b44`):

- Task 1 (`cb3fd14`): graded string widths with `data-string`, `wound` on strings 4–6, `octave` on frets 12/24, larger dots, more room below the board. Review approved.
- Task 2 (`fa64817`): guitar-neck look (ivory nut, plain/wound colors, octave emphasis, board background, dot pop-in), CHANGELOG and STATUS. Review approved.
- Final whole-branch review (Opus): with fixes. Fix wave `581471d`: dots r 13 (the mockup's size) with the ring hugging the dot (r 14, stroke 2) so rings on adjacent strings touch but never cross; Tríadas shape band 34 wide; clearance test reads the number baseline; tag halo uses `--panel-2`. Re-review clean. 53 files / 1245 tests, tsc clean, build OK.
- Controller browser measurements: string widths 3.25 → 1 (string 6 → 1); lowest dot clear of the fret numbers; adjacent rings in a Marcar tríadas reveal touch with a 0 px gap; no horizontal scroll at 900 px in the four tabs with a fretboard. No screenshots: the app window was minimized.

Rulings:
- The plan's width formula `1 + (6 - n) * 0.45` was a plan defect; `1 + (n - 1) * 0.45` matches "string 1 = 1, string 6 = 3.25".
- Dot radius 13 instead of the planned 14, ring radius 14 with stroke 2 (rings must not cross).
- Ghost dots do not pop in (they are context, not new notes).

Deferred minors: ring stroke 2 and dot radius 13 are repeated as literals in two tests; the dot-pop test does not pin `transform-box`/`transform-origin`.
