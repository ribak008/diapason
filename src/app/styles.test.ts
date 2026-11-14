import indexHtml from '../../index.html?raw';
import mainText from '../main.tsx?raw';
// Relies on test.css.include in vite.config.ts: Vitest blanks CSS imports (including ?raw) otherwise.
const modules = import.meta.glob('./styles.css', { query: '?raw', import: 'default', eager: true });
import { describe, expect, it } from 'vitest';

const stylesText = modules['./styles.css'] as string;

describe('design tokens and global styles', () => {
  it('defines the redesign tokens', () => {
    const tokens = [
      '--panel-2', '--raised', '--faint', '--accent-soft', '--ok', '--ok-soft', '--bad', '--bad-soft',
      '--radius-s', '--radius-m', '--radius-l', '--ease', '--font',
    ];
    for (const token of tokens) expect(stylesText).toContain(`${token}:`);
    expect(stylesText).toContain('--ease: cubic-bezier(0.2, 0.8, 0.2, 1)');
    expect(stylesText).toContain("--font: 'Inter', system-ui, 'Segoe UI', sans-serif");
  });

  it('keeps the existing palette', () => {
    const palette = [
      '--bg: #0f1420', '--panel: #18202f', '--text: #e8edf5', '--muted: #9aa8bd', '--line: #3a4760',
      '--accent: #4cc2ff', '--gold: #ffd24a', '--root: #ffb347', '--dot: #8ee0a1', '--mark: #ff6fb5',
    ];
    for (const value of palette) expect(stylesText).toContain(value);
  });

  it('bundles the font locally', () => {
    expect(mainText).toContain('@fontsource/inter/latin-400.css');
    expect(mainText).toContain('@fontsource/inter/latin-700.css');
    for (const text of [stylesText, mainText, indexHtml]) expect(text).not.toContain('fonts.googleapis.com');
  });

  it('defines focus and reduced-motion rules', () => {
    expect(stylesText).toContain(':focus-visible');
    expect(stylesText).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('narrows the sidebar below 1000 px but keeps its names and options legible', () => {
    const start = stylesText.indexOf('@media (max-width: 999px)');
    expect(start).toBeGreaterThan(-1);
    let depth = 0;
    let end = start;
    for (let i = stylesText.indexOf('{', start); i < stylesText.length; i += 1) {
      if (stylesText[i] === '{') depth += 1;
      if (stylesText[i] === '}') depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
    const narrow = stylesText.slice(start, end);
    expect(narrow).toContain('grid-template-columns: 180px minmax(0, 1fr)');
    for (const hidden of ['.nav-name', '.brand-name', 'clip:', '.group-label { display: none']) {
      expect(narrow).not.toContain(hidden);
    }
    expect(stylesText).toMatch(/\.sidebar \.segmented button \{[^}]*white-space: nowrap/);
    expect(stylesText).not.toContain('overflow-wrap: anywhere');
  });

  it('stacks the voice-leading result lines inside their pill', () => {
    expect(stylesText).toMatch(/\.voice-results \.pill \{[^}]*flex-direction: column/);
    expect(stylesText).toMatch(/\.voice-results \.pill \{[^}]*align-items: flex-start/);
  });

  it('sizes the page title above the prompt title', () => {
    expect(stylesText).toMatch(/\.practice-header h2 \{[^}]*font-size: 1\.75rem/);
    expect(stylesText).toMatch(/\.practice-title \{[^}]*font-size: 1\.6rem/);
    expect(stylesText).toMatch(/\.interval-name \{[^}]*font-size: 1\.6rem/);
  });

  it('draws no box for an empty feedback live region', () => {
    expect(stylesText).toMatch(/\.feedback:empty \{[^}]*padding: 0[^}]*border: 0/);
    // Only the correct and incorrect tones get an icon, so an empty neutral banner has none.
    expect(stylesText).not.toMatch(/\.feedback-neutral::before/);
  });

  it('restarts the banner animation on a tone change with one keyframe per tone', () => {
    expect(stylesText).toMatch(/\.feedback-correct \{[^}]*animation: feedback-pop-correct/);
    expect(stylesText).toMatch(/\.feedback-incorrect \{[^}]*animation: feedback-pop-incorrect/);
    expect(stylesText).toContain('@keyframes feedback-pop-correct');
    expect(stylesText).toContain('@keyframes feedback-pop-incorrect');
  });

  it('registers --ratio so the score ring can transition', () => {
    expect(stylesText).toMatch(/@property --ratio \{[^}]*syntax: '<number>'/);
    expect(stylesText).toMatch(/\.score-ring \{[^}]*transition: --ratio/);
  });

  it('defines .practice-score once', () => {
    expect(stylesText.match(/^\.practice-score \{/gm)).toHaveLength(1);
  });

  it('styles the wound strings and the octave frets', () => {
    expect(stylesText).toMatch(/\.fretboard \.string-line\.wound \{[^}]*stroke: #b8a98a/);
    expect(stylesText).toMatch(/\.fretboard \.fret-line\.octave \{[^}]*stroke: #8d9ab0[^}]*stroke-width: 3/);
    expect(stylesText).toMatch(/\.fretboard \.fret-number\.octave \{[^}]*font-weight: 700/);
  });

  it('does not override the string width', () => {
    const rule = stylesText.match(/\.fretboard \.string-line \{([^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).not.toContain('stroke-width');
    expect(stylesText).not.toMatch(/\.string-line\.wound \{[^}]*stroke-width/);
  });

  it('pops the dots in', () => {
    expect(stylesText).toContain('@keyframes dot-pop');
    const rule = stylesText.match(/\.fretboard \.note-dot \{([^}]*)\}/);
    expect(rule).not.toBeNull();
    const animation = (rule?.[1] ?? '').match(/animation: dot-pop ([\d.]+)s/);
    expect(animation).not.toBeNull();
    expect(Number(animation?.[1])).toBeLessThanOrEqual(0.4);
  });

  it('keeps the shape band wider than the dots so it stays visible', () => {
    const rule = stylesText.match(/\.fretboard \.shape-outline \{([^}]*)\}/);
    const width = Number((rule?.[1] ?? '').match(/stroke-width: ([\d.]+)/)?.[1]);
    expect(width).toBeGreaterThanOrEqual(2 * 13 + 6);
  });

  it('haloes shape tags with the board colour', () => {
    expect(stylesText).toMatch(/\.fretboard \.shape-tag \{[^}]*stroke: var\(--panel-2\)/);
  });
});
