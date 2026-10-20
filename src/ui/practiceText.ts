import { ChordTone } from '../core/chords';
import { MAX_TRIAD_SPAN, PracticeInversion, PracticePrompt, PracticeQuality } from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';

const STRING_COUNT = STANDARD_GUITAR.strings.length;

export const QUALITY_NAMES: Readonly<Record<PracticeQuality, string>> = {
  maj: 'mayor',
  min: 'menor',
  dim: 'disminuido',
  aug: 'aumentado',
  majb5: 'mayor con 5.ª bemol',
};

export const INVERSION_NAMES: Readonly<Record<PracticeInversion, string>> = {
  root: 'posición fundamental',
  first: 'primera inversión',
  second: 'segunda inversión',
};

/** What the bass tone is, by its degree label relative to the chord root. */
const BASS_DESCRIPTIONS: Readonly<Record<string, string>> = {
  '3': 'la 3.ª mayor',
  b3: 'la 3.ª menor',
  '5': 'la 5.ª justa',
  b5: 'la 5.ª bemol',
  '#5': 'la 5.ª aumentada',
};

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** "Cuerda 5 (A), nota D": the string (guitarist numbering), its open note, and the chord root. */
export function promptTitle(prompt: PracticePrompt): string {
  return `Cuerda ${prompt.stringNumber} (${prompt.openNote}), nota ${prompt.note}`;
}

/** "Acorde mayor, primera inversión (la 3.ª mayor en el bajo)"; the hint appears only for inversions. */
export function promptBody(prompt: PracticePrompt, bass: ChordTone): string {
  const base = `Acorde ${QUALITY_NAMES[prompt.quality]}, ${INVERSION_NAMES[prompt.inversion]}`;
  if (prompt.inversion === 'root') return base;
  const description = BASS_DESCRIPTIONS[bass.degree];
  return description ? `${base} (${description} en el bajo)` : base;
}

/** "Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1)."; string numbers in guitarist numbering, lowest string first. */
export function markLegend(stringNumbers: readonly number[]): string {
  const head = stringNumbers.slice(0, -1).join(', ');
  const last = stringNumbers[stringNumbers.length - 1];
  return `Círculo rosa: la tríada pedida (cuerdas ${head} y ${last}).`;
}

/** "Cuerdas 6-5-4": the three strings of an adjacent-string set (core index of its lowest string), guitarist numbering, lowest string first. */
export function stringSetLabel(lowestString: number): string {
  const numbers = [0, 1, 2].map((slot) => STRING_COUNT - lowestString - slot);
  return `Cuerdas ${numbers.join('-')}`;
}

/** "Sin forma de hasta 5 trastes para la primera inversión en los primeros 12 trastes. Prueba con 24 trastes." */
export function emptyShapeText(inversion: PracticeInversion): string {
  return `Sin forma de hasta ${MAX_TRIAD_SPAN + 1} trastes para la ${INVERSION_NAMES[inversion]} en los primeros 12 trastes. Prueba con 24 trastes.`;
}

/** Status line before the first check of a prompt. */
export const CLICK_INSTRUCTION = 'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».';

/** Status line after a check. */
export const CHECK_CORRECT = 'Correcto.';
export const CHECK_INCORRECT = 'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».';
