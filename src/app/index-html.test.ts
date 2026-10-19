import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';

describe('index.html', () => {
  it('declares Spanish as the page language', () => {
    expect(html).toContain('<html lang="es">');
  });
});
