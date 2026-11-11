import { describe, expect, it } from 'vitest';
import { judgeProgression } from '../core/voiceLeading';
import type { ChangeResult } from '../core/voiceLeading';
import { buildVoiceLeadingPrompt } from '../core/progressions';
import {
  CHECK_PROGRESSION,
  LISTEN_MINE,
  LISTEN_RECOMMENDED,
  RECOMMENDED_TAG,
  REPEAT_PROGRESSION,
  VOICE_LEADING_REMINDER,
  boardLegend,
  CHANGES_HINT,
  changeLine,
  changeVoiceLines,
  firstChordLine,
  progressionSubtitle,
  progressionTitle,
  stepLabel,
  stringSetLine,
} from './voiceLeadingText';

const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
const correct = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]], 12);
const wrong = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]], 12);

describe('voice-leading text', () => {
  it('joins the chord names in the title', () => {
    expect(progressionTitle(prompt)).toBe('C – F – G – C');
  });

  it('writes the subtitle with numerals, style and key', () => {
    expect(progressionSubtitle(prompt)).toBe('I–IV–V–I · típica de la música clásica · C mayor');
  });

  it('describes the string set and the starting inversion', () => {
    expect(stringSetLine(prompt)).toBe('Cuerdas 3-2-1 · empieza en C en primera inversión');
  });

  it('exposes the reminder', () => {
    expect(VOICE_LEADING_REMINDER).toBe(
      'Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.',
    );
  });

  it('names the forced first chord', () => {
    expect(firstChordLine(prompt)).toBe('El primer acorde debía ser C en primera inversión.');
  });

  it('describes a correct change with its moves', () => {
    expect(changeLine(prompt, correct.changes[0]!)).toBe(
      'C → F: correcto. Total: 3 trastes.',
    );
  });

  it('describes a wrong change against the closest one', () => {
    expect(changeLine(prompt, wrong.changes[1]!)).toBe(
      'F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).',
    );
  });

  it('describes an invalid chord by its ordinal', () => {
    const invalid = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 8], [9, 8, 8]], 12);
    expect(changeLine(prompt, invalid.changes[1]!)).toBe('Tu tercer acorde no es G.');
  });

  it('describes a change where voices go down and up', () => {
    const r = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]], 12);
    expect(changeLine(prompt, r.changes[1]!)).toBe('F → G: correcto. Total: 6 trastes.');
    expect(changeLine(prompt, r.changes[2]!)).toBe('G → C: correcto. Total: 3 trastes.');
  });

  it('puts the unit on the first number even when the first voice stays', () => {
    const base = correct.changes[0]!;
    const owner = {
      ...base.reference,
      positions: base.reference.positions.map((p, i) => (i === 1 ? { ...p, fret: p.fret + 1 } : p)),
    };
    const change: ChangeResult = { ...base, owner, ownerTotal: 1, minimum: 1, correct: true };
    expect(changeLine(prompt, change)).toBe('C → F: correcto. Total: 1 traste.');
  });

  it('lists one line per string with the from and to notes', () => {
    expect(changeVoiceLines(prompt, correct.changes[0]!)).toEqual([
      'Cuerda 3: E → F, sube 1 traste',
      'Cuerda 2: G → A, sube 2 trastes',
      'Cuerda 1: C se queda',
    ]);
  });

  it('lists going down and up, lowest string first', () => {
    const r = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]], 12);
    expect(changeVoiceLines(prompt, r.changes[1]!)).toEqual([
      'Cuerda 3: F → D, baja 3 trastes',
      'Cuerda 2: A → G, baja 2 trastes',
      'Cuerda 1: C → B, baja 1 traste',
    ]);
  });

  it('lists the owner moves of a wrong change', () => {
    expect(changeVoiceLines(prompt, wrong.changes[1]!)).toEqual([
      'Cuerda 3: F → B, baja 6 trastes',
      'Cuerda 2: A → D, baja 7 trastes',
      'Cuerda 1: C → G, baja 5 trastes',
    ]);
  });

  it('gives no string lines when the chord is not valid', () => {
    const invalid = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 8], [9, 8, 8]], 12);
    expect(changeVoiceLines(prompt, invalid.changes[1]!)).toEqual([]);
  });

  it('uses the singular for one fret and keeps a staying voice without arrow', () => {
    const base = correct.changes[0]!;
    const owner = {
      ...base.reference,
      positions: base.reference.positions.map((p, i) => (i === 1 ? { ...p, fret: p.fret + 1 } : p)),
    };
    const change: ChangeResult = { ...base, owner, ownerTotal: 1, minimum: 1, correct: true };
    const lines = changeVoiceLines(prompt, change);
    expect(lines[0]).toBe('Cuerda 3: E se queda');
    expect(lines[1]).toMatch(/^Cuerda 2: G → .+, sube 1 traste$/);
  });

  it('exposes the hint about clicking a change', () => {
    expect(CHANGES_HINT).toBe('Haz clic en un cambio para verlo en el diapasón.');
  });

  it('labels the steps by state', () => {
    expect(stepLabel('C', 'open')).toBe('C');
    expect(stepLabel('C', 'complete')).toBe('C ✓');
    expect(stepLabel('C', 'correct')).toBe('C ✓');
    expect(stepLabel('C', 'incorrect')).toBe('C ✗');
  });

  it('writes the board legend with and without the recommended voicing', () => {
    expect(boardLegend('F', 'G', false, false)).toBe('Contorno discontinuo: tu F. Puntos llenos: tu G. Círculo rosa: notas que se quedan.');
    expect(boardLegend('F', 'G', true, false)).toBe(
      'Contorno discontinuo: tu F. Puntos llenos: tu G. Azul: la más cercana. Círculo rosa: notas que se quedan.',
    );
  });

  it('says the outline is the closest voicing when the chord before was not valid', () => {
    expect(boardLegend('F', 'G', true, true)).toBe(
      'Contorno discontinuo: la más cercana para tu F. Puntos llenos: tu G. Azul: la más cercana. Círculo rosa: notas que se quedan.',
    );
  });

  it('exposes the button and heading copy', () => {
    expect([CHECK_PROGRESSION, REPEAT_PROGRESSION, LISTEN_MINE, LISTEN_RECOMMENDED, RECOMMENDED_TAG]).toEqual([
      'Comprobar progresión',
      'Repetir progresión',
      'Escuchar la mía',
      'Escuchar la recomendada',
      'La más cercana',
    ]);
  });

  it('keeps double accidentals of the key in the title', () => {
    expect(progressionTitle(buildVoiceLeadingPrompt(6, 'minor', 'minor-classical', 0, 'root'))).toBe('D#m – G#m – A# – D#m');
  });

  it('keeps double accidentals in the tone names of a change', () => {
    const sharp = buildVoiceLeadingPrompt(6, 'minor', 'minor-classical', 0, 'root');
    const r = judgeProgression(sharp, [[], [], [], []], 12);
    expect(changeLine(sharp, r.changes[1]!)).toBe('Tu tercer acorde no es A#.');
  });

  it('keeps double accidentals in the tone names of a correct change', () => {
    const sharp = buildVoiceLeadingPrompt(6, 'minor', 'minor-classical', 0, 'root');
    const chain = judgeProgression(sharp, [[], [], [], []], 12).recommendedChain;
    const marks = chain.map((shape) => shape.positions.map((position) => position.fret));
    const line = changeLine(sharp, judgeProgression(sharp, marks, 12).changes[2]!);
    expect(line).toMatch(/^A# → D#m: correcto\. /);
    expect(changeVoiceLines(sharp, judgeProgression(sharp, marks, 12).changes[2]!).join('|')).toMatch(/C##/);
  });

  it('keeps double accidentals on both sides of the arrow', () => {
    const sharp = buildVoiceLeadingPrompt(6, 'minor', 'minor-classical', 0, 'root');
    const chain = judgeProgression(sharp, [[], [], [], []], 12).recommendedChain;
    const marks = chain.map((shape) => shape.positions.map((position) => position.fret));
    const changes = judgeProgression(sharp, marks, 12).changes;
    expect(changeVoiceLines(sharp, changes[1]!)).toEqual([
      'Cuerda 6: D# → C##, baja 1 traste',
      'Cuerda 5: G# → E#, baja 3 trastes',
      'Cuerda 4: B → A#, baja 1 traste',
    ]);
    expect(changeVoiceLines(sharp, changes[2]!)[0]).toBe('Cuerda 6: C## → D#, sube 1 traste');
  });

  it('uses posición fundamental for a root-position start', () => {
    expect(stringSetLine(buildVoiceLeadingPrompt(0, 'major', 'major-classical', 0, 'root'))).toBe(
      'Cuerdas 6-5-4 · empieza en C en posición fundamental',
    );
  });
});
