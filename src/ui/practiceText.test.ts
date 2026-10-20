import { describe, expect, it } from 'vitest';
import { buildPrompt, answerFor } from '../core/practice';
import {
  CHECK_CORRECT,
  CHECK_INCORRECT,
  CLICK_INSTRUCTION,
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  emptyShapeText,
  markLegend,
  promptBody,
  promptBodyParts,
  promptTitle,
  promptTitleParts,
  stringSetLabel,
} from './practiceText';

describe('practice wording', () => {
  it('names the chord types and inversions in Spanish', () => {
    expect(QUALITY_NAMES).toEqual({
      maj: 'mayor',
      min: 'menor',
      dim: 'disminuido',
      aug: 'aumentado',
      majb5: 'mayor con 5.ª bemol',
    });
    expect(INVERSION_NAMES).toEqual({
      root: 'posición fundamental',
      first: 'primera inversión',
      second: 'segunda inversión',
    });
  });

  it('capitalizes only the first letter', () => {
    expect(capitalize('mayor con 5.ª bemol')).toBe('Mayor con 5.ª bemol');
  });

  it('writes the title with the string number and the root, without the open note', () => {
    expect(promptTitle(buildPrompt(1, 5, 'maj', 'root'))).toBe('Cuerda 5, nota D');
    expect(promptTitle(buildPrompt(4, 3, 'maj', 'root'))).toBe('Cuerda 2, nota D');
  });

  it('splits the title into a head and the requested note', () => {
    expect(promptTitleParts(buildPrompt(1, 5, 'maj', 'root'))).toEqual({ head: 'Cuerda 5, nota ', note: 'D' });
  });

  it('splits the body so the chord quality can be highlighted', () => {
    const prompt = buildPrompt(1, 5, 'maj', 'first');
    const bass = answerFor(prompt).bass;
    const parts = promptBodyParts(prompt, bass);
    expect(parts).toEqual({ head: 'Acorde ', quality: 'mayor', tail: ', primera inversión (la 3.ª mayor en el bajo)' });
    expect(parts.head + parts.quality + parts.tail).toBe(promptBody(prompt, bass));
  });

  it('highlights a multi-word quality as one piece', () => {
    const prompt = buildPrompt(1, 5, 'majb5', 'root');
    expect(promptBodyParts(prompt, answerFor(prompt).bass).quality).toBe('mayor con 5.ª bemol');
  });

  it('writes the body, with the bass hint only for inversions', () => {
    const body = (q: Parameters<typeof buildPrompt>[2], i: Parameters<typeof buildPrompt>[3]) => {
      const prompt = buildPrompt(1, 5, q, i);
      return promptBody(prompt, answerFor(prompt).bass);
    };
    expect(body('maj', 'root')).toBe('Acorde mayor, posición fundamental');
    expect(body('maj', 'first')).toBe('Acorde mayor, primera inversión (la 3.ª mayor en el bajo)');
    expect(body('maj', 'second')).toBe('Acorde mayor, segunda inversión (la 5.ª justa en el bajo)');
    expect(body('min', 'first')).toBe('Acorde menor, primera inversión (la 3.ª menor en el bajo)');
    expect(body('dim', 'second')).toBe('Acorde disminuido, segunda inversión (la 5.ª bemol en el bajo)');
    expect(body('aug', 'second')).toBe('Acorde aumentado, segunda inversión (la 5.ª aumentada en el bajo)');
    expect(body('majb5', 'second')).toBe(
      'Acorde mayor con 5.ª bemol, segunda inversión (la 5.ª bemol en el bajo)',
    );
  });
});

describe('markLegend', () => {
  it('names the three strings of the marked triad, lowest string first', () => {
    expect(markLegend([3, 2, 1])).toBe('Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).');
    expect(markLegend([6, 5, 4])).toBe('Círculo rosa: la tríada pedida (cuerdas 6, 5 y 4).');
  });
});

describe('stringSetLabel', () => {
  it('names the three strings of each set in guitarist numbering, lowest string first', () => {
    expect([0, 1, 2, 3].map(stringSetLabel)).toEqual([
      'Cuerdas 6-5-4',
      'Cuerdas 5-4-3',
      'Cuerdas 4-3-2',
      'Cuerdas 3-2-1',
    ]);
  });
});

describe('emptyShapeText', () => {
  it('names the inversion that has no shape, in lower case', () => {
    expect(emptyShapeText('first')).toBe(
      'Sin forma de hasta 5 trastes para la primera inversión en los primeros 12 trastes. Prueba con 24 trastes.',
    );
    expect(emptyShapeText('root')).toBe(
      'Sin forma de hasta 5 trastes para la posición fundamental en los primeros 12 trastes. Prueba con 24 trastes.',
    );
    expect(emptyShapeText('second')).toBe(
      'Sin forma de hasta 5 trastes para la segunda inversión en los primeros 12 trastes. Prueba con 24 trastes.',
    );
  });
});

describe('check wording', () => {
  it('words the instruction and the two results of a check', () => {
    expect(CLICK_INSTRUCTION).toBe('Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».');
    expect(CHECK_CORRECT).toBe('Correcto.');
    expect(CHECK_INCORRECT).toBe(
      'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».',
    );
  });
});
