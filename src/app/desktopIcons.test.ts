import icon128 from '../../src-tauri/icons/128x128.png?inline';
import icon128x2 from '../../src-tauri/icons/128x128@2x.png?inline';
import icon32 from '../../src-tauri/icons/32x32.png?inline';
import iconIco from '../../src-tauri/icons/icon.ico?inline';
import iconSvg from '../../design/icon.svg?raw';
import tauriText from '../../src-tauri/tauri.conf.json?raw';
import { describe, expect, it } from 'vitest';

/** The bytes of a `data:` URL produced by Vite's `?inline` import. */
const bytesOf = (dataUrl: string): Uint8Array => {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
};
const be32 = (bytes: Uint8Array, at: number): number =>
  ((bytes[at] ?? 0) << 24) | ((bytes[at + 1] ?? 0) << 16) | ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0);
/** Width and height from the IHDR chunk of a PNG file. */
const pngSize = (dataUrl: string) => {
  const bytes = bytesOf(dataUrl);
  expect(Array.from(bytes.slice(1, 4))).toEqual([0x50, 0x4e, 0x47]); // "PNG"
  return { width: be32(bytes, 16), height: be32(bytes, 20) };
};

const files = import.meta.glob('../../src-tauri/icons/*', { query: '?url', import: 'default' });
const listed = (JSON.parse(tauriText) as { bundle: { icon: string[] } }).bundle.icon;

describe('desktop icons', () => {
  it('has a file for every icon listed in tauri.conf.json', () => {
    expect(listed.length).toBeGreaterThan(0);
    for (const path of listed) expect(Object.keys(files), path).toContain(`../../src-tauri/${path}`);
  });

  it('has PNG icons of the sizes their names promise', () => {
    expect(pngSize(icon32)).toEqual({ width: 32, height: 32 });
    expect(pngSize(icon128)).toEqual({ width: 128, height: 128 });
    expect(pngSize(icon128x2)).toEqual({ width: 256, height: 256 });
  });

  it('has a Windows icon that holds several sizes', () => {
    const bytes = bytesOf(iconIco);
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0, 0, 1, 0]); // ICO header: type 1
    expect((bytes[4] ?? 0) + ((bytes[5] ?? 0) << 8)).toBeGreaterThanOrEqual(4);
  });

  it('keeps the source of the icons as a 1024 by 1024 SVG', () => {
    expect(iconSvg).toContain('viewBox="0 0 1024 1024"');
    expect(iconSvg).toContain('width="1024"');
    expect(iconSvg).toContain('height="1024"');
  });
});
