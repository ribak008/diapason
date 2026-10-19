// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TheoryControls } from './Controls';

afterEach(cleanup);

describe('TheoryControls root options', () => {
  it('labels roots with the board spelling (Db, not C#)', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="names"
        onModeChange={() => {}}
      />,
    );
    const options = [...getByLabelText('Root note').querySelectorAll('option')];
    const byValue = (v: string) => options.find((o) => o.value === v)?.textContent;
    expect(options.map((o) => o.textContent)).toContain('Db');
    expect(options.map((o) => o.textContent)).not.toContain('C#');
    expect(byValue('2')).toBe('D');
    expect(byValue('9')).toBe('A');
    expect(byValue('1')).toBe('Db');
  });
});
