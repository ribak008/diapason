import indexHtml from '../../index.html?raw';
import packageText from '../../package.json?raw';
import capabilityText from '../../src-tauri/capabilities/default.json?raw';
import cargoText from '../../src-tauri/Cargo.toml?raw';
import tauriText from '../../src-tauri/tauri.conf.json?raw';
import { describe, expect, it } from 'vitest';
import viteConfig from '../../vite.config';

interface TauriConfig {
  productName: string;
  version: string;
  identifier: string;
  build: { frontendDist: string; devUrl: string; beforeDevCommand: string };
  app: { windows: { title: string }[]; security: { csp: string } };
  bundle: {
    active: boolean;
    publisher: string;
    targets: string[];
    windows: { nsis: { installMode: string; languages: string[] } };
  };
}

const pkg = JSON.parse(packageText) as { name: string; version: string };
const tauri = JSON.parse(tauriText) as TauriConfig;
const capability = JSON.parse(capabilityText) as { permissions: string[] };

describe('desktop shell configuration', () => {
  it('takes the version from package.json, which holds a semantic version', () => {
    expect(tauri.version).toBe('../package.json');
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('keeps the Rust package version equal to the package.json version', () => {
    const cargoVersion = /^version\s*=\s*"([^"]+)"/m.exec(cargoText)?.[1];
    expect(cargoVersion).toBe(pkg.version);
  });

  it('uses the same product name in the package, the config, the window and the page title', () => {
    expect(pkg.name).toBe('diappason');
    expect(tauri.productName).toBe('Diappason');
    expect(tauri.app.windows).toHaveLength(1);
    expect(tauri.app.windows[0]?.title).toBe('Diappason');
    expect(indexHtml).toContain('<title>Diappason</title>');
  });

  it('builds only a per-user NSIS installer from the production build', () => {
    expect(tauri.bundle.active).toBe(true);
    expect(tauri.bundle.targets).toEqual(['nsis']);
    expect(tauri.bundle.windows.nsis.installMode).toBe('currentUser');
    expect(tauri.bundle.windows.nsis.languages).toEqual(['Spanish']);
    expect(tauri.build.frontendDist).toBe('../dist');
  });

  it('uses a desktop identifier and a publisher distinct from the product name', () => {
    expect(tauri.identifier).toBe('com.diappason.desktop');
    expect(tauri.bundle.publisher).toBe('Diappason');
  });

  it('grants the main window only the core default permissions', () => {
    expect(capability.permissions).toEqual(['core:default']);
  });

  it('keeps the dev server on the fixed port the shell waits for', () => {
    expect(tauri.build.devUrl).toBe('http://localhost:1420');
    expect(tauri.build.beforeDevCommand).toContain('--port 1420 --strictPort');
  });

  it('keeps a local-only content security policy', () => {
    expect(tauri.app.security.csp).toBe("default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'");
  });

  it('keeps the Rust build output out of the Vite file watcher', () => {
    expect(viteConfig.server?.watch?.ignored).toEqual(['**/src-tauri/**']);
  });
});
