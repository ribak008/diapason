# Visual redesign: design

Date: 2026-11-14. Status: approved by the owner on 2026-11-14 (including the sidebar names "Tonalidad" and "Marcar tríadas").

Reference mockup: `design/mockup-v1.html` (approved by the owner on 2026-11-14 as the visual direction). Serve it with `npm run dev` and open `/design/mockup-v1.html`; opened as a plain file its script does not run in the built-in browser.

## Intent and why

Diappason grew to nine tabs built at different times. A visual audit on 2026-11-14 found that the app works but does not *feel* good:

1. Navigation: nine tab buttons wrap over two or three rows and look like every other button.
2. No button hierarchy: "Comprobar", answer options and "Siguiente" weigh the same; "Reiniciar" has a one-off grey style.
3. The four practice tabs (Práctica, Reconocer tríadas, Intervalos, Conducción de voces) each use a different layout; Intervalos looks empty.
4. Right and wrong answers are plain text lines.
5. The fretboard looks flat: no nut, all strings equally thin, fret 12 not emphasized, small dots; in Reconocer tríadas a dot on string 6 sits on the board edge over the fret numbers.
6. The global "Etiquetas" and "Trastes" controls move around from tab to tab.

The owner wants the app to be a good visual experience. This change gives it one visual system, applied in stages that each leave the app working.

## Goals

- **Stage 1, foundation.**
  - Design tokens on `:root`: the current palette kept and extended with surface levels, success/error colors, a radius scale and one easing curve.
  - The Inter font bundled with the app as local files (no network at runtime; the desktop app works offline).
  - Three button styles used everywhere: primary (filled accent, one per screen), secondary (outlined) and ghost (text only). Answer and filter options become pills with a clear selected state.
  - A left sidebar replaces the tab row: brand at the top, two groups "Explorar" (Notas y escalas, Tonalidad, Tríadas, Constructor de acordes, Detector de acordes) and "Practicar" (Práctica, Reconocer tríadas, Intervalos, Conducción de voces), each with a small icon. "Etiquetas" and "Trastes" move to the bottom of the sidebar as segmented controls and keep applying to the tabs they apply to today.
- **Stage 2, practice screens.** The four practice tabs share one layout: page header (title + score), a prompt card, the fretboard (when the tab has one), answer options, an action row (primary "Comprobar", secondary "Siguiente", ghost "Reiniciar") and a feedback banner.
  - Feedback banner: green with a check icon when right, red with a cross when wrong, a short entry animation and a small shake on a wrong answer; it keeps today's texts.
  - Pills show the result after checking: the chosen wrong option in red, the right one in green.
  - Score as a progress ring plus "N de M" and a streak counter (session only, like today's score).
  - Keyboard shortcuts in Reconocer tríadas: 1–5 type, Q W E inversion, Enter check, → next, Space replay. Other practice tabs get Enter and → where they apply.
- **Stage 3, fretboard.** Visual upgrade of the shared `Fretboard` component: a drawn nut, strings that thicken from string 1 (thinnest) to string 6, fret 12 line and number emphasized, the lightning-bolt markers kept, larger dots with a short pop-in animation, and enough bottom padding that no dot overlaps the fret numbers.

## Non-goals

- The "Inicio" screen from the mockup (daily session, streak, weakest areas). It needs saved progress (B.4); without it it would only show invented data. It comes after B.4.
- New features or changes to music logic, generators or answer checking.
- A light theme.
- Changing the fret spacing: `src/ui/geometry.ts` already uses the real twelfth-root-of-two spacing.

## Anti-goals

- No text, label or behavior covered by today's tests may change meaning; the Spanish UI copy stays (the guard test `src/app/spanish.test.tsx` keeps passing).
- Animations must never hide or delay information: they are short (≤ 400 ms) and are turned off under `prefers-reduced-motion`.
- The practice tabs must not give answers away: the redesign keeps today's rule that dots carry no labels and no root color before checking.

## Constraints

- Stack and conventions as in the rest of the app: Vite + React + TypeScript + Vitest, strict TDD, UI in neutral Spanish with tú, code and docs in English, string 1 is always the thinnest.
- Accessibility kept: the sidebar keeps tab semantics (`role="tablist"` with `aria-orientation="vertical"`, `role="tab"`, `aria-selected`) so keyboard use and the existing tests that find tabs by role and name keep working; visible focus rings on every control.
- Window: the desktop window is 1280×800 with a 900×600 minimum; the layout must work at 900 px wide (the sidebar may collapse to icons below ~1000 px).
- The Tauri CSP must still pass; the font is served from the app's own assets.
- Each stage is its own work unit and ends with all tests, `tsc` and the build green.

## Approaches

1. **Tokens and shared components first, then screens** (chosen). Stage 1 sets the language every later screen uses; stages 2 and 3 then only compose. Changes stay reviewable and each stage is usable.
2. **Redesign one screen end to end, then spread.** Shows the result sooner, but the shared pieces would be built twice and the tabs would look mixed for longer.
3. **A UI library (for example a component kit).** Fewer hand-made styles, but a heavy new dependency for a small personal app, and its look would fight the mockup.

## Builder's calls (owner may correct)

- Font: Inter from the `@fontsource/inter` package (regular to bold weights), imported once in the app entry.
- Icons: small inline SVGs written in the repo (as in the mockup), no icon library.
- The sidebar labels shorten "Explorador de tonalidad" to "Tonalidad" and the Práctica entry is shown as "Marcar tríadas"; the accessible tab names change to match, and the tests are updated with them. If the owner prefers the old names, keep them.
- Streak resets to 0 on a wrong answer and is not saved.

## Left to the builder

- Exact token values beyond the current palette, spacing and type scale.
- How the sidebar collapses below ~1000 px.
- How each practice tab maps its existing pieces onto the shared layout.

## Owner rulings

1. Stage order (2026-11-14): foundation → practice screens → fretboard.
