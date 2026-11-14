import type { VoiceLeadingPrompt } from '../core/progressions';
import { type ChangeResult, voiceMoves } from '../core/voiceLeading';
import { STANDARD_GUITAR } from '../core/tuning';
import { INVERSION_NAMES, stringSetLabel } from './practiceText';

export const CHECK_PROGRESSION = 'Comprobar progresión';
export const REPEAT_PROGRESSION = 'Repetir progresión';
export const LISTEN_MINE = 'Escuchar la mía';
export const LISTEN_RECOMMENDED = 'Escuchar la recomendada';
export const RECOMMENDED_TAG = 'La más cercana';

export const RESULT_CORRECT = '¡Correcto! Cada voz fue a la nota más cercana.';
export const RESULT_INCORRECT = 'Algunas voces pueden moverse menos. Revisa los cambios de abajo.';

export const CHANGES_HINT = 'Haz clic en un cambio para verlo en el diapasón.';

export const VOICE_LEADING_REMINDER =
  'Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.';

const STRING_COUNT = STANDARD_GUITAR.strings.length;

const ORDINALS = ['primer', 'segundo', 'tercer', 'cuarto'] as const;

const fretUnit = (count: number): string => (count === 1 ? 'traste' : 'trastes');
const withUnit = (count: number): string => `${count} ${fretUnit(count)}`;

const chordName = (prompt: VoiceLeadingPrompt, index: number): string => prompt.chords[index]?.name ?? '';

/** "C – F – G – C" */
export function progressionTitle(prompt: VoiceLeadingPrompt): string {
  return prompt.chords.map((chord) => chord.name).join(' – ');
}

/** "I–IV–V–I · típica de la música clásica · C mayor" */
export function progressionSubtitle(prompt: VoiceLeadingPrompt): string {
  return `${prompt.progression.numerals} · ${prompt.progression.style} · ${prompt.keyName}`;
}

/** "Cuerdas 3-2-1 · empieza en C en primera inversión" */
export function stringSetLine(prompt: VoiceLeadingPrompt): string {
  return `${stringSetLabel(prompt.stringSet)} · empieza en ${chordName(prompt, 0)} en ${INVERSION_NAMES[prompt.firstInversion]}`;
}

/** "El primer acorde debía ser C en primera inversión." */
export function firstChordLine(prompt: VoiceLeadingPrompt): string {
  return `El primer acorde debía ser ${chordName(prompt, 0)} en ${INVERSION_NAMES[prompt.firstInversion]}.`;
}

/** The summary of one change, in one of three forms: invalid chord, correct, or not the closest. */
export function changeLine(prompt: VoiceLeadingPrompt, change: ChangeResult): string {
  const from = chordName(prompt, change.index);
  const to = chordName(prompt, change.index + 1);
  if (!change.owner || change.ownerTotal === undefined) {
    return `Tu ${ORDINALS[change.index + 1]} acorde no es ${to}.`;
  }
  if (change.correct) {
    return `${from} → ${to}: correcto. Total: ${withUnit(change.ownerTotal)}.`;
  }
  return `${from} → ${to}: tu ${to} movía ${withUnit(change.ownerTotal)} en total; la más cercana mueve ${change.minimum} (${to} en ${INVERSION_NAMES[change.recommended.inversion]}).`;
}

/**
 * One line per string of the owner's change, lowest string first: "Cuerda 4: C# → A#, baja 3 trastes" or
 * "Cuerda 3: D# se queda". Empty when the owner's chord is not a valid shape.
 */
export function changeVoiceLines(_prompt: VoiceLeadingPrompt, change: ChangeResult): string[] {
  const owner = change.owner;
  if (!owner) return [];
  return voiceMoves(change.reference, owner).map((move, slot) => {
    const label = `Cuerda ${STRING_COUNT - move.string}`;
    const from = change.reference.tones[slot]?.note ?? '';
    if (move.delta === 0) return `${label}: ${from} se queda`;
    const to = owner.tones[slot]?.note ?? '';
    return `${label}: ${from} → ${to}, ${move.delta > 0 ? 'sube' : 'baja'} ${withUnit(Math.abs(move.delta))}`;
  });
}

export type StepState = 'open' | 'complete' | 'correct' | 'incorrect';

/** "C", "C ✓" or "C ✗" */
export function stepLabel(name: string, state: StepState): string {
  if (state === 'open') return name;
  return `${name} ${state === 'incorrect' ? '✗' : '✓'}`;
}

/**
 * What the board's marks mean for the change being shown. The dashed outline is the owner's chord, or the closest
 * voicing for it when the owner's chord was not a valid shape (`outlineIsClosest`).
 */
export function boardLegend(
  fromName: string,
  toName: string,
  withRecommended: boolean,
  outlineIsClosest: boolean,
): string {
  const outline = outlineIsClosest ? `la más cercana para tu ${fromName}` : `tu ${fromName}`;
  return `Contorno discontinuo: ${outline}. Puntos llenos: tu ${toName}.${withRecommended ? ' Azul: la más cercana.' : ''} Círculo rosa: notas que se quedan.`;
}
