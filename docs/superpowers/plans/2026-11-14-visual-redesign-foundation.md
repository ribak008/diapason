# Visual redesign, stage 1 (foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Diappason one visual language: design tokens, a bundled Inter font, a three-level button hierarchy with pills, segmented controls, and a grouped left sidebar that replaces the tab row and holds the global "Etiquetas" and "Trastes" settings.

**Architecture:** Tokens live on `:root` in `src/app/styles.css`. Two small presentational components (`Button`/`Pill` and `Segmented`) carry the new styles so screens only compose them. A new `Sidebar` component owns navigation and the global settings; `App` keeps all state and switches to a two-column shell. No music logic changes.

**Tech Stack:** Vite + React 19 + TypeScript + Vitest (jsdom tests opt in with a docblock) + Testing Library; Tauri 2 desktop shell; new dependency `@fontsource/inter`.

**Spec:** `docs/superpowers/specs/2026-11-14-visual-redesign-design.md` (stage 1 only). Visual reference: `design/mockup-v1.html` (serve with `npm run dev`, open `/design/mockup-v1.html`).

## Global Constraints

- UI copy in neutral Spanish with tú; code, identifiers, comments, test titles, commits and docs in English; no AI attribution in commits; conventional commits.
- Strict TDD: every behavior change starts with a failing test.
- Keep the existing palette values (`--bg #0f1420`, `--panel #18202f`, `--text #e8edf5`, `--muted #9aa8bd`, `--line #3a4760`, `--accent #4cc2ff`, `--gold #ffd24a`, `--root #ffb347`, `--dot #8ee0a1`, `--mark #ff6fb5`) and their names; only add tokens.
- Sidebar names, exactly: groups "Explorar" (Notas y escalas, Tonalidad, Tríadas, Constructor de acordes, Detector de acordes) and "Practicar" (Marcar tríadas, Reconocer tríadas, Intervalos, Conducción de voces). "Tonalidad" replaces "Explorador de tonalidad" and "Marcar tríadas" replaces "Práctica" (owner-approved).
- The sidebar keeps tab semantics: `role="tablist"` with `aria-orientation="vertical"`, items `role="tab"` with `aria-selected`.
- Animations ≤ 400 ms and disabled under `@media (prefers-reduced-motion: reduce)`.
- No runtime network: the font comes from `@fontsource/inter`; nothing may reference `fonts.googleapis.com`. The Tauri CSP (`default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'`) stays unchanged.
- Window: 1280×800 default, 900×600 minimum; at widths below 1000 px the sidebar collapses to icons only, with the names kept as accessible names.
- Every task ends with `npm test`, `npx tsc --noEmit` and `npm run build` green; the Spanish guard test `src/app/spanish.test.tsx` keeps passing.

## Review Focus

1. A tab without labels or frets (Detector de acordes uses only Trastes; Intervalos uses neither) must not show a setting that does nothing — Task 4 test `shows only the settings the current tab uses`.
2. Per-tab state survives navigating through the new sidebar (recognition score, voice-leading score, chord voicing) — existing App tests keep passing with the renamed tabs; Task 4 re-runs them.
3. The collapsed sidebar (below 1000 px) still exposes every tab by its name to keyboard and screen readers — Task 4 test `keeps every tab name accessible when collapsed` (asserts names come from `aria-label`, not only visible text).
4. The app works offline: no stylesheet or entry file references a remote font — Task 1 test `bundles the font locally`.
5. Every new control shows a focus ring and the reduced-motion rule exists — Task 1 test `defines focus and reduced-motion rules`.

---

### Task 1: Tokens, bundled font and motion rules

**Files:**
- Modify: `package.json` (add dependency `@fontsource/inter`)
- Modify: `src/main.tsx` (import weights 400, 500, 600, 700)
- Modify: `src/app/styles.css` (tokens, body font, focus and reduced-motion rules)
- Create: `src/app/styles.test.ts`

**Interfaces:**
- Produces: CSS custom properties used by every later task: `--panel-2`, `--raised`, `--faint`, `--accent-soft`, `--ok`, `--ok-soft`, `--bad`, `--bad-soft`, `--radius-s` (8px), `--radius-m` (12px), `--radius-l` (16px), `--ease` (`cubic-bezier(0.2, 0.8, 0.2, 1)`), `--font` (`'Inter', system-ui, 'Segoe UI', sans-serif`). Values for the colors: take them from `design/mockup-v1.html`.

- [ ] **Step 1: Write the failing tests** in `src/app/styles.test.ts` (node environment, import files with `?raw` like `src/app/desktop.test.ts` does):
  - `defines the redesign tokens`: `styles.css` contains each token name above.
  - `keeps the existing palette`: contains `--bg: #0f1420` and the other nine values from Global Constraints.
  - `bundles the font locally`: `src/main.tsx` contains `@fontsource/inter/400.css` and `@fontsource/inter/700.css`; neither `styles.css`, `main.tsx` nor `index.html` contains `fonts.googleapis.com`.
  - `defines focus and reduced-motion rules`: `styles.css` contains `:focus-visible` and `@media (prefers-reduced-motion: reduce)`.
- [ ] **Step 2: Run** `npx vitest run src/app/styles.test.ts` — expected: FAIL on the missing tokens and imports.
- [ ] **Step 3: Implement.** `npm install @fontsource/inter`; add the four imports at the top of `src/main.tsx`; add the tokens, set `body { font-family: var(--font) }`, extend the focus rule to all interactive elements, and add a reduced-motion block that sets `animation-duration` and `transition-duration` to `0.01ms` on `*`.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — expected: all green; the build output contains `.woff2` files.
- [ ] **Step 5: Commit** `feat: add design tokens and bundle the Inter font`.

### Task 2: Button and Pill components

**Files:**
- Create: `src/ui/Button.tsx`, `src/ui/Button.test.tsx`
- Modify: `src/app/styles.css` (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.pill`, `.pill[aria-pressed='true']`, look as in the mockup)
- Modify: `src/ui/PracticePanel.tsx`, `src/ui/TriadRecognition.tsx`, `src/ui/VoiceLeadingPanel.tsx`, `src/ui/IntervalPractice.tsx`, `src/ui/ChordPanel.tsx` and the components that render `aria-pressed` toggle buttons (find them with `grep -rn "aria-pressed" src/ui`)
- Test: the existing test file of each modified component

**Interfaces:**
- Produces:
  - `type ButtonVariant = 'primary' | 'secondary' | 'ghost'`
  - `function Button(props: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }): JSX.Element` — renders `<button type="button" className="btn btn-<variant> …">`, default variant `secondary`, merges any extra `className`.
  - `function Pill(props: ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean }): JSX.Element` — renders `<button type="button" className="pill" aria-pressed={pressed}>`.

- [ ] **Step 1: Write the failing tests** in `src/ui/Button.test.tsx`: `defaults to a secondary button`, `applies the variant class`, `keeps an extra className`, `Pill reflects pressed in aria-pressed`. In each practice component test add one assertion: "Comprobar" has class `btn-primary` (Práctica, Reconocer tríadas, Conducción de voces), "Reiniciar" has class `btn-ghost` (Reconocer tríadas), and the answer buttons in Reconocer tríadas have class `pill`.
- [ ] **Step 2: Run** the touched test files — expected: FAIL (no `Button` module, missing classes).
- [ ] **Step 3: Implement** `Button` and `Pill`, add their CSS, then replace raw `<button>`s: "Comprobar" → `primary`; "Reiniciar" → `ghost`; other actions (Siguiente, Mostrar respuesta, Repetir, Escuchar de nuevo, Limpiar…) → `secondary`; option toggles with `aria-pressed` → `Pill`. Remove the one-off grey "Reiniciar" style from `styles.css`.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — expected: green.
- [ ] **Step 5: Commit** `feat: add a button hierarchy and answer pills`.

### Task 3: Segmented control for Etiquetas and Trastes

**Files:**
- Create: `src/ui/Segmented.tsx`, `src/ui/Segmented.test.tsx`
- Modify: `src/ui/Controls.tsx` (`LabelModeControl` and `FretCountControl` render `Segmented`; `TheoryControls` no longer renders `LabelModeControl`)
- Modify: `src/ui/Controls.test.tsx`, `src/app/App.test.tsx`, `src/app/spanish.test.tsx` (replace `fireEvent.change` on the selects with clicks on radios)
- Modify: `src/app/styles.css` (`.segmented`, as in the mockup)

**Interfaces:**
- Produces:
  - `interface SegmentedOption<T extends string> { value: T; label: string }`
  - `function Segmented<T extends string>(props: { label: string; options: readonly SegmentedOption<T>[]; value: T; onChange: (value: T) => void }): JSX.Element` — a `div role="radiogroup" aria-label={label}` with one `button role="radio" aria-checked` per option; ←/→ move the selection.
  - `LabelModeControl` and `FretCountControl` keep their props; their labels stay "Etiquetas" (options "Nombres de notas", "Grados de la escala", "Intervalos") and "Trastes" (options "12", "24").

- [ ] **Step 1: Write the failing tests** in `src/ui/Segmented.test.tsx`: `renders a labelled radiogroup`, `marks the current value as checked`, `calls onChange with the clicked value`, `moves with arrow keys`. Update `Controls.test.tsx` to find `getByRole('radiogroup', { name: 'Etiquetas' })` and its three radios by name, and add `TheoryControls no longer renders Etiquetas`.
- [ ] **Step 2: Run** those files — expected: FAIL.
- [ ] **Step 3: Implement** `Segmented` and switch both controls to it. In `App.tsx` render `LabelModeControl` for the "notes" tab too (it was inside `TheoryControls`), so every tab keeps the same controls as before this task. Update the `App` and Spanish guard tests from select changes to radio clicks without changing what they assert.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — expected: green.
- [ ] **Step 5: Commit** `feat: use segmented controls for labels and fret count`.

### Task 4: Grouped sidebar and app shell

**Files:**
- Create: `src/app/Sidebar.tsx`, `src/app/Sidebar.test.tsx`, `src/app/navIcons.tsx`
- Modify: `src/app/App.tsx` (export `type Tab`; render `.shell` with `Sidebar` + `main`; remove the tab row and the top `.controls` block for Etiquetas/Trastes; keep `TheoryControls` in the Notas y escalas page)
- Modify: `src/app/App.test.tsx`, `src/app/spanish.test.tsx` (tab names "Tonalidad" and "Marcar tríadas")
- Modify: `src/app/styles.css` (`.shell`, `.sidebar`, `.nav-item`, `.group-label`, collapsed layout under `@media (max-width: 999px)`)
- Modify: `README.md`, `CHANGELOG.md` (Unreleased section), `docs/superpowers/STATUS.md` (where we stopped)

**Interfaces:**
- Consumes: `LabelModeControl`, `FretCountControl` (Task 3); tokens (Task 1).
- Produces:
  - `export type Tab = 'notes' | 'chords' | 'key' | 'practice' | 'recognition' | 'triads' | 'builder' | 'intervals' | 'voices'` (in `App.tsx`, unchanged values)
  - `export const NAV_GROUPS: readonly { label: 'Explorar' | 'Practicar'; items: readonly { tab: Tab; name: string }[] }[]` in `Sidebar.tsx`, in the order of Global Constraints.
  - `export function usesLabels(tab: Tab): boolean` (true for notes, key, practice, recognition, triads, builder, voices) and `export function usesFrets(tab: Tab): boolean` (false only for intervals).
  - `function Sidebar(props: { tab: Tab; onTabChange: (tab: Tab) => void; labelMode: DisplayMode; onLabelModeChange: (m: DisplayMode) => void; fretCount: 12 | 24; onFretCountChange: (n: 12 | 24) => void }): JSX.Element`
  - `navIcons.tsx`: `export const NAV_ICONS: Record<Tab, JSX.Element>`, small inline SVGs with `aria-hidden="true"` (copy the paths from the mockup).

- [ ] **Step 1: Write the failing tests** in `src/app/Sidebar.test.tsx`:
  - `groups the tabs under Explorar and Practicar` — the two group labels and the nine tab names in order.
  - `is a vertical tablist` — `getByRole('tablist')` has `aria-orientation="vertical"`; the current tab has `aria-selected="true"`.
  - `calls onTabChange with the clicked tab`.
  - `shows only the settings the current tab uses` — for `chords`: Trastes yes, Etiquetas no; for `intervals`: neither; for `recognition`: both.
  - `keeps every tab name accessible when collapsed` — each tab has `aria-label` equal to its name.
  - In `App.test.tsx`, rename "Explorador de tonalidad" → "Tonalidad" and "Práctica" → "Marcar tríadas", and add `renders the sidebar instead of the tab row` (no element with class `tabs`).
- [ ] **Step 2: Run** `npx vitest run src/app` — expected: FAIL.
- [ ] **Step 3: Implement** `Sidebar`, `NAV_GROUPS`, `usesLabels`, `usesFrets` and `NAV_ICONS`; restructure `App` into the shell. Collapsed layout below 1000 px: sidebar width ~64 px, names visually hidden (not `display: none`), group labels hidden, settings stacked.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — expected: green. Then check the app in the built-in browser with `preview_start` (`diappason-dev`) at 1280×800 and at 900×600: every tab opens, no horizontal scroll, the focus ring is visible when tabbing through the sidebar.
- [ ] **Step 5: Update docs**: README (navigation and new tab names), CHANGELOG Unreleased ("Sidebar navigation, button hierarchy, Inter font"), STATUS "Where we stopped".
- [ ] **Step 6: Commit** `feat: replace the tab row with a grouped sidebar`.

## Progress log

2026-11-14, executed subagent-driven on `feat/visual-redesign` (base `41e2046`):

- Task 1 (`1502305`, `eae4924`): tokens, Inter bundled, focus and reduced-motion rules. Review approved.
- Task 2 (`b783ca8`): `Button`/`Pill`, practice buttons converted, scoped button CSS removed. Review approved.
- Task 3 (`6aa1f4b`, `4f27150`): `Segmented` radiogroup for Etiquetas/Trastes; fix round restored the visible captions.
- Task 4 (`ee8a6ef`, `a876c05`): grouped sidebar and shell, docs. A controller browser check at 900x600 found the 64 px icon-only collapse unreadable; fixed by the ruling below.
- Final whole-branch review (Opus): ready with fixes; fix wave `473a381` (voice-leading result lines stacked again, nav labelled "Navegación", redundant tab aria-labels dropped, CHANGELOG fret-order line). Re-review clean. 49 files / 1154 tests, tsc clean, build OK.

Rulings:
- `JSX.Element` in the plan means React 19's `React.JSX.Element`.
- `vite.config.ts` gets `test.css.include` for `styles.css`, because Vitest blanks `.css?raw` otherwise.
- Font imports use the latin subset (`@fontsource/inter/latin-<weight>.css`): 4 woff2 files instead of 28.
- `Pill` excludes the circle-of-fifths keys (a drawn diagram).
- Below 1000 px the sidebar narrows to 180 px and keeps names legible, instead of collapsing to 64 px icons (the spec says "may collapse"); it fits 600 px height.
- No "Inicio" item in stage 1.

Deferred minors (left for stage 2 or later): no Up/Down arrow navigation on the vertical tablist; group labels hidden from assistive tech; the only `h1` sits in the sidebar; `#06121c` hardcoded in `.btn-primary`; duplicated `MODE_LABELS`/`choose` test helper; `Segmented` focus asserted only for ArrowRight and no Home/End; type-only circular import of `Tab`; KeyExplorer chips now use the accent color instead of `--root` (checked in the browser, looks right).
