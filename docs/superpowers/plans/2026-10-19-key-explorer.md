# Key Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third tab, "Key explorer": a clickable circle of fifths (24 keys), an info panel (signature, relative, IV, V) and the key's seven notes on the existing fretboard.

**Architecture:** A pure `src/core/keys.ts` models the 24 keys on top of the existing scale spelling. UI helpers (`circleLayout`, `keyText`), a `CircleOfFifths` SVG component and a `KeyExplorer` composition sit in `src/ui`. `highlights` gains support for a spelled root string and the label selector is extracted so the new tab can reuse both. `App` gets the third tab.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-key-explorer-design.md` (parent: `2026-10-19-diapason-design.md`)

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root.
- All code, identifiers, comments, UI copy and test names in **English**. UI copy neutral and professional.
- Strict TDD: write the failing test, run it and see it fail for the expected reason, then implement, then see it pass. Test command: `npx vitest run`.
- `src/core` stays pure: no React, no DOM, no Tauri imports, no mutable module state.
- Tests that need the DOM start with the docblock `// @vitest-environment jsdom` (the default environment is `node`) and call `afterEach(cleanup)`.
- No external fonts, CDNs or network calls. Native or properly roled elements with keyboard access (Enter and Space).
- Key spelling is fixed by the spec table (section 4): major tonics `C G D A E B F# Db Ab Eb Bb F`, relative minor tonics `A E B F# C# G# D# Bb F C G D`, circle position 0 = C, clockwise, each step a perfect fifth up. Minor keys are natural minor.
- Baseline (verified 2026-10-19): `npx vitest run` -> 13 files, 210 tests pass; `npx tsc --noEmit` exit 0; `npm run build` ok.
- Git: work only on branch `feat/key-explorer`; never commit to `main`. **Every task ends with exactly one commit** in its final "Commit" step, with a conventional-commit subject, staging only the files that task lists. Never push (the controller pushes). Never add Co-Authored-By or AI attribution anywhere.
- Implementers do not edit this plan or its Progress log; the controller does. Do not use Engram.

## Review Focus

Failure modes the spec implies but a first draft of tests would miss. Each has a test in the task that owns the code.

1. Keys whose spelling is not the default: `D#` minor must list `D# E# F# G# A# B C#` (not `Eb` minor), `F#` major must contain `E#`, `Bb` minor must contain `Gb`. (Tasks 1, 3 and 4)
2. The three enharmonic positions (5, 6, 7) in both modes: primary spelling for notes, `alternateName` for display only. (Task 1)
3. Keyboard operation of the circle: Enter and Space select, `aria-pressed` follows the selection. (Task 2)
4. Switching tabs keeps the explorer selection, and the label mode is shared with the Notes & scales tab. (Task 4)
5. Circle geometry: position 0 at the top, clockwise, so a wrong rotation or direction cannot slip through. (Task 2)

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/core/keys.ts` | create | 24-key model: tonic, signature, notes, relative, IV, V |
| `src/core/keys.test.ts` | create | table tests for all 24 keys |
| `src/ui/circleLayout.ts` | create | pure geometry: position -> point on a ring |
| `src/ui/circleLayout.test.ts` | create | rotation and direction tests |
| `src/ui/keyText.ts` | create | signature wording |
| `src/ui/keyText.test.ts` | create | wording tests |
| `src/ui/CircleOfFifths.tsx` | create | 24 accessible SVG buttons |
| `src/ui/CircleOfFifths.test.tsx` | create | render, select, keyboard, relation classes |
| `src/ui/highlights.ts` | modify | accept `PitchClass \| string` roots |
| `src/ui/highlights.test.ts` | modify | spelled-root tests |
| `src/ui/Controls.tsx` | modify | extract `LabelModeControl` |
| `src/ui/Controls.test.tsx` | modify | `LabelModeControl` tests |
| `src/ui/KeyExplorer.tsx` | create | circle + info panel + fretboard |
| `src/ui/KeyExplorer.test.tsx` | create | panel text and highlighted notes |
| `src/app/App.tsx` | rewrite | third tab and explorer state |
| `src/app/App.test.tsx` | modify | four tab-level tests |
| `src/app/styles.css` | modify | circle and info panel styles |

Task order matters: 1 -> 2 -> 3 -> 4 (Task 5 is the controller's verification and review).

---

### Task 1: Key model (`src/core/keys.ts`)

**Files:**
- Create: `src/core/keys.ts`
- Create: `src/core/keys.test.ts`

**Interfaces:**
- Consumes: `PitchClass`, `parseNote` from `./notes`; `getScale`, `scaleNotes` from `./scales` (a string tonic fixes the spelling).
- Produces (used by Tasks 2-4):

```ts
export type KeyMode = 'major' | 'minor';
export interface KeyRef { readonly position: number; readonly mode: KeyMode; readonly tonic: string }
export interface KeySignature {
  readonly count: number;
  readonly type: 'sharps' | 'flats' | 'none';
  readonly accidentals: readonly string[];
}
export interface KeyInfo extends KeyRef {
  readonly alternateName: string | null;
  readonly tonicPitchClass: PitchClass;
  readonly name: string;                 // "G major"
  readonly signature: KeySignature;
  readonly notes: readonly string[];     // 7 spelled notes, tonic first
  readonly relative: KeyRef;
  readonly dominant: KeyRef;             // position + 1, same mode
  readonly subdominant: KeyRef;          // position - 1, same mode
}
export const CIRCLE_POSITIONS: readonly number[];   // 0..11
export function getKey(position: number, mode: KeyMode): KeyInfo; // throws on invalid position
```

- [ ] **Step 1: Write the failing tests**

Create `src/core/keys.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { CIRCLE_POSITIONS, KeyMode, getKey } from './keys';
import { parseNote } from './notes';

const MAJOR_NOTES: ReadonlyArray<readonly string[]> = [
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
  ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'],
  ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'],
  ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'],
  ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'],
  ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'],
  ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'],
  ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'],
];

const MINOR_NOTES: ReadonlyArray<readonly string[]> = [
  ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  ['E', 'F#', 'G', 'A', 'B', 'C', 'D'],
  ['B', 'C#', 'D', 'E', 'F#', 'G', 'A'],
  ['F#', 'G#', 'A', 'B', 'C#', 'D', 'E'],
  ['C#', 'D#', 'E', 'F#', 'G#', 'A', 'B'],
  ['G#', 'A#', 'B', 'C#', 'D#', 'E', 'F#'],
  ['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#'],
  ['Bb', 'C', 'Db', 'Eb', 'F', 'Gb', 'Ab'],
  ['F', 'G', 'Ab', 'Bb', 'C', 'Db', 'Eb'],
  ['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb'],
  ['G', 'A', 'Bb', 'C', 'D', 'Eb', 'F'],
  ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'],
];

const SIGNATURE_COUNTS = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const MODES: readonly KeyMode[] = ['major', 'minor'];

describe('getKey: notes', () => {
  it.each(CIRCLE_POSITIONS)('major position %i', (position) => {
    expect(getKey(position, 'major').notes).toEqual(MAJOR_NOTES[position]);
  });
  it.each(CIRCLE_POSITIONS)('minor position %i', (position) => {
    expect(getKey(position, 'minor').notes).toEqual(MINOR_NOTES[position]);
  });
  it('spells the keys that need unusual notes', () => {
    expect(getKey(6, 'major').notes).toContain('E#');
    expect(getKey(7, 'minor').notes).toContain('Gb');
    expect(getKey(6, 'minor').notes).toEqual(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']);
  });
});

describe('getKey: identity', () => {
  it('names the tonic, the key and the tonic pitch class', () => {
    const g = getKey(1, 'major');
    expect(g.tonic).toBe('G');
    expect(g.name).toBe('G major');
    expect(g.tonicPitchClass).toBe(parseNote('G'));
    const eMinor = getKey(1, 'minor');
    expect(eMinor.name).toBe('E minor');
    expect(eMinor.tonicPitchClass).toBe(parseNote('E'));
  });
  it('carries an alternate name only at the three enharmonic positions', () => {
    expect(getKey(5, 'major').alternateName).toBe('Cb');
    expect(getKey(6, 'major').alternateName).toBe('Gb');
    expect(getKey(7, 'major').alternateName).toBe('C#');
    expect(getKey(5, 'minor').alternateName).toBe('Ab');
    expect(getKey(6, 'minor').alternateName).toBe('Eb');
    expect(getKey(7, 'minor').alternateName).toBe('A#');
    for (const position of [0, 1, 2, 3, 4, 8, 9, 10, 11]) {
      for (const mode of MODES) expect(getKey(position, mode).alternateName).toBeNull();
    }
  });
  it('keeps the primary spelling of the enharmonic tonics', () => {
    expect(getKey(5, 'major').tonic).toBe('B');
    expect(getKey(6, 'major').tonic).toBe('F#');
    expect(getKey(7, 'major').tonic).toBe('Db');
    expect(getKey(5, 'minor').tonic).toBe('G#');
    expect(getKey(6, 'minor').tonic).toBe('D#');
    expect(getKey(7, 'minor').tonic).toBe('Bb');
  });
});

describe('getKey: signature', () => {
  it.each(CIRCLE_POSITIONS)('position %i has the same signature in both modes', (position) => {
    for (const mode of MODES) {
      const { signature } = getKey(position, mode);
      expect(signature.count).toBe(SIGNATURE_COUNTS[position]);
      expect(signature.type).toBe(position === 0 ? 'none' : position <= 6 ? 'sharps' : 'flats');
      expect(signature.accidentals).toHaveLength(SIGNATURE_COUNTS[position] as number);
    }
  });
  it('lists accidentals in the standard order', () => {
    expect(getKey(0, 'major').signature.accidentals).toEqual([]);
    expect(getKey(1, 'major').signature.accidentals).toEqual(['F#']);
    expect(getKey(6, 'major').signature.accidentals).toEqual(['F#', 'C#', 'G#', 'D#', 'A#', 'E#']);
    expect(getKey(7, 'major').signature.accidentals).toEqual(['Bb', 'Eb', 'Ab', 'Db', 'Gb']);
    expect(getKey(11, 'major').signature.accidentals).toEqual(['Bb']);
  });
});

describe('getKey: neighbours', () => {
  it('finds the relative, dominant and subdominant of G major', () => {
    const g = getKey(1, 'major');
    expect(g.relative).toEqual({ position: 1, mode: 'minor', tonic: 'E' });
    expect(g.dominant).toEqual({ position: 2, mode: 'major', tonic: 'D' });
    expect(g.subdominant).toEqual({ position: 0, mode: 'major', tonic: 'C' });
  });
  it('wraps around the circle', () => {
    const c = getKey(0, 'major');
    expect(c.subdominant).toEqual({ position: 11, mode: 'major', tonic: 'F' });
    const f = getKey(11, 'major');
    expect(f.dominant).toEqual({ position: 0, mode: 'major', tonic: 'C' });
  });
  it('keeps the mode for minor keys: the V of E minor is B minor', () => {
    const e = getKey(1, 'minor');
    expect(e.relative).toEqual({ position: 1, mode: 'major', tonic: 'G' });
    expect(e.dominant).toEqual({ position: 2, mode: 'minor', tonic: 'B' });
    expect(e.subdominant).toEqual({ position: 0, mode: 'minor', tonic: 'A' });
  });
});

describe('getKey: invalid input', () => {
  it.each([-1, 12, 1.5, Number.NaN])('throws on position %s', (position) => {
    expect(() => getKey(position, 'major')).toThrow();
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/keys.test.ts`
Expected: FAIL: cannot resolve `./keys`.

- [ ] **Step 3: Implement `src/core/keys.ts`**

```ts
import { PitchClass, parseNote } from './notes';
import { getScale, scaleNotes } from './scales';

export type KeyMode = 'major' | 'minor';

export interface KeyRef {
  readonly position: number;
  readonly mode: KeyMode;
  readonly tonic: string;
}

export interface KeySignature {
  readonly count: number;
  readonly type: 'sharps' | 'flats' | 'none';
  readonly accidentals: readonly string[];
}

export interface KeyInfo extends KeyRef {
  /** Other way to write the key (display only); notes always use the primary spelling. */
  readonly alternateName: string | null;
  readonly tonicPitchClass: PitchClass;
  readonly name: string;
  readonly signature: KeySignature;
  /** Seven spelled notes, tonic first. */
  readonly notes: readonly string[];
  readonly relative: KeyRef;
  /** The V key: one step clockwise, same mode. */
  readonly dominant: KeyRef;
  /** The IV key: one step counter-clockwise, same mode. */
  readonly subdominant: KeyRef;
}

/** Circle positions run clockwise from the top: 0 = C, each step is a perfect fifth up. */
export const CIRCLE_POSITIONS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const MAJOR_TONICS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;
const MINOR_TONICS = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'Bb', 'F', 'C', 'G', 'D'] as const;
const MAJOR_ALTERNATES: readonly (string | null)[] = [
  null, null, null, null, null, 'Cb', 'Gb', 'C#', null, null, null, null,
];
const MINOR_ALTERNATES: readonly (string | null)[] = [
  null, null, null, null, null, 'Ab', 'Eb', 'A#', null, null, null, null,
];

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'] as const;
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'] as const;

function tonicOf(mode: KeyMode, position: number): string {
  return (mode === 'major' ? MAJOR_TONICS : MINOR_TONICS)[position] as string;
}

function alternateOf(mode: KeyMode, position: number): string | null {
  return (mode === 'major' ? MAJOR_ALTERNATES : MINOR_ALTERNATES)[position] ?? null;
}

function ref(position: number, mode: KeyMode): KeyRef {
  return { position, mode, tonic: tonicOf(mode, position) };
}

/** A minor key shares the signature of its relative major, which sits at the same position. */
function signatureOf(position: number): KeySignature {
  if (position === 0) return { count: 0, type: 'none', accidentals: [] };
  if (position <= 6) {
    return {
      count: position,
      type: 'sharps',
      accidentals: SHARP_ORDER.slice(0, position).map((letter) => `${letter}#`),
    };
  }
  const count = 12 - position;
  return {
    count,
    type: 'flats',
    accidentals: FLAT_ORDER.slice(0, count).map((letter) => `${letter}b`),
  };
}

export function getKey(position: number, mode: KeyMode): KeyInfo {
  if (!Number.isInteger(position) || position < 0 || position > 11) {
    throw new Error(`Invalid circle position: ${position}`);
  }
  const tonic = tonicOf(mode, position);
  const otherMode: KeyMode = mode === 'major' ? 'minor' : 'major';
  return {
    position,
    mode,
    tonic,
    alternateName: alternateOf(mode, position),
    tonicPitchClass: parseNote(tonic),
    name: `${tonic} ${mode}`,
    signature: signatureOf(position),
    notes: scaleNotes(tonic, getScale(mode === 'major' ? 'major' : 'natural-minor')),
    relative: ref(position, otherMode),
    dominant: ref((position + 1) % 12, mode),
    subdominant: ref((position + 11) % 12, mode),
  };
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core/keys.test.ts` then `npx vitest run`
Expected: PASS. If a spelled-notes row fails, STOP and report the key and the actual notes; do not edit the expectation.

- [ ] **Step 5: Commit**

```bash
git add src/core/keys.ts src/core/keys.test.ts
git commit -m "feat(core): add circle-of-fifths key model"
```

---

### Task 2: CircleOfFifths component (with layout and wording helpers)

**Files:**
- Create: `src/ui/circleLayout.ts`, `src/ui/circleLayout.test.ts`
- Create: `src/ui/keyText.ts`, `src/ui/keyText.test.ts`
- Create: `src/ui/CircleOfFifths.tsx`, `src/ui/CircleOfFifths.test.tsx`

**Interfaces:**
- Consumes: `CIRCLE_POSITIONS`, `KeyMode`, `KeySignature`, `getKey` from `../core/keys` (Task 1).
- Produces (used by Task 4):

```ts
// circleLayout.ts
export interface Point { readonly x: number; readonly y: number }
export const CIRCLE_SIZE = 400; export const OUTER_RADIUS = 160; export const INNER_RADIUS = 100;
export function circlePoint(position: number, radius: number, size?: number): Point;
// keyText.ts
export function signatureCount(signature: KeySignature): string;   // "no sharps or flats" | "1 sharp" | "5 flats"
export function signatureDetail(signature: KeySignature): string;  // "1 sharp: F#" | "No sharps or flats"
// CircleOfFifths.tsx
export interface CircleSelection { readonly position: number; readonly mode: KeyMode }
export interface CircleOfFifthsProps { selected: CircleSelection; onSelect: (selection: CircleSelection) => void }
export function CircleOfFifths(props: CircleOfFifthsProps): JSX.Element;
```

- [ ] **Step 1: Write the failing tests**

`src/ui/circleLayout.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { CIRCLE_SIZE, circlePoint } from './circleLayout';

const CENTER = CIRCLE_SIZE / 2;

describe('circlePoint', () => {
  it('puts position 0 at the top', () => {
    const p = circlePoint(0, 100);
    expect(p.x).toBeCloseTo(CENTER);
    expect(p.y).toBeCloseTo(CENTER - 100);
  });
  it('runs clockwise: 3 right, 6 bottom, 9 left', () => {
    const right = circlePoint(3, 100);
    expect(right.x).toBeCloseTo(CENTER + 100);
    expect(right.y).toBeCloseTo(CENTER);
    const bottom = circlePoint(6, 100);
    expect(bottom.x).toBeCloseTo(CENTER);
    expect(bottom.y).toBeCloseTo(CENTER + 100);
    const left = circlePoint(9, 100);
    expect(left.x).toBeCloseTo(CENTER - 100);
    expect(left.y).toBeCloseTo(CENTER);
  });
  it('keeps the requested radius for every position', () => {
    for (let position = 0; position < 12; position++) {
      const { x, y } = circlePoint(position, 160);
      expect(Math.hypot(x - CENTER, y - CENTER)).toBeCloseTo(160);
    }
  });
});
```

`src/ui/keyText.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getKey } from '../core/keys';
import { signatureCount, signatureDetail } from './keyText';

const sig = (position: number) => getKey(position, 'major').signature;

describe('signatureCount', () => {
  it.each([
    [0, 'no sharps or flats'],
    [1, '1 sharp'],
    [4, '4 sharps'],
    [7, '5 flats'],
    [11, '1 flat'],
  ])('position %i -> %s', (position, expected) => {
    expect(signatureCount(sig(position))).toBe(expected);
  });
});

describe('signatureDetail', () => {
  it('adds the accidentals', () => {
    expect(signatureDetail(sig(1))).toBe('1 sharp: F#');
    expect(signatureDetail(sig(11))).toBe('1 flat: Bb');
    expect(signatureDetail(sig(7))).toBe('5 flats: Bb, Eb, Ab, Db, Gb');
  });
  it('capitalizes the empty signature', () => {
    expect(signatureDetail(sig(0))).toBe('No sharps or flats');
  });
});
```

`src/ui/CircleOfFifths.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';

afterEach(cleanup);

const C_MAJOR: CircleSelection = { position: 0, mode: 'major' };

describe('CircleOfFifths', () => {
  it('renders 24 key buttons', () => {
    const { container } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(24);
  });

  it('names every key with its signature, and the enharmonic alternative', () => {
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(getByLabelText('C major, no sharps or flats')).toBeTruthy();
    expect(getByLabelText('G major, 1 sharp')).toBeTruthy();
    expect(getByLabelText('E minor, 1 sharp')).toBeTruthy();
    expect(getByLabelText('F major, 1 flat')).toBeTruthy();
    expect(getByLabelText('F# major, 6 sharps (also Gb major)')).toBeTruthy();
    expect(getByLabelText('Db major, 5 flats (also C# major)')).toBeTruthy();
    expect(getByLabelText('Bb minor, 5 flats (also A# minor)')).toBeTruthy();
  });

  it('shows both written names at the enharmonic positions', () => {
    const { container } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    const texts = [...container.querySelectorAll('text')].map((t) => t.textContent);
    expect(texts).toContain('F#');
    expect(texts).toContain('Gb');
    expect(texts).toContain('G#m');
    expect(texts).toContain('Abm');
  });

  it('marks the selection with aria-pressed', () => {
    const { getByLabelText } = render(
      <CircleOfFifths selected={{ position: 1, mode: 'major' }} onSelect={() => {}} />,
    );
    expect(getByLabelText('G major, 1 sharp').getAttribute('aria-pressed')).toBe('true');
    expect(getByLabelText('D major, 2 sharps').getAttribute('aria-pressed')).toBe('false');
    expect(getByLabelText('E minor, 1 sharp').getAttribute('aria-pressed')).toBe('false');
  });

  it('calls onSelect with position and mode on click', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    fireEvent.click(getByLabelText('E minor, 1 sharp'));
    expect(onSelect).toHaveBeenCalledWith({ position: 1, mode: 'minor' });
    fireEvent.click(getByLabelText('F major, 1 flat'));
    expect(onSelect).toHaveBeenCalledWith({ position: 11, mode: 'major' });
  });

  it('selects with Enter and Space', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    const key = getByLabelText('D major, 2 sharps');
    fireEvent.keyDown(key, { key: 'Enter' });
    fireEvent.keyDown(key, { key: ' ' });
    fireEvent.keyDown(key, { key: 'a' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledWith({ position: 2, mode: 'major' });
  });

  it('marks the relative, dominant and subdominant of the selection', () => {
    const { getByLabelText } = render(
      <CircleOfFifths selected={{ position: 1, mode: 'major' }} onSelect={() => {}} />,
    );
    expect(getByLabelText('G major, 1 sharp').classList.contains('selected')).toBe(true);
    expect(getByLabelText('E minor, 1 sharp').classList.contains('relative')).toBe(true);
    expect(getByLabelText('D major, 2 sharps').classList.contains('dominant')).toBe(true);
    expect(getByLabelText('C major, no sharps or flats').classList.contains('subdominant')).toBe(true);
    expect(getByLabelText('A major, 3 sharps').classList.contains('dominant')).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/circleLayout.test.ts src/ui/keyText.test.ts src/ui/CircleOfFifths.test.tsx`
Expected: FAIL: cannot resolve `./circleLayout`, `./keyText`, `./CircleOfFifths`.

- [ ] **Step 3: Implement the three files**

`src/ui/circleLayout.ts`:

```ts
/** Pure geometry for the circle of fifths. Position 0 is at the top; positions run clockwise. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export const CIRCLE_SIZE = 400;
export const OUTER_RADIUS = 160;
export const INNER_RADIUS = 100;

export function circlePoint(position: number, radius: number, size: number = CIRCLE_SIZE): Point {
  const angle = ((position * 30 - 90) * Math.PI) / 180;
  const center = size / 2;
  return { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
}
```

`src/ui/keyText.ts`:

```ts
import { KeySignature } from '../core/keys';

/** "no sharps or flats", "1 sharp", "5 flats". */
export function signatureCount(signature: KeySignature): string {
  if (signature.count === 0) return 'no sharps or flats';
  const noun = signature.type === 'sharps' ? 'sharp' : 'flat';
  return `${signature.count} ${noun}${signature.count === 1 ? '' : 's'}`;
}

/** Count plus the accidentals, e.g. "1 sharp: F#". */
export function signatureDetail(signature: KeySignature): string {
  if (signature.count === 0) return 'No sharps or flats';
  return `${signatureCount(signature)}: ${signature.accidentals.join(', ')}`;
}
```

`src/ui/CircleOfFifths.tsx`:

```tsx
import { CIRCLE_POSITIONS, KeyMode, getKey } from '../core/keys';
import { CIRCLE_SIZE, INNER_RADIUS, OUTER_RADIUS, circlePoint } from './circleLayout';
import { signatureCount } from './keyText';

export interface CircleSelection {
  readonly position: number;
  readonly mode: KeyMode;
}

export interface CircleOfFifthsProps {
  selected: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
}

const MODES: readonly KeyMode[] = ['major', 'minor'];

function relation(item: CircleSelection, selected: CircleSelection): string {
  if (item.mode === selected.mode && item.position === selected.position) return 'selected';
  if (item.position === selected.position) return 'relative';
  if (item.mode === selected.mode && item.position === (selected.position + 1) % 12) return 'dominant';
  if (item.mode === selected.mode && item.position === (selected.position + 11) % 12) {
    return 'subdominant';
  }
  return '';
}

function ariaLabel(position: number, mode: KeyMode): string {
  const key = getKey(position, mode);
  const also = key.alternateName ? ` (also ${key.alternateName} ${mode})` : '';
  return `${key.name}, ${signatureCount(key.signature)}${also}`;
}

function visibleNames(position: number, mode: KeyMode): { main: string; alt: string | null } {
  const key = getKey(position, mode);
  const suffix = mode === 'minor' ? 'm' : '';
  return {
    main: key.tonic + suffix,
    alt: key.alternateName ? key.alternateName + suffix : null,
  };
}

export function CircleOfFifths({ selected, onSelect }: CircleOfFifthsProps) {
  return (
    <svg
      className="circle-of-fifths"
      viewBox={`0 0 ${CIRCLE_SIZE} ${CIRCLE_SIZE}`}
      role="group"
      aria-label="Circle of fifths"
    >
      {MODES.flatMap((mode) =>
        CIRCLE_POSITIONS.map((position) => {
          const item: CircleSelection = { position, mode };
          const { x, y } = circlePoint(position, mode === 'major' ? OUTER_RADIUS : INNER_RADIUS);
          const { main, alt } = visibleNames(position, mode);
          const isSelected = relation(item, selected) === 'selected';
          return (
            <g
              key={`${mode}-${position}`}
              className={`circle-key ${mode} ${relation(item, selected)}`.trim()}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={ariaLabel(position, mode)}
              onClick={() => onSelect(item)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(item);
                }
              }}
            >
              <circle cx={x} cy={y} r={mode === 'major' ? 28 : 24} />
              <text className="circle-label" x={x} y={alt ? y - 6 : y}>
                {main}
              </text>
              {alt && (
                <text className="circle-alt" x={x} y={y + 9}>
                  {alt}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/circleLayout.test.ts src/ui/keyText.test.ts src/ui/CircleOfFifths.test.tsx` then `npx vitest run` and `npx tsc --noEmit`
Expected: PASS; tsc exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/ui/circleLayout.ts src/ui/circleLayout.test.ts src/ui/keyText.ts src/ui/keyText.test.ts src/ui/CircleOfFifths.tsx src/ui/CircleOfFifths.test.tsx
git commit -m "feat(ui): add circle of fifths component"
```

---

### Task 3: Spelled roots in highlights, and the extracted label control

**Files:**
- Modify: `src/ui/highlights.ts`
- Modify: `src/ui/highlights.test.ts`
- Modify: `src/ui/Controls.tsx`
- Modify: `src/ui/Controls.test.tsx`

**Interfaces:**
- Consumes: `parseNote`, `pitchClassOf`, `preferredNoteName`, `PitchClass` from `../core/notes`; `scaleNotes` accepts a `string | PitchClass` root.
- Produces (used by Task 4):

```ts
// highlights.ts: roots may now be a spelled name; a string root fixes the spelling of the labels
export function buildLabelMap(root: PitchClass | string, scale: Scale | null, mode: DisplayMode): Map<PitchClass, string>;
export function computeHighlights(root: PitchClass | string, scale: Scale | null, mode: DisplayMode, fretCount: 12 | 24): HighlightedPosition[];
// Controls.tsx
export interface LabelModeControlProps { mode: DisplayMode; onModeChange: (mode: DisplayMode) => void }
export function LabelModeControl(props: LabelModeControlProps): JSX.Element; // label text "Labels", select id "labels-select"
```

- [ ] **Step 1: Write the failing tests**

In `src/ui/highlights.test.ts` make sure `computeHighlights` and `getScale` are imported (add them to the existing imports from `./highlights` and `../core/scales` if missing), then append:

```ts
describe('spelled string roots', () => {
  it('keeps the spelling of a string root (D# minor, not Eb minor)', () => {
    const labels = buildLabelMap('D#', getScale('natural-minor'), 'names');
    expect([...labels.values()]).toEqual(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']);
  });

  it('lets a numeric root pick its own spelling (a tie goes to the first candidate)', () => {
    expect(buildLabelMap(3, getScale('natural-minor'), 'names').get(3)).toBe('Eb');
  });

  it('labels the dots of computeHighlights with the string spelling, root distinguished', () => {
    const dots = computeHighlights('D#', getScale('natural-minor'), 'names', 12);
    expect(new Set(dots.map((d) => d.label))).toEqual(
      new Set(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']),
    );
    const roots = dots.filter((d) => d.role === 'root');
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((d) => d.label === 'D#')).toBe(true);
  });

  it('shows the string root itself when no scale is chosen', () => {
    expect(buildLabelMap('Gb', null, 'names').get(6)).toBe('Gb');
  });

  it('does not change degrees and intervals modes for string roots', () => {
    const degrees = buildLabelMap('F#', getScale('major'), 'degrees');
    expect([...degrees.values()]).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
});
```

In `src/ui/Controls.test.tsx` change the import to `import { LabelModeControl, TheoryControls } from './Controls';`, add `fireEvent` and `vi` to the imports (`import { cleanup, fireEvent, render } from '@testing-library/react';` and `import { afterEach, describe, expect, it, vi } from 'vitest';`), and append:

```tsx
describe('LabelModeControl', () => {
  it('offers the three label modes and reports changes', () => {
    const onModeChange = vi.fn();
    const { getByLabelText } = render(<LabelModeControl mode="names" onModeChange={onModeChange} />);
    const select = getByLabelText('Labels') as HTMLSelectElement;
    expect([...select.querySelectorAll('option')].map((o) => o.value)).toEqual([
      'names',
      'degrees',
      'intervals',
    ]);
    expect(select.value).toBe('names');
    fireEvent.change(select, { target: { value: 'degrees' } });
    expect(onModeChange).toHaveBeenCalledWith('degrees');
  });

  it('is still part of TheoryControls', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="intervals"
        onModeChange={() => {}}
      />,
    );
    expect((getByLabelText('Labels') as HTMLSelectElement).value).toBe('intervals');
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/highlights.test.ts src/ui/Controls.test.tsx`
Expected: FAIL: `LabelModeControl` is not exported; the string-root tests fail (`parseNote`-less code treats `'D#'` as a number, giving wrong labels or an error).

- [ ] **Step 3: Implement**

In `src/ui/highlights.ts` change the notes import and the two functions (everything else unchanged):

```ts
import { PitchClass, parseNote, pitchClassOf, preferredNoteName } from '../core/notes';
```
```ts
/** Label for each pitch class that is part of the selection. A string root fixes the note spelling. */
export function buildLabelMap(
  root: PitchClass | string,
  scale: Scale | null,
  mode: DisplayMode,
): Map<PitchClass, string> {
  const rootPc = typeof root === 'string' ? parseNote(root) : pitchClassOf(root);
  const labels = new Map<PitchClass, string>();
  if (!scale) {
    const rootName = typeof root === 'string' ? root : preferredNoteName(rootPc);
    labels.set(rootPc, mode === 'names' ? rootName : mode === 'degrees' ? '1' : intervalName(0));
    return labels;
  }
  const names = scaleNotes(root, scale);
  scale.semitones.forEach((semitones, i) => {
    const label =
      mode === 'names'
        ? (names[i] as string)
        : mode === 'degrees'
          ? (scale.degrees[i] as string)
          : intervalFromDegree(scale.degrees[i] as string);
    labels.set(pitchClassOf(rootPc + semitones), label);
  });
  return labels;
}

/** Every fretboard position to highlight for the selection, root distinguished. */
export function computeHighlights(
  root: PitchClass | string,
  scale: Scale | null,
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const rootPc = typeof root === 'string' ? parseNote(root) : pitchClassOf(root);
  const result: HighlightedPosition[] = [];
  for (const [pc, label] of buildLabelMap(root, scale, mode)) {
    const role: HighlightRole = pc === rootPc ? 'root' : 'other';
    for (const { string, fret } of positions(pc, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}
```

In `src/ui/Controls.tsx` add the new component above `FretCountControlProps` and make `TheoryControls` use it. Replace the third `<div className="control">` block of `TheoryControls` (the one containing `labels-select`) with `<LabelModeControl mode={mode} onModeChange={onModeChange} />`, and add:

```tsx
export interface LabelModeControlProps {
  mode: DisplayMode;
  onModeChange: (mode: DisplayMode) => void;
}

export function LabelModeControl({ mode, onModeChange }: LabelModeControlProps) {
  return (
    <div className="control">
      <label htmlFor="labels-select">Labels</label>
      <select
        id="labels-select"
        value={mode}
        onChange={(event) => onModeChange(event.target.value as DisplayMode)}
      >
        <option value="names">Note names</option>
        <option value="degrees">Scale degrees</option>
        <option value="intervals">Intervals</option>
      </select>
    </div>
  );
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/highlights.test.ts src/ui/Controls.test.tsx`, then `npx vitest run`, `npx tsc --noEmit`
Expected: PASS everywhere, including the existing App tests (they read `getByLabelText('Labels')`). If the numeric-root tie test (`Eb`) fails, STOP and report the actual label; do not change the expectation.

- [ ] **Step 5: Commit**

```bash
git add src/ui/highlights.ts src/ui/highlights.test.ts src/ui/Controls.tsx src/ui/Controls.test.tsx
git commit -m "feat(ui): accept spelled roots in highlights and extract label control"
```

---

### Task 4: KeyExplorer, App tab and styles

**Files:**
- Create: `src/ui/KeyExplorer.tsx`, `src/ui/KeyExplorer.test.tsx`
- Rewrite: `src/app/App.tsx`
- Modify: `src/app/App.test.tsx`
- Modify: `src/app/styles.css`

**Interfaces:**
- Consumes: `getKey`, `KeyRef` (Task 1); `CircleOfFifths`, `CircleSelection` (Task 2); `computeHighlights` with string roots, `LabelModeControl` (Task 3); existing `Fretboard`, `getScale`, `FretCountControl`.
- Produces: `KeyExplorer` and the `App` third tab.

```ts
export interface KeyExplorerProps {
  selection: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}
export function KeyExplorer(props: KeyExplorerProps): JSX.Element;
```

Panel markup contract (used by the tests): `.key-name`, `.key-also` (only at enharmonic positions), `.key-signature`, `.key-notes`, `.key-relative`, `.key-subdominant`, `.key-dominant`.

- [ ] **Step 1: Write the failing tests**

`src/ui/KeyExplorer.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { KeyExplorer } from './KeyExplorer';

afterEach(cleanup);

const text = (container: HTMLElement, selector: string) =>
  container.querySelector(selector)?.textContent;

const dotLabels = (container: HTMLElement, selector = '.note-dot text') =>
  new Set([...container.querySelectorAll(selector)].map((t) => t.textContent));

describe('KeyExplorer', () => {
  it('describes G major', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('G major');
    expect(text(container, '.key-signature')).toBe('1 sharp: F#');
    expect(text(container, '.key-notes')).toBe('G A B C D E F#');
    expect(text(container, '.key-relative')).toBe('E minor');
    expect(text(container, '.key-subdominant')).toBe('C major');
    expect(text(container, '.key-dominant')).toBe('D major');
    expect(container.querySelector('.key-also')).toBeNull();
  });

  it('describes E minor with the mode kept for IV and V', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'minor' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('E minor');
    expect(text(container, '.key-relative')).toBe('G major');
    expect(text(container, '.key-subdominant')).toBe('A minor');
    expect(text(container, '.key-dominant')).toBe('B minor');
  });

  it('shows the other written name at an enharmonic position', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 6, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('F# major');
    expect(text(container, '.key-also')).toBe('Also written as Gb major');
    expect(text(container, '.key-notes')).toBe('F# G# A# B C# D# E#');
  });

  it('marks exactly the seven notes of the key, tonic as root', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={24}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['G']));
  });

  it('keeps the spelling of D# minor on the fretboard (not Eb minor)', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 6, mode: 'minor' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['D#']));
  });

  it('follows the label mode', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="degrees"
        fretCount={12}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });
});
```

Append to the `describe('App', ...)` block of `src/app/App.test.tsx`:

```tsx
  it('opens the Key explorer and marks the seven notes of G major', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('G major, 1 sharp'));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
    const roots = new Set(
      [...container.querySelectorAll('.note-dot.root text')].map((t) => t.textContent),
    );
    expect(roots).toEqual(new Set(['G']));
  });

  it('selects E minor from the inner ring and shows G major as its relative', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('E minor, 1 sharp'));
    expect(container.querySelector('.key-name')?.textContent).toBe('E minor');
    expect(container.querySelector('.key-relative')?.textContent).toBe('G major');
  });

  it('keeps the explorer selection when switching tabs', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('G major, 1 sharp'));
    fireEvent.click(getByRole('tab', { name: 'Notes & scales' }));
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    expect(container.querySelector('.key-name')?.textContent).toBe('G major');
  });

  it('shares the label mode with the explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.change(getByLabelText('Labels'), { target: { value: 'degrees' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
    fireEvent.click(getByRole('tab', { name: 'Notes & scales' }));
    expect((getByLabelText('Labels') as HTMLSelectElement).value).toBe('degrees');
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/KeyExplorer.test.tsx src/app/App.test.tsx`
Expected: FAIL: cannot resolve `./KeyExplorer`; the four new App tests fail (no "Key explorer" tab); the existing App tests still pass.

- [ ] **Step 3: Implement `src/ui/KeyExplorer.tsx`**

```tsx
import { useMemo } from 'react';
import { KeyRef, getKey } from '../core/keys';
import { getScale } from '../core/scales';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeHighlights } from './highlights';
import { signatureDetail } from './keyText';

export interface KeyExplorerProps {
  selection: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

const keyLabel = (ref: KeyRef) => `${ref.tonic} ${ref.mode}`;

export function KeyExplorer({ selection, onSelect, labelMode, fretCount }: KeyExplorerProps) {
  const key = getKey(selection.position, selection.mode);
  // A string tonic fixes the spelling (D# minor stays D# minor).
  const highlights = useMemo(
    () =>
      computeHighlights(
        key.tonic,
        getScale(selection.mode === 'major' ? 'major' : 'natural-minor'),
        labelMode,
        fretCount,
      ),
    [key.tonic, selection.mode, labelMode, fretCount],
  );

  return (
    <div className="key-explorer">
      <div className="key-layout">
        <CircleOfFifths selected={selection} onSelect={onSelect} />
        <section className="key-info" aria-label="Key information">
          <h2 className="key-name">{key.name}</h2>
          {key.alternateName && (
            <p className="key-also">
              Also written as {key.alternateName} {selection.mode}
            </p>
          )}
          <dl>
            <dt>Signature</dt>
            <dd className="key-signature">{signatureDetail(key.signature)}</dd>
            <dt>Notes</dt>
            <dd className="key-notes">{key.notes.join(' ')}</dd>
            <dt>Relative</dt>
            <dd className="key-relative">{keyLabel(key.relative)}</dd>
            <dt>IV (subdominant)</dt>
            <dd className="key-subdominant">{keyLabel(key.subdominant)}</dd>
            <dt>V (dominant)</dt>
            <dd className="key-dominant">{keyLabel(key.dominant)}</dd>
          </dl>
        </section>
      </div>
      <Fretboard fretCount={fretCount} highlights={highlights} />
    </div>
  );
}
```

Replace `src/app/App.tsx` with:

```tsx
import { useMemo, useState } from 'react';
import { detectChord, voicingPitches } from '../core/chords';
import { pitchClassOf } from '../core/notes';
import { getScale } from '../core/scales';
import { CircleSelection } from '../ui/CircleOfFifths';
import { ChordPanel } from '../ui/ChordPanel';
import { FretCountControl, LabelModeControl, TheoryControls } from '../ui/Controls';
import { Fretboard } from '../ui/Fretboard';
import { computeHighlights, DisplayMode } from '../ui/highlights';
import { KeyExplorer } from '../ui/KeyExplorer';
import {
  cycleOpenString,
  EMPTY_VOICING_STATE,
  openMarks,
  toggleFret,
  toVoicing,
  voicingHighlights,
  VoicingState,
} from '../ui/voicingState';

type Tab = 'notes' | 'chords' | 'key';

export function App() {
  const [tab, setTab] = useState<Tab>('notes');
  const [fretCount, setFretCount] = useState<12 | 24>(24);
  const [root, setRoot] = useState(0);
  const [scaleId, setScaleId] = useState('');
  const [mode, setMode] = useState<DisplayMode>('names');
  const [voicing, setVoicing] = useState<VoicingState>(EMPTY_VOICING_STATE);
  const [keySelection, setKeySelection] = useState<CircleSelection>({ position: 0, mode: 'major' });

  const highlights = useMemo(
    () => computeHighlights(root, scaleId === '' ? null : getScale(scaleId), mode, fretCount),
    [root, scaleId, mode, fretCount],
  );
  const candidates = useMemo(() => detectChord(toVoicing(voicing)), [voicing]);
  const soundingCount = useMemo(
    () => new Set(voicingPitches(toVoicing(voicing)).map(pitchClassOf)).size,
    [voicing],
  );
  // Open strings are drawn as rings in the open column, so only fretted notes get labeled dots.
  const chordHighlights = useMemo(
    () => {
      const best = candidates[0];
      const labels = new Map(best?.tones.map((t) => [t.pitchClass, t.note] as const));
      return voicingHighlights(voicing, best?.root ?? null, labels).filter((h) => h.fret > 0);
    },
    [voicing, candidates],
  );

  const changeFretCount = (next: 12 | 24) => {
    setFretCount(next);
    // A fret that is no longer on the board must not keep sounding in the detected chord.
    setVoicing((prev) => prev.map((s) => (typeof s === 'number' && s > next ? null : s)));
  };

  const handlePositionClick = (string: number, fret: number) => {
    setVoicing((prev) =>
      fret === 0 ? cycleOpenString(prev, string) : toggleFret(prev, string, fret),
    );
  };

  return (
    <main className="app">
      <h1>Diapason</h1>
      <div role="tablist" aria-label="Mode" className="tabs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notes'}
          onClick={() => setTab('notes')}
        >
          Notes &amp; scales
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chords'}
          onClick={() => setTab('chords')}
        >
          Chord detector
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'key'}
          onClick={() => setTab('key')}
        >
          Key explorer
        </button>
      </div>

      <div className="controls">
        {tab === 'notes' && (
          <TheoryControls
            root={root}
            onRootChange={setRoot}
            scaleId={scaleId}
            onScaleChange={setScaleId}
            mode={mode}
            onModeChange={setMode}
          />
        )}
        {tab === 'key' && <LabelModeControl mode={mode} onModeChange={setMode} />}
        <FretCountControl fretCount={fretCount} onFretCountChange={changeFretCount} />
      </div>

      {tab === 'notes' && <Fretboard fretCount={fretCount} highlights={highlights} />}

      {tab === 'key' && (
        <KeyExplorer
          selection={keySelection}
          onSelect={setKeySelection}
          labelMode={mode}
          fretCount={fretCount}
        />
      )}

      {tab === 'chords' && (
        <>
          <p className="hint">
            Click a fret to set one note per string. Click left of the nut to cycle open,
            muted and unset.
          </p>
          <Fretboard
            fretCount={fretCount}
            highlights={chordHighlights}
            openMarks={openMarks(voicing)}
            onPositionClick={handlePositionClick}
          />
          <ChordPanel
            candidates={candidates}
            soundingCount={soundingCount}
            canClear={voicing.some((s) => s !== null)}
            onClear={() => setVoicing(EMPTY_VOICING_STATE)}
          />
        </>
      )}
    </main>
  );
}
```

Append to `src/app/styles.css`:

```css
.key-layout { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; margin-bottom: 16px; }
.circle-of-fifths { width: min(100%, 420px); height: auto; background: var(--panel); border-radius: 8px; }
.circle-key { cursor: pointer; }
.circle-key circle { fill: var(--bg); stroke: var(--line); stroke-width: 2; }
.circle-key text {
  fill: var(--text); font-size: 13px; font-weight: 600; text-anchor: middle; dominant-baseline: central;
}
.circle-key .circle-alt { font-size: 9px; font-weight: 400; fill: var(--muted); }
.circle-key.relative circle { stroke: var(--accent); stroke-width: 3; }
.circle-key.dominant circle, .circle-key.subdominant circle { stroke: var(--dot); stroke-width: 3; }
.circle-key.selected circle { fill: var(--root); stroke: var(--root); }
.circle-key.selected text, .circle-key.selected .circle-alt { fill: #0b1220; }
.circle-key:hover circle { stroke: var(--accent); }
.circle-key:focus-visible { outline: none; }
.circle-key:focus-visible circle { stroke: var(--accent); stroke-width: 4; }

.key-info { flex: 1 1 260px; padding: 16px; background: var(--panel); border-radius: 8px; }
.key-name { margin: 0 0 4px; font-size: 1.8rem; }
.key-also { margin: 0 0 12px; color: var(--muted); }
.key-info dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 0; }
.key-info dt { color: var(--muted); }
.key-info dd { margin: 0; font-weight: 600; }
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/KeyExplorer.test.tsx src/app/App.test.tsx`, then `npx vitest run`, `npx tsc --noEmit`, `npm run build`
Expected: all pass; tsc exit 0; build ok. Expected totals: every test file passes.

- [ ] **Step 5: Commit**

```bash
git add src/ui/KeyExplorer.tsx src/ui/KeyExplorer.test.tsx src/app/App.tsx src/app/App.test.tsx src/app/styles.css
git commit -m "feat(ui): add key explorer tab"
```

---

### Task 5: Verification and review (controller)

- [ ] **Step 1:** Run `npx vitest run`, `npx tsc --noEmit`, `npm run build`; record counts.
- [ ] **Step 2:** Start `npm run dev`, confirm Vite serves and the page answers HTTP 200, stop it. State that the visual result has not been seen.
- [ ] **Step 3: Owner acceptance (manual, owner only).** In the browser, tab "Key explorer":
  - Default is C major: no accidentals; click G major: the mast marks G A B C D E F# with G in the root colour; the panel says "1 sharp: F#", relative "E minor", IV "C major", V "D major".
  - Click the inner-ring E minor: same seven notes, E as root; relative "G major".
  - Click F# at the bottom: the circle shows `F#` and `Gb`, the panel says "Also written as Gb major", notes include `E#`.
  - Click the inner `D#m`: the notes read `D# E# F# G# A# B C#` (not Eb minor).
  - Labels = Scale degrees / Intervals work; Frets 12 / 24 work; Tab with the keyboard and press Enter on a key.
- [ ] **Step 4:** Whole-branch review by a fresh most-capable reviewer against the spec; fix confirmed issues test-first; record findings in the Progress log.

---

## Deferred (not in this plan)

- Piece 2: diatonic chords per degree. Piece 3: extensions (7th, aug, dis, 9, 11, 13) and harmonic suggestions. Triad explorer. All described in the spec, section 8.
- Tauri shell and installer (needs Rust and MSVC Build Tools).
- Accessibility follow-ups carried over from the previous branch (tab pattern, roving tabindex).

## Progress log

Append one line per event: date, task, status, and any error, correction or decision. Never delete lines.

| Date | Task | Status | Notes |
|------|------|--------|-------|
| 2026-10-19 | Plan | written | Baseline: 13 test files, 210 tests passing. Found while planning: `computeHighlights` needs string roots (D# minor tie), recorded in the spec (K3) |
| 2026-10-19 | Task 1 | done (698ae68) | Key model; review clean |
| 2026-10-19 | Task 2 | done (960f91c) | CircleOfFifths, layout and wording helpers; review clean |
| 2026-10-19 | Task 3 | done (e83019c) | Spelled roots in highlights, `LabelModeControl` extracted; review clean |
| 2026-10-19 | Task 4 | done (68963b9) | KeyExplorer, third tab, styles; dev server answered HTTP 200 |
| 2026-10-19 | Final review (opus) | with fixes | 3 Important: IV/V spelled with the primary tonic across the 6/7 seam (F# major V showed `Db`), neighbour tests covered only 4 keys, focus ring indistinguishable from the relative state and hover overrode state strokes |
| 2026-10-19 | Fix wave | done (cf1883a) | All 3 fixed; scoped re-review: all addressed, no new breakage. Suite 18 files / 318 tests, tsc exit 0, build ok |
| 2026-10-19 | Task 5 | partly done | Suite, tsc, build and dev-server check done by the controller. Step 3 (owner manual acceptance in the browser) is pending; nobody has seen the visual result |

### Rulings made during execution

- Implementers and reviewers ran on Sonnet; the final whole-branch review ran on Opus. No separate worktree.
- This branch is stacked on `feat/ui-and-chord-tones`, which is not merged yet; integration order must be the parent branch first.
- IV and V across the 6/7 seam use the alternate spelling (F# major V = C#, Db major IV = Gb, D# minor V = A#, Bb minor IV = Eb) so the panel matches the selected key's accidentals. Showing both names would be a display-only alternative.
- Neighbour tests are an explicit 24-key table, not computed with the same modulo as the code.
- Circle focus ring: white dashed stroke; hover rule placed above the state rules; `user-select: none`.
- The inner-ring gap (~3.8 units, ~1.8 with the focus stroke) is unchanged and needs the owner's visual check; fallback is `INNER_RADIUS` ~105 or node radius 22.
- During Task 4 an implementer saw port 5173 already in use by another process (it used 5174). Not investigated and not killed.

### Deferred minors (not fixed)

- Inline magic numbers for node radii; `relation()` returns a bare string; `getKey` called twice per node.
- aria-labels use "F#"/"Bb" (screen readers may read them oddly); dominant and subdominant share one colour.
- No tests for: wraparound selection in the circle, minor-ring relative in the circle, `preventDefault` on Space, `KeyExplorer` `onSelect` wiring, invalid string roots in `highlights`.
- `typeof root === 'string'` repeated in `highlights.ts`; mode-to-scale-id ternary in `KeyExplorer`; the numeric-root `Eb` tie test depends on `scaleNotes`' internal candidate order.
- Tabs: `role="tab"` without tabpanel or arrow keys (now three tabs); 24 separate tab stops on the circle.
