import {
  EleventhChoice,
  ExtensionWarning,
  NinthChoice,
  SeventhChoice,
  ThirteenthChoice,
} from '../core/extensions';

/** Option texts of the chord builder selectors, one entry per choice (`none` first). */
export const SEVENTH_TEXT: Readonly<Record<SeventhChoice, string>> = {
  none: 'Ninguna',
  minor: 'Menor (b7)',
  major: 'Mayor (7)',
  diminished: 'Disminuida (bb7)',
};

export const NINTH_TEXT: Readonly<Record<NinthChoice, string>> = {
  none: 'Ninguna',
  flat: 'Bemol (b9)',
  natural: 'Natural (9)',
  sharp: 'Sostenida (#9)',
};

export const ELEVENTH_TEXT: Readonly<Record<EleventhChoice, string>> = {
  none: 'Ninguna',
  natural: 'Natural (11)',
  sharp: 'Sostenida (#11)',
};

export const THIRTEENTH_TEXT: Readonly<Record<ThirteenthChoice, string>> = {
  none: 'Ninguna',
  flat: 'Bemol (b13)',
  natural: 'Natural (13)',
};

export const WARNING_TEXT: Readonly<Record<ExtensionWarning, string>> = {
  'natural-11-over-major-third':
    'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.',
};
