// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { STRING_HZ } from '../core/tuner';
import { pluckedSignal } from '../test/pluckedSignal';
import { MicrophoneError, type MicrophoneProblem } from '../ui/microphone';
import { PracticePanel } from '../ui/PracticePanel';
import { Tuner } from '../ui/Tuner';
import { PROBLEM_TEXT } from '../ui/tunerText';
import { VoiceLeadingPanel } from '../ui/VoiceLeadingPanel';
import { App } from './App';

afterEach(cleanup);

/** Picks an option of a segmented control (radiogroup) by clicking its radio. */
const MODE_LABELS: Record<string, string> = {
  names: 'Nombres de notas',
  degrees: 'Grados de la escala',
  intervals: 'Intervalos',
};
function choose(group: 'Trastes' | 'Etiquetas', option: string) {
  const name = group === 'Etiquetas' ? (MODE_LABELS[option] ?? option) : option;
  fireEvent.click(within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name }));
}


/** Whole English words that must never appear in what a person reads or hears. */
const ENGLISH =
  /\b(chords?|explorer|scales?|notes|frets?|strings?|open|degrees?|triads?|sevenths?|signature|relative|sharps?|flats?|major|minor|tends?|back to|detected|root|labels?|intervals?|circle|harmony|click|stable|clear|voicing|the|and|with|of|for|why|what|are|guitar|fretboard|nut|muted|unset|cycle|single|mode|keys?|information|tones|names?|stays|home|tonic|dominant|subdominant|neighbou?rs?|functions?|inversions?|position|bass|detail|other|ideas on|also|written|fifths?|leading|practice|answer|show|next|correct|wrong|score|diminished|augmented)\b/i;

/** Text nodes joined with a space (so sibling elements keep their word edges) plus every aria-label. */
function readableText(container: HTMLElement): string[] {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    parts.push(node.nodeValue ?? '');
  }
  const texts = [parts.join(' ')];
  container.querySelectorAll('[aria-label]').forEach((el) => {
    texts.push(el.getAttribute('aria-label') ?? '');
  });
  return texts;
}

function expectNoEnglish(container: HTMLElement, where: string) {
  for (const text of readableText(container)) {
    const match = text.match(ENGLISH);
    const context = match ? text.slice(Math.max(0, (match.index ?? 0) - 30), (match.index ?? 0) + 40) : '';
    expect(match?.[0], `${where}: English word near "${context}"`).toBeUndefined();
  }
}

/** Clicks every degree, then every idea of that degree, scanning after each click. */
function sweepDegrees(
  container: HTMLElement,
  getByLabelText: (label: string) => HTMLElement,
  labels: string[],
): number {
  let ideasClicked = 0;
  for (const label of labels) {
    fireEvent.click(getByLabelText(label));
    expectNoEnglish(container, `explorer, ${label}`);
    const ideaButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.degree-ideas li button'),
    );
    for (const button of ideaButtons) {
      fireEvent.click(button);
      ideasClicked += 1;
      expectNoEnglish(container, `explorer, ${label}, idea ${button.textContent ?? ''}`);
    }
  }
  return ideasClicked;
}

describe('the interface is in Spanish', () => {
  it('has no English words in the notes and scales tab', () => {
    const { container } = render(<App />);
    expectNoEnglish(container, 'notes tab');
  });

  it('has no English words in the chord detector, empty and with a chord', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expectNoEnglish(container, 'chord tab (empty)');
    fireEvent.click(getByLabelText('Cuerda 5 (A), traste 3'));
    fireEvent.click(getByLabelText('Cuerda 4 (D), traste 2'));
    fireEvent.click(getByLabelText('Cuerda 3 (G), al aire'));
    expectNoEnglish(container, 'chord tab (with notes)');
  });

  it('has no English words in the key explorer, major and minor, with a chord chosen', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    expectNoEnglish(container, 'explorer, C major');
    fireEvent.click(getByLabelText('Grado V'));
    expectNoEnglish(container, 'explorer, degree V');
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    expectNoEnglish(container, 'explorer, chord chosen');
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expectNoEnglish(container, 'explorer, E minor');
    fireEvent.click(getByLabelText('Grado v'));
    expectNoEnglish(container, 'explorer, minor degree');
    fireEvent.click(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)'));
    expectNoEnglish(container, 'explorer, F# major');
  });

  it('has no English words in any degree or idea of C major', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    const clicked = sweepDegrees(container, getByLabelText, [
      'Grado I',
      'Grado ii',
      'Grado iii',
      'Grado IV',
      'Grado V',
      'Grado vi',
      'Grado vii°',
    ]);
    expect(clicked).toBe(23);
  });

  it('has no English words in any degree or idea of A minor', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    fireEvent.click(getByLabelText('A menor, sin alteraciones'));
    const clicked = sweepDegrees(container, getByLabelText, [
      'Grado i',
      'Grado ii°',
      'Grado III',
      'Grado iv',
      'Grado v',
      'Grado VI',
      'Grado VII',
    ]);
    expect(clicked).toBe(17);
  });

  it('has no English words in any idea of F# major and D# minor, where raised roots fall back to plain names', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    fireEvent.click(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)'));
    const major = sweepDegrees(container, getByLabelText, [
      'Grado I',
      'Grado ii',
      'Grado iii',
      'Grado IV',
      'Grado V',
      'Grado vi',
      'Grado vii°',
    ]);
    expect(major).toBe(23);
    fireEvent.click(getByLabelText('D# menor, 6 sostenidos (también Eb menor)'));
    const minor = sweepDegrees(container, getByLabelText, [
      'Grado i',
      'Grado ii°',
      'Grado III',
      'Grado iv',
      'Grado v',
      'Grado VI',
      'Grado VII',
    ]);
    expect(minor).toBe(17);
  });
});

/** Small deterministic generator (linear congruential) so the scan visits many different prompts. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('the practice tab is in Spanish', () => {
  it('has no English words in the tab inside the app', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
    expectNoEnglish(container, 'practice tab (hidden answer)');
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expectNoEnglish(container, 'practice tab (revealed)');
  });

  it('has no English words across many prompts, hidden, checked and revealed', () => {
    const { container, getByRole } = render(
      <PracticePanel labelMode="names" fretCount={12} random={seeded(7)} />,
    );
    for (let i = 0; i < 40; i++) {
      expectNoEnglish(container, `prompt ${i} (hidden)`);
      // The open positions of strings 6, 5 and 4: three marked notes that are almost never the answer.
      const hits = container.querySelectorAll('.fretboard .hit');
      for (const index of [0, 13, 26]) fireEvent.click(hits[index] as Element);
      fireEvent.click(getByRole('button', { name: 'Comprobar' }));
      expectNoEnglish(container, `prompt ${i} (checked)`);
      fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
      expectNoEnglish(container, `prompt ${i} (revealed)`);
      fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    }
  }, 30000);

  it('has no English words with open triads on, nor when no triad fits the settings', () => {
    const { container, getByRole, getByLabelText } = render(
      <PracticePanel labelMode="names" fretCount={12} random={seeded(11)} />,
    );
    fireEvent.click(getByLabelText('Abiertas'));
    for (let i = 0; i < 20; i++) {
      fireEvent.click(getByRole('button', { name: 'Siguiente' }));
      expectNoEnglish(container, `both layouts, prompt ${i}`);
    }
    for (const name of ['Cerradas', 'Mayor', 'Menor', 'Disminuido', 'Aumentado', 'Primera inversión', 'Segunda inversión']) {
      fireEvent.click(getByLabelText(name));
    }
    for (const set of ['6-5-3', '6-4-3', '6-4-2', '5-4-2', '5-3-1', '4-3-1', '4-2-1']) {
      fireEvent.click(getByLabelText(`Cuerdas ${set}`));
    }
    expect((getByRole('button', { name: 'Siguiente' }) as HTMLButtonElement).disabled).toBe(true);
    expectNoEnglish(container, 'no possible triad');
  }, 30000);

  it('has no English words in the result of a right check', () => {
    // A constant 0.25 draws string 5 (A), fret 3 = C, minor, root position: C Eb G on frets 3 / 1 / open.
    const { container, getByRole, getByLabelText } = render(
      <PracticePanel labelMode="names" fretCount={12} random={() => 0.25} />,
    );
    expect(container.querySelector('.practice-title')?.textContent).toBe('Cuerda 5, nota C');
    for (const name of ['Cuerda 5 (A), traste 3', 'Cuerda 4 (D), traste 1', 'Cuerda 3 (G), al aire']) {
      fireEvent.click(getByLabelText(name));
    }
    fireEvent.click(getByRole('button', { name: 'Comprobar' }));
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Correcto.');
    expectNoEnglish(container, 'practice tab (right check)');
  });
});

describe('the triad recognition tab is in Spanish', () => {
  it('has no English words in the tab inside the app', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    expectNoEnglish(container, 'recognition tab');
  });

  it('has no English words after answering and checking, with feedback and every mode', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    const [firstType] = within(getByRole('group', { name: 'Tipo' })).getAllByRole('button');
    const [firstInversion] = within(getByRole('group', { name: 'Inversión' })).getAllByRole('button');
    fireEvent.click(firstType as Element);
    fireEvent.click(firstInversion as Element);
    expectNoEnglish(container, 'recognition tab (answer chosen)');
    fireEvent.click(getByRole('button', { name: 'Comprobar' }));
    expectNoEnglish(container, 'recognition tab (checked)');
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expectNoEnglish(container, 'recognition tab (next round)');
  });
});

describe('the triad explorer tab is in Spanish', () => {
  it('has no English words in the tab, for every chord type, string set, label mode and fret count', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expectNoEnglish(container, 'triad tab (default)');
    for (const fretCount of ['12', '24']) {
      choose('Trastes', fretCount);
      for (const mode of ['names', 'degrees', 'intervals']) {
        choose('Etiquetas', mode);
        for (const quality of ['maj', 'min', 'dim', 'aug', 'majb5']) {
          fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: quality } });
          for (const set of ['0', '1', '2', '3']) {
            fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: set } });
            expectNoEnglish(container, `triad tab, ${fretCount} frets, ${mode}, ${quality}, set ${set}`);
          }
        }
      }
    }
  });

  it('has no English words in the empty-state line of an inversion without a shape', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major on strings 6-5-4 has no root position on 12 frets
    expect(container.querySelectorAll('.triad-empty')).toHaveLength(1);
    expectNoEnglish(container, 'triad tab (empty state)');
  });
});

describe('the interval practice tab is in Spanish', () => {
  it('has no English words on any of 40 random prompts', () => {
    const { container, getByRole, getByText, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    expectNoEnglish(container, 'interval tab (first prompt)');
    fireEvent.click(getByLabelText('Temporizador'));
    expectNoEnglish(container, 'interval tab (timer on)');
    for (let i = 0; i < 40; i++) {
      fireEvent.click(getByText('Siguiente'));
      expectNoEnglish(container, `interval tab (prompt ${i + 2})`);
    }
  });
});

describe('the chord builder tab is in Spanish', () => {
  it('has no English words in the tab, for every base type, every extension choice, label mode and fret count', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expectNoEnglish(container, 'builder tab (default)');
    const selectors: ReadonlyArray<readonly [string, readonly string[]]> = [
      ['Séptima', ['minor', 'major', 'diminished']],
      ['Novena', ['flat', 'natural', 'sharp']],
      ['Oncena', ['natural', 'sharp']],
      ['Trecena', ['flat', 'natural']],
    ];
    for (const fretCount of ['12', '24']) {
      choose('Trastes', fretCount);
      for (const mode of ['names', 'degrees', 'intervals']) {
        choose('Etiquetas', mode);
        for (const quality of ['maj', 'min', 'dim', 'aug', 'majb5']) {
          fireEvent.change(getByLabelText('Tipo base'), { target: { value: quality } });
          for (const [label, values] of selectors) {
            for (const value of values) {
              fireEvent.change(getByLabelText(label), { target: { value } });
              expectNoEnglish(container, `builder tab, ${fretCount} frets, ${mode}, ${quality}, ${label} ${value}`);
            }
            fireEvent.change(getByLabelText(label), { target: { value: 'none' } });
          }
        }
      }
    }
  });

  it('has no English words in the clash warning of the natural 11th', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Oncena'), { target: { value: 'natural' } });
    expect(container.querySelectorAll('.builder-warning')).toHaveLength(1);
    expectNoEnglish(container, 'builder tab (warning)');
  });
});

describe('the voice-leading tab is in Spanish', () => {
  it('has no English words across 25 prompts, before and after the check, in every result', () => {
    const { container, getByRole, getByLabelText } = render(
      <VoiceLeadingPanel
        labelMode="names"
        fretCount={12}
        settings={{ stringSets: [3] }}
        onSettingsChange={() => {}}
        score={{ correct: 0, total: 0 }}
        onScoreChange={() => {}}
        streak={0}
        onStreakChange={() => {}}
        random={seeded(11)}
        createPlayer={() => null}
      />,
    );
    for (let i = 0; i < 25; i++) {
      expectNoEnglish(container, `voice prompt ${i} (before marking)`);
      const steps = container.querySelectorAll<HTMLButtonElement>('.voice-step');
      expect(steps.length, `prompt ${i} has chord steps`).toBeGreaterThan(1);
      for (const step of Array.from(steps)) {
        fireEvent.click(step);
        for (const name of ['Cuerda 3 (G), al aire', 'Cuerda 2 (B), al aire', 'Cuerda 1 (E), al aire']) {
          fireEvent.click(getByLabelText(name));
        }
      }
      fireEvent.click(getByRole('button', { name: 'Comprobar progresión' }));
      expectNoEnglish(container, `voice prompt ${i} (checked)`);
      const results = container.querySelectorAll<HTMLButtonElement>('.voice-results button');
      expect(results.length, `prompt ${i} lists the changes`).toBeGreaterThan(0);
      for (const button of Array.from(results)) {
        fireEvent.click(button);
        expectNoEnglish(container, `voice prompt ${i} (change ${button.textContent ?? ''})`);
      }
      fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    }
  }, 120000);

  it('has no English words in the tab inside the app, in every label mode', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    for (const mode of ['names', 'degrees', 'intervals']) {
      choose('Etiquetas', mode);
      expectNoEnglish(container, `voice tab, ${mode}`);
    }
  });
});

describe('the tuner is in Spanish', () => {
  it('has no English words in the tab inside the app', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Afinador' }));
    expectNoEnglish(container, 'tuner tab');
  });

  it.each([-20, 0, 20])('has no English words in a reading at %d cents', async (cents) => {
    const samples = pluckedSignal(STRING_HZ[1]! * 2 ** (cents / 1200));
    const { container, getByRole, findByText } = render(
      <Tuner
        input={null}
        onInputChange={() => {}}
        openMicrophone={async () => ({ sampleRate: 48000, read: () => samples, inputs: async () => [], close: () => {} })}
        createPlayer={() => ({ play: () => {}, stop: () => {}, dispose: () => {} })}
      />,
    );
    await act(async () => void fireEvent.click(getByRole('button', { name: 'Activar micrófono' })));
    expectNoEnglish(container, 'tuner, listening');
    await findByText(/^Cuerda 5 ·/);
    expectNoEnglish(container, `tuner, ${cents} cents`);
    fireEvent.click(getByRole('button', { name: 'Oír el tono de la cuerda 5' }));
    expectNoEnglish(container, 'tuner, reference tone');
  });

  it.each(Object.keys(PROBLEM_TEXT) as MicrophoneProblem[])('has no English words in the problem "%s"', async (problem) => {
    const { container, getByRole } = render(
      <Tuner
        input={null}
        onInputChange={() => {}}
        openMicrophone={async () => {
          throw new MicrophoneError(problem);
        }}
      />,
    );
    await act(async () => void fireEvent.click(getByRole('button', { name: 'Activar micrófono' })));
    expect(getByRole('alert')).toBeDefined();
    expectNoEnglish(container, `tuner, ${problem}`);
  });
});

const OLD_ENGLISH = [
  'Guitar fretboard', 'Mode', 'Key information', 'Interval', 'Function', 'Tonic', 'Dominant',
  'Subdominant', 'Note names', '1st inversion', 'Other bass note', 'Ideas on V',
  'Back to the key', 'Chord detector', 'Key explorer', 'Notes & scales', 'Degree V',
  'Tends to: I', 'Tones of Gaug', 'String 5 (B), fret 3', 'Clear voicing', 'Root note',
  'Single note (no scale)', 'G major, 1 sharp', 'Detected chord', 'Circle of fifths',
  'Harmony of the key', 'What are IV and V for?',
  'Chords', 'Keys', 'Triads', 'Sevenths', 'Inversions', 'Functions', 'Strings', 'Fifths',
  'Label', 'Also written as', 'Leading tone',
  'Show answer', 'Next', 'Practice', 'Correct', 'Wrong', 'Score: 3 of 5', 'Diminished chord',
  'Augmented chord',
  'Mark the three notes of the triad and press Check.',
  'Incorrect. Fix the notes and check again, or press Show answer.',
  'Triad explorer', 'Chord type', 'String set', 'Strings 6-5-4',
  'No shape within 5 frets for the first inversion on this string set.',
];

const SPANISH = [
  'Volver a la tonalidad', 'Detector de acordes', 'Explorador de tonalidad', 'Grado V',
  'Tonalidad', 'Marcar tríadas', 'Explorar', 'Practicar', 'Secciones',
  'Tiende a: I', 'Notas de Gaug', 'Cuerda 2 (B), traste 3', 'Borrar digitación', 'Nota raíz',
  'Una sola nota (sin escala)', 'G mayor, 1 sostenido', '¿Para qué sirven IV y V?',
  'Notas y escalas', 'Armonía de la tonalidad', 'Diapasón de guitarra', 'Círculo de quintas',
  'Acorde detectado', 'Dominante (V).', 'Subdominante', 'Tónica', 'Intervalo', 'Función',
  'Relativa', 'Armadura', 'Grados', 'Séptima de V: G7', 'estable, no necesita resolver',
  'Posición fundamental', 'Primera inversión', 'Otra nota en el bajo', 'Detalle del acorde',
  'Modo', 'Etiquetas', 'Trastes', 'Escala', 'Pentatónica mayor', 'Gaug', 'Amaj7', 'Bdim7',
  'A menor, sin alteraciones',
  'Llave', 'Cuerdas', 'Acordes', 'Tríadas', 'Inversiones', 'Quintas', 'Sensible',
  'También se escribe Gb mayor',
  'Práctica', 'Mostrar respuesta', 'Comprobar', 'Correcto.', 'Siguiente', 'Tipos de acorde',
  'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».',
  'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».',
  'Inversiones', 'Respuesta', 'Nota en el bajo: D', 'Aciertos: 3 de 5', 'Cuerda 5, nota D',
  'Acorde mayor con 5.ª bemol, segunda inversión (la 5.ª bemol en el bajo)',
  'Ejercicio de práctica', 'Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).',
  'Raíz', 'Tipo de acorde', 'Grupo de cuerdas', 'Cuerdas 6-5-4', 'Explorador de tríadas', 'Mayor con 5.ª bemol',
  'Conducción de voces', 'Comprobar progresión', 'Repetir progresión', 'Escuchar la mía',
  'Escuchar la recomendada',
  'Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.',
  'C → F: correcto. Total: 3 trastes.',
  'Cuerda 4: C# → A#, baja 3 trastes', 'Cuerda 3: E → D#, baja 1 traste', 'Cuerda 3: D# se queda',
  'Haz clic en un cambio para verlo en el diapasón.',
  'F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).',
  'Tu tercer acorde no es G.', 'El primer acorde debía ser C en primera inversión.',
  'Contorno discontinuo: tu C. Puntos llenos: tu F. Azul: la más cercana. Círculo rosa: notas que se quedan.',
  'Contorno discontinuo: la más cercana para tu F. Puntos llenos: tu G. Azul: la más cercana. Círculo rosa: notas que se quedan.',
  'i–VII–VI–V · la cadencia andaluza (V mayor) · A menor',
  'ii–V–I · típica del jazz (aquí en tríadas) · C mayor',
  'I–IV–I–V · típica del rock y el folk · C mayor',
  'Constructor de acordes', 'Tipo base', 'Séptima', 'Novena', 'Oncena', 'Trecena', 'Ninguna', 'Disminuida (bb7)',
  'Sostenida (#11)', 'Natural (13)', 'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.',
  'Sin forma de hasta 5 trastes para la primera inversión en los primeros 12 trastes. Prueba con 24 trastes.',
];

function definitionList(term: string): HTMLElement {
  const dl = document.createElement('dl');
  const dt = document.createElement('dt');
  dt.textContent = term;
  const dd = document.createElement('dd');
  dd.textContent = 'C D E';
  dl.append(dt, dd);
  return dl;
}

describe('the guard itself', () => {
  it('sees word edges between adjacent elements', () => {
    const english = readableText(definitionList('Notes')).join(' | ');
    expect(english).toMatch(/\bNotes C D E\b/);
    expect(english).toMatch(ENGLISH);
    expect(readableText(definitionList('Notas')).join(' | ')).not.toMatch(ENGLISH);
  });

  it.each(OLD_ENGLISH)('detects the old English string %j', (text) => {
    expect(text).toMatch(ENGLISH);
  });

  it.each(SPANISH)('does not flag the Spanish string %j', (text) => {
    expect(text.match(ENGLISH)?.[0]).toBeUndefined();
  });
});
