import { KeySignature } from '../core/keys';

const NOUNS = {
  sharps: ['sostenido', 'sostenidos'],
  flats: ['bemol', 'bemoles'],
} as const;

/** "sin alteraciones", "1 sostenido", "2 sostenidos", "1 bemol", "5 bemoles". */
export function signatureCount(signature: KeySignature): string {
  if (signature.count === 0) return 'sin alteraciones';
  const [singular, plural] = NOUNS[signature.type === 'sharps' ? 'sharps' : 'flats'];
  return `${signature.count} ${signature.count === 1 ? singular : plural}`;
}

/** Count plus the accidentals, e.g. "1 sostenido: F#". */
export function signatureDetail(signature: KeySignature): string {
  if (signature.count === 0) return 'Sin alteraciones';
  return `${signatureCount(signature)}: ${signature.accidentals.join(', ')}`;
}
