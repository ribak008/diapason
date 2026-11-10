import { noteAt } from '../core/fretboard';
import type { FretPosition } from '../core/fretboard';
import type { HarmonyChord } from '../core/harmony';
import { preferredNoteName } from '../core/notes';
import type { VoiceLeadingPrompt } from '../core/progressions';
import { type ChangeResult, type ChordMarks, marksToPositions } from '../core/voiceLeading';
import type { FretboardShape } from './Fretboard';
import { type DisplayMode, type HighlightRole, type HighlightedPosition, toneLabel } from './highlights';
import { RECOMMENDED_TAG } from './voiceLeadingText';

/** What the fretboard draws for the voice-leading practice. */
export interface BoardView {
  readonly highlights: readonly HighlightedPosition[];
  readonly ghosts: readonly FretPosition[];
  readonly shapes: readonly FretboardShape[];
}

/** Label and role of a mark: chord tones by the label mode (root distinguished), other notes by name in names mode only. */
export function positionLabel(
  chord: HarmonyChord,
  string: number,
  fret: number,
  mode: DisplayMode,
): { label: string; role: HighlightRole } {
  const pitchClass = noteAt(string, fret).pitchClass;
  const tone = chord.tones.find((t) => t.pitchClass === pitchClass);
  if (tone) return { label: toneLabel(tone, mode), role: tone.degree === '1' ? 'root' : 'other' };
  return { label: mode === 'names' ? preferredNoteName(pitchClass) : '', role: 'other' };
}

const marksOf = (prompt: VoiceLeadingPrompt, marks: readonly ChordMarks[], index: number): FretPosition[] =>
  marksToPositions(marks[index] ?? [], prompt.stringSet);

/** The chord being marked, with the previous chord as ghosts; labelled only once the progression was checked. */
export function markingView(
  prompt: VoiceLeadingPrompt,
  marks: readonly ChordMarks[],
  active: number,
  labelled: { mode: DisplayMode } | null,
): BoardView {
  const chord = prompt.chords[active] as HarmonyChord;
  const highlights = marksOf(prompt, marks, active).map(({ string, fret }): HighlightedPosition => {
    if (!labelled) return { string, fret, label: '', role: 'other' };
    return { string, fret, ...positionLabel(chord, string, fret, labelled.mode) };
  });
  const ghosts = active > 0 ? marksOf(prompt, marks, active - 1) : [];
  return { highlights, ghosts, shapes: [] };
}

/**
 * One change: the chord before as ghosts, the chord after labelled, and the closest voicing when the change was wrong.
 * The ghosts are the owner's marks when that chord was a valid shape (`ownerChordValid`); otherwise they are the
 * reference the judge measured from, so the board always shows the chord the result line talks about.
 */
export function changeView(
  prompt: VoiceLeadingPrompt,
  marks: readonly ChordMarks[],
  change: ChangeResult,
  mode: DisplayMode,
  ownerChordValid: boolean,
): BoardView {
  const chord = prompt.chords[change.index + 1] as HarmonyChord;
  const ghosts = ownerChordValid ? marksOf(prompt, marks, change.index) : [...change.reference.positions];
  const isGhost = (string: number, fret: number): boolean => ghosts.some((g) => g.string === string && g.fret === fret);
  const highlights: HighlightedPosition[] = marksOf(prompt, marks, change.index + 1).map(
    ({ string, fret }): HighlightedPosition => ({
      string,
      fret,
      ...positionLabel(chord, string, fret, mode),
      ...(isGhost(string, fret) ? { marked: true } : {}),
    }),
  );
  if (change.correct) return { highlights, ghosts, shapes: [] };

  const { positions, tones } = change.recommended;
  positions.forEach(({ string, fret }, slot) => {
    if (highlights.some((h) => h.string === string && h.fret === fret)) return;
    const tone = tones[slot]!;
    highlights.push({
      string,
      fret,
      label: toneLabel(tone, mode),
      role: tone.degree === '1' ? 'root' : 'other',
      variant: 'recommended',
      ...(isGhost(string, fret) ? { marked: true } : {}),
    });
  });
  return { highlights, ghosts, shapes: [{ label: RECOMMENDED_TAG, positions }] };
}
