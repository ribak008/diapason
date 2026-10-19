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
