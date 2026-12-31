import { pitchClassOf, preferredNoteName } from '../core/notes';
import { STRING_HZ, type Verdict } from '../core/tuner';
import { STANDARD_GUITAR } from '../core/tuning';
import type { MicrophoneProblem } from './microphone';

/** The number a guitarist uses: string 1 is the thinnest. Index 0 is the lowest string. */
export const stringNumber = (string: number): number => STRING_HZ.length - string;

export const stringNote = (string: number): string => preferredNoteName(pitchClassOf(STANDARD_GUITAR.strings[string]!));

export function centsText(cents: number): string {
  const shown = Math.round(cents) || 0; // `|| 0` turns -0 into 0
  return `${shown > 0 ? '+' : ''}${shown} ${Math.abs(shown) === 1 ? 'cent' : 'cents'}`;
}

const TITLES: Record<Verdict, string> = {
  flat: 'Aprieta la clavija',
  tuned: 'Afinada',
  sharp: 'Afloja la clavija',
};

export const verdictTitle = (verdict: Verdict): string => TITLES[verdict];

export function verdictDetail(verdict: Verdict, cents: number): string {
  if (verdict === 'tuned') return centsText(cents);
  return `${verdict === 'flat' ? 'Está grave' : 'Está aguda'}: ${centsText(cents)}`;
}

export function readingText(string: number, cents: number): string {
  const target = STRING_HZ[string]!;
  const heard = target * 2 ** (cents / 1200);
  return `Cuerda ${stringNumber(string)} · ${heard.toFixed(1)} Hz · objetivo ${target.toFixed(1)} Hz`;
}

export const tunedCountText = (tuned: readonly boolean[]): string =>
  `${tuned.filter(Boolean).length} de ${tuned.length} cuerdas afinadas`;

/** The chosen input is gone, but there may be others. */
export const INPUT_GONE_TEXT = 'La entrada elegida ya no está disponible. Inténtalo de nuevo con la predeterminada.';

export const PROBLEM_TEXT: Record<MicrophoneProblem, string> = {
  denied:
    'El micrófono está bloqueado. Permite su uso para Diappason y revisa en Windows: Configuración, Privacidad y seguridad, Micrófono.',
  missing: 'No se encontró ninguna entrada de audio. Conecta un micrófono o una interfaz de audio.',
  busy: 'Otro programa puede estar usando el micrófono. Ciérralo e inténtalo de nuevo.',
  disconnected: 'La entrada de audio se desconectó. Vuelve a conectarla e inténtalo de nuevo.',
  unavailable: 'El micrófono no está disponible en este equipo.',
};
