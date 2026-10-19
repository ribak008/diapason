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

/** Neighbours across the 6/7 seam use the alternate spelling so they match the selected key's accidentals. */
function neighbour(from: number, position: number, mode: KeyMode): KeyRef {
  const crossesSeam = (from <= 6 && position === 7) || (from >= 7 && position === 6);
  const alt = crossesSeam ? alternateOf(mode, position) : null;
  return { position, mode, tonic: alt ?? tonicOf(mode, position) };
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

/** Spanish word for a mode, placed after the tonic: "G mayor", "E menor". */
export function modeName(mode: KeyMode): string {
  return mode === 'major' ? 'mayor' : 'menor';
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
    name: `${tonic} ${modeName(mode)}`,
    signature: signatureOf(position),
    notes: scaleNotes(tonic, getScale(mode === 'major' ? 'major' : 'natural-minor')),
    relative: ref(position, otherMode),
    dominant: neighbour(position, (position + 1) % 12, mode),
    subdominant: neighbour(position, (position + 11) % 12, mode),
  };
}
