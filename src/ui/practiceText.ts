import { ChordTone } from '../core/chords';
import {
  MAX_OPEN_TRIAD_SPAN,
  MAX_TRIAD_SPAN,
  PracticeInversion,
  PracticePrompt,
  PracticeQuality,
  StringTriple,
  TriadLayout,
} from '../core/practice';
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

export const LAYOUT_NAMES: Readonly<Record<TriadLayout, string>> = {
  closed: 'cerrada',
  open: 'abierta',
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

/** The title split so the requested note can be highlighted: `{ head: "Cuerda 5, nota ", note: "D" }`. */
export function promptTitleParts(prompt: PracticePrompt): { head: string; note: string } {
  return { head: `Cuerda ${prompt.stringNumber}, nota `, note: prompt.note };
}

/** "Cuerda 5, nota D": the string (guitarist numbering) and the chord root. */
export function promptTitle(prompt: PracticePrompt): string {
  const { head, note } = promptTitleParts(prompt);
  return head + note;
}

/** The body split so the chord quality can be highlighted: `{ head: "Acorde ", quality: "mayor", tail: ", primera inversión (...)" }`. */
export function promptBodyParts(
  prompt: PracticePrompt,
  bass: ChordTone,
): { head: string; quality: string; tail: string } {
  const base = `, ${INVERSION_NAMES[prompt.inversion]}`;
  const description = prompt.inversion === 'root' ? undefined : BASS_DESCRIPTIONS[bass.degree];
  return {
    head: 'Acorde ',
    quality: QUALITY_NAMES[prompt.quality],
    tail: description ? `${base} (${description} en el bajo)` : base,
  };
}

/** "Acorde mayor, primera inversión (la 3.ª mayor en el bajo)"; the hint appears only for inversions. */
export function promptBody(prompt: PracticePrompt, bass: ChordTone): string {
  const { head, quality, tail } = promptBodyParts(prompt, bass);
  return head + quality + tail;
}

/**
 * Which triad is asked for: "Tríada abierta en las cuerdas 5-4-2" (the root's string and the inversion do not
 * decide the set of an open triad), or "Tríada cerrada en cuerdas seguidas" when both layouts are practised.
 */
export function layoutLine(prompt: PracticePrompt, bothLayouts: boolean): string | null {
  if (prompt.layout === 'open') return `Tríada abierta en las cuerdas ${stringNumbers(prompt.strings)}`;
  return bothLayouts ? 'Tríada cerrada en cuerdas seguidas' : null;
}

/** Shown while the settings leave no triad to ask for. */
export const NO_PROMPT_TEXT =
  'Con estos ajustes no hay ninguna tríada posible. Activa otro tipo de acorde, inversión o grupo de cuerdas.';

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

/** "5-4-2": guitarist numbering, lowest string first. */
const stringNumbers = (strings: StringTriple): string => strings.map((string) => STRING_COUNT - string).join('-');

/** "Cuerdas 5-4-2": the strings of an open triad. */
export function openStringSetLabel(strings: StringTriple): string {
  return `Cuerdas ${stringNumbers(strings)}`;
}

/**
 * "Sin forma de hasta 5 trastes para la primera inversión en los primeros 12 trastes. Prueba con 24 trastes."
 * With `existsHigher` false the shape is missing on the whole neck, so 24 frets are not suggested.
 */
export function emptyShapeText(
  inversion: PracticeInversion,
  layout: TriadLayout = 'closed',
  existsHigher = true,
): string {
  const reach = (layout === 'open' ? MAX_OPEN_TRIAD_SPAN : MAX_TRIAD_SPAN) + 1;
  const base = `Sin forma de hasta ${reach} trastes para la ${INVERSION_NAMES[inversion]}`;
  return existsHigher
    ? `${base} en los primeros 12 trastes. Prueba con 24 trastes.`
    : `${base} en este grupo de cuerdas.`;
}

/** Status line before the first check of a prompt. */
export const CLICK_INSTRUCTION = 'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».';

/** Status line after a check. */
export const CHECK_CORRECT = 'Correcto.';
export const CHECK_INCORRECT = 'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».';
