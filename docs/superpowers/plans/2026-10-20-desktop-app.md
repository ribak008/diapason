# Desktop App (Tauri) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Diappason into a normal Windows program: its own window and icon, started from the desktop or the Start menu, installed and uninstalled with one per-user NSIS installer, without a browser or a dev server.

**Architecture:** A Tauri 2 shell in `src-tauri/` inside this repository loads the production build (`dist/`, produced by the existing `npm run build`); `src/core`, `src/ui` and `src/app` do not change. The Rust side is the minimal `tauri::Builder::default().run(generate_context!())`; everything else is configuration (`tauri.conf.json`), a generated icon set and two npm scripts. A small Vitest test keeps the version, the product name, the window title, the bundle target and the icon files consistent.

**Tech Stack:** Tauri 2 (`@tauri-apps/cli` ^2 as a dev dependency, crates `tauri` 2 and `tauri-build` 2), Rust stable (MSVC), NSIS (downloaded by the Tauri CLI), Vite 8, Vitest 5, TypeScript 7.

**Spec:** `docs/superpowers/specs/2026-10-20-desktop-app-design.md` (approved by the owner on 2026-10-20; it fulfils decisions D1 and D7 of `2026-10-19-diapason-design.md`). Read `docs/superpowers/STATUS.md` for conventions and process. Every Tauri key and Rust file below was checked against the current Tauri 2 documentation (Context7 library `/tauri-apps/tauri-docs`) and then proven by applying this plan to a scratch copy of the project and building it (results in "Verification results" below).

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root in the Bash tool. Work branch: `feat/desktop-app` (based on `main`, tag `v0.1.0`). Do not switch branches. Do not push.
- **Rust is not on the default PATH of the Bash tool.** Every command that runs `tauri`, `cargo` or `rustc` must be preceded in the same shell call by `export PATH="$PATH:<project-root>/.cargo/bin"`. Installed and checked on 2026-10-20: Rust 1.99.1 (`stable-x86_64-pc-windows-msvc`), Visual Studio Build Tools 17.14 with the C++ workload, Node 24. WebView2 comes with Windows 11.
- Scratch scripts and renders go in the session scratchpad, never inside the project. Below, `$SCRATCH` is that directory (set it in each shell call, for example `SCRATCH=/c/Users/<you>/AppData/Local/Temp/claude/<session>/scratchpad`).
- **Baseline before this plan: 29 test files / 881 tests passing**, `npx tsc --noEmit` clean, `npm run build` ok. Expected totals after each task (computed by applying this plan to a scratch copy and running the suite, `tsc` and the build): Task 1 = 30 files / 888 tests, Task 2 = 31 / 892, Task 3 = 31 / 892 (no code), Task 4 = 31 / 892 (docs only). New files: `src/app/desktop.test.ts` (7 tests), `src/app/desktopIcons.test.ts` (4 tests). `npm run dev` and the 881 existing tests do not change.
- Spec section 2 (copy exactly): product name `Diappason`; identifier `com.diappason.app`; installer = one NSIS `.exe`, per-user (`installMode: "currentUser"`, no administrator rights), installer language Spanish, no `.msi`; unsigned (SmartScreen shows "Windows protegió su PC"; the owner chooses "Más información" and "Ejecutar de todas formas"); window `Diappason`, 1280 x 800, minimum 900 x 600, resizable, centred; fixed dev port 1420 (`npm run dev -- --port 1420 --strictPort`, `devUrl` `http://localhost:1420`); CSP `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'`; `version` read from `package.json`; the installer is named `Diappason_0.1.0_x64-setup.exe` under `src-tauri/target/release/bundle/nsis/`.
- Spec section 3 (out of scope, do not add): auto-update, code signing, macOS and Linux builds, Microsoft Store, system tray, native menus, file access, saved progress, any change to the app's behaviour.
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** Spanish appears only where the spec quotes it (the installer language and the SmartScreen texts).
- Strict TDD where there is code: write the failing test, see it fail for the expected reason, implement, see it pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`.
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution** (this overrides any default attribution instruction). Do not run the installer. Never commit `src-tauri/target/`, `src-tauri/gen/` or `dist/`.
- Line endings: `vite.config.ts`, `README.md`, `CHANGELOG.md`, `docs/MAINTENANCE.md` and `docs/superpowers/STATUS.md` use CRLF; make every edit to them with the Edit tool (never rewrite them whole). `package.json` and `.gitignore` use LF.

## Review Focus

The failure modes most likely to bite, most likely first. Each one has a pinning test or a check in the task named at the end of its line.

1. **The CSP breaks the built app.** A white window and no error on screen is the classic result. Checked in the real built app: the page URL inside the window is `http://tauri.localhost/`, the six tabs render, the dark background and the styles apply (inline `style` attributes need `'unsafe-inline'`, which the CSP allows), and the WebView2 console shows no violation. The policy is pinned by a test and the render is checked by script (Task 1 test "keeps a local-only content security policy"; Task 3 steps 6 and 7).
2. **Port 1420, `--strictPort` and Vite on Windows.** If 1420 is busy `tauri dev` fails instead of moving to another port (on purpose: the shell waits for exactly that URL). Vite 8 binds `[::1]:1420` (IPv6) and the shell still reaches `http://localhost:1420`, proven by `tauri dev` opening a window titled `Diappason`. `tauri dev` needs the Vite server, which `beforeDevCommand` starts; the Rust build output must not be watched by it. Pinned by "keeps the dev server on the fixed port the shell waits for" and "keeps the Rust build output out of the Vite file watcher" (Task 1); the dev run is Task 3 step 8.
3. **Version drift.** `tauri.conf.json` reads the version from `package.json` (path `../package.json`), so the installer name and the program version cannot drift from it; `src-tauri/Cargo.toml` has its own `version` that nothing reads at build time and that can silently go stale. Pinned by "takes the version from package.json ..." and "keeps the Rust package version equal to the package.json version" (Task 1).
4. **Icons missing or of the wrong size.** `tauri build` fails on Windows without `icons/icon.ico`; a hand-edited icon list can name files that do not exist; a wrongly generated icon is blurry at 32 x 32. Pinned by the icon tests (Task 2: every listed file exists, the PNG sizes are 32, 128 and 256, the `.ico` holds several sizes, the source is 1024 x 1024) and by looking at the 32 x 32 render (Task 2 step 6).
5. **Long first build and the size of `target/`.** The first `desktop:build` downloads and compiles about 340 crates and downloads NSIS: it took 2 min 13 s here (the spec guessed 5 to 15 minutes) and needs network access; `src-tauri/target/` is 1.2 GB after a release build and 3.3 GB after a dev build too (plus about 340 MB of cargo registry in the user profile). It must stay ignored by git and by Vite's watcher. Also the first unsigned installer shows the SmartScreen warning. Checked in Task 3 step 4 and documented in Task 4.

### Verification results (the plan was applied to a scratch copy of the project on 2026-10-20)

- `npm test` after Task 2: 31 files / 892 tests; `npx tsc --noEmit` clean; `npm run build` ok (about 267 kB of JavaScript, as before).
- `npm run desktop:build`: **2 min 13 s** end to end on a cold Rust cache (Rust compile 2 min 03 s). Produced `src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe`, **1,982,260 bytes (1.89 MiB)**; `diappason.exe` is 8,985,088 bytes. `src-tauri/target/` is **1.2 GB** (`release`), **3.3 GB** after `tauri dev` added a debug build (`debug` 2.1 GB). Cargo registry in the user profile: about 342 MB. The Tauri CLI downloaded `nsis-3.13.zip` and `nsis_tauri_utils.dll` on the first build (network needed once).
- Built `diappason.exe` launched for 5 seconds: the process stayed alive, `MainWindowTitle` was **`Diappason`**, the WebView2 page was `http://tauri.localhost/` titled `Diappason`; the window was 1280x800; the six tabs rendered ("Notas y escalas", "Detector de acordes", "Explorador de tonalidad", "Práctica", "Tríadas", "Constructor de acordes"), the body background was `rgb(15, 20, 32)` (`--bg`), and there were no exceptions, errors or CSP violations in 9 DevTools events (page reloaded with logging on). The process was stopped; the installer was not run.
- `tauri dev` (debug profile): first compile 1 min 16 s, Vite listened on `[::1]:1420`, `http://localhost:1420/` answered 200 and the window title was `Diappason`. Stopped; port 1420 was free afterwards.
- Icon: 32 x 32 render is readable (blue D, orange root dot and green dots visible).

### Discrepancies between the spec and reality (none changes a decision)

- **The identifier ends in `.app`.** `tauri build` prints `Warn The bundle identifier "com.diappason.app" ... ends with ".app". This is not recommended because it conflicts with the application bundle extension on macOS.` It is a warning only; the Windows build and installer are fine, and macOS is out of scope. The plan keeps `com.diappason.app` exactly as agreed (spec section 2 and open item 1). If the owner prefers another identifier (for example `com.diappason.desktop`), it must be changed before the first installer is shared (Question 1 of the owner).
- **Build time and size.** Spec section 7 predicts 5 to 15 minutes for the first build; measured 2 min 13 s. `target/` is 1.2 GB for the release build (the spec says "several GB", true once a dev build exists).
- **`tauri icon` makes more than the spec lists.** It also writes `icons/android/` and `icons/ios/` (mobile, out of scope). The plan ignores them in `.gitignore` and deletes them, and the `bundle.icon` list names four files (`32x32.png`, `128x128.png`, `128x128@2x.png`, `icon.ico`); `icon.icns` and the `Square*Logo.png` files are generated and committed but not listed (Windows needs only the `.ico`).
- **Spec section 8 test.** Because `version` is the path `../package.json`, the config version cannot differ from `package.json` by construction; the test pins that path and adds the check that can really drift (`Cargo.toml`), plus the page title, the NSIS-only target, the per-user install, the port, the CSP, the icon files and the Vite watcher setting.
- **Test totals.** Spec section 2 says "the existing 881 tests do not change"; true. The suite grows to 892 with the 11 new tests (spec section 7 says "881 tests, no change" for the existing ones).
- **Installer language.** `"languages": ["Spanish"]` is accepted by the Tauri CLI and NSIS builds the installer; the plan did not run the installer, so the Spanish wording is for the owner to confirm at acceptance.
- **The launch check needs a second look at the content.** A process with a window titled `Diappason` does not prove the page rendered (a CSP failure leaves a white window with the same title), so Task 3 also reads the page through WebView2's remote-debugging port.

---

## File Structure

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | `@tauri-apps/cli` dev dependency; scripts `tauri`, `desktop:dev`, `desktop:build` (Task 1) |
| `.gitignore` | `src-tauri/target/`, `src-tauri/gen/` (Task 1); the generated mobile icon folders (Task 2) |
| `vite.config.ts` | `server.watch.ignored` for `src-tauri` (Task 1) |
| `src-tauri/Cargo.toml`, `build.rs`, `tauri.conf.json`, `capabilities/default.json`, `src/main.rs`, `src/lib.rs` | the minimal shell (Task 1) |
| `src/app/desktop.test.ts` | version, name, title, bundle, port, CSP and watcher checks (Task 1) |
| `design/icon.svg`, `src-tauri/icons/*` | the icon source and the generated sizes (Task 2) |
| `src/app/desktopIcons.test.ts` | the icon files exist and have the right sizes (Task 2) |
| `src-tauri/Cargo.lock` | generated by the first build, committed (Task 3) |
| `docs/MAINTENANCE.md`, `docs/superpowers/STATUS.md`, `CHANGELOG.md`, `README.md`, `docs/superpowers/specs/2026-10-20-desktop-app-design.md`, this plan | Task 4 documentation |

---

### Task 1: The Tauri scaffold and the configuration test

**Files:**
- Create: `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src-tauri/src/main.rs`, `src-tauri/src/lib.rs`
- Modify: `package.json`, `package-lock.json` (by npm), `.gitignore`, `vite.config.ts`
- Test: `src/app/desktop.test.ts`

**Interfaces:**
- Consumes: the existing `index.html` (`<title>Diappason</title>`), `package.json` (`name` `diappason`, `version` `0.1.0`), `vite.config.ts`.
- Produces: the npm scripts `tauri` (pass-through to the CLI), `desktop:dev` (`tauri dev`), `desktop:build` (`tauri build`); the Rust package `diappason` with library `diappason_lib` exposing `pub fn run()`; `src-tauri/tauri.conf.json` listing four icon files under `src-tauri/icons/` that Task 2 creates. Task 3 builds with these.

- [ ] **Step 1: Write the failing test**

Create `src/app/desktop.test.ts`:

```ts
import indexHtml from '../../index.html?raw';
import packageText from '../../package.json?raw';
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
  bundle: { active: boolean; targets: string[]; windows: { nsis: { installMode: string } } };
}

const pkg = JSON.parse(packageText) as { name: string; version: string };
const tauri = JSON.parse(tauriText) as TauriConfig;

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
    expect(tauri.build.frontendDist).toBe('../dist');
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
```

(The test reads files with Vite's `?raw` import because `tsconfig.json` limits `types` to `vite/client`, so `node:fs` is not typed; `tsc` and Vitest both accept `?raw`.)

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/app/desktop.test.ts`
Expected: FAIL, the suite does not load: `Error: ENOENT: no such file or directory, open '...\src-tauri\Cargo.toml'` (the path printed may differ), `Test Files 1 failed (1)`, `Tests no tests`.

- [ ] **Step 3: Install the CLI, write the shell and the configuration**

Run (installs the Tauri CLI as a dev dependency; expected result `@tauri-apps/cli` `^2.12.3` or a newer 2.x in `devDependencies`, and `package-lock.json` updated):

```bash
npm install --save-dev @tauri-apps/cli@^2
```

In `package.json`, replace:

```json
    "typecheck": "tsc --noEmit"
```

with:

```json
    "typecheck": "tsc --noEmit",
    "tauri": "tauri",
    "desktop:dev": "tauri dev",
    "desktop:build": "tauri build"
```

In `.gitignore`, replace:

```text
*.mp4
```

with:

```text
*.mp4
src-tauri/target/
src-tauri/gen/
```

In `vite.config.ts`, replace:

```ts
  plugins: [react()],
```

with:

```ts
  plugins: [react()],
  server: { watch: { ignored: ['**/src-tauri/**'] } },
```

Create `src-tauri/Cargo.toml`:

```toml
[package]
name = "diappason"
version = "0.1.0"
description = "Diappason: a guitar fretboard study app"
edition = "2021"

[lib]
name = "diappason_lib"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
```

Create `src-tauri/build.rs`:

```rust
fn main() {
    tauri_build::build()
}
```

Create `src-tauri/src/main.rs`:

```rust
// Hides the extra console window that Windows opens for release builds. Do not remove.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    diappason_lib::run()
}
```

Create `src-tauri/src/lib.rs`:

```rust
/// Opens the window that shows the web build (`dist/`, or the dev server in `tauri dev`).
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Diappason");
}
```

Create `src-tauri/capabilities/default.json`:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Minimal permissions for the main window: the core defaults only.",
  "windows": ["main"],
  "permissions": ["core:default"]
}
```

Create `src-tauri/tauri.conf.json`:

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Diappason",
  "version": "../package.json",
  "identifier": "com.diappason.app",
  "build": {
    "beforeDevCommand": "npm run dev -- --port 1420 --strictPort",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "Diappason",
        "width": 1280,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "resizable": true,
        "center": true
      }
    ],
    "security": {
      "csp": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'"
    }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis"],
    "icon": ["icons/32x32.png", "icons/128x128.png", "icons/128x128@2x.png", "icons/icon.ico"],
    "windows": {
      "nsis": {
        "installMode": "currentUser",
        "languages": ["Spanish"]
      }
    }
  }
}
```

Notes on the keys (all verified): `version` accepts a path to a `package.json`; the window `label` `main` is what `capabilities/default.json` targets; `core:default` is the minimal permission set; `bundle.windows.nsis.languages` takes NSIS language names and `installMode: "currentUser"` installs without administrator rights. The `.app` ending of the identifier makes `tauri build` print a macOS warning (see the discrepancies above); ignore it.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/app/desktop.test.ts` (expected: 7 tests pass), then `npm test` (expected: 30 files, 888 tests pass), `npx tsc --noEmit` (no output) and `npm run build` (ok).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json .gitignore vite.config.ts src-tauri/Cargo.toml src-tauri/build.rs src-tauri/tauri.conf.json src-tauri/capabilities/default.json src-tauri/src/main.rs src-tauri/src/lib.rs src/app/desktop.test.ts
git commit -m "feat: add the Tauri desktop shell scaffold and its configuration test"
```

---

### Task 2: The icon

**Files:**
- Create: `design/icon.svg`, `src-tauri/icons/*` (generated: 17 files)
- Modify: `.gitignore`
- Test: `src/app/desktopIcons.test.ts`

**Interfaces:**
- Consumes (Task 1): `bundle.icon` in `src-tauri/tauri.conf.json` (`icons/32x32.png`, `icons/128x128.png`, `icons/128x128@2x.png`, `icons/icon.ico`).
- Produces: `design/icon.svg` (the single source), the generated icon set under `src-tauri/icons/` that Task 3's build needs (`icon.ico` is mandatory on Windows). Replacing the icon later is: edit `design/icon.svg`, run `npx tauri icon design/icon.svg`, commit.

- [ ] **Step 1: Write the failing test**

Create `src/app/desktopIcons.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/app/desktopIcons.test.ts`
Expected: FAIL, the suite does not load: `Error: ENOENT: no such file or directory, open '...\src-tauri\icons\128x128.png'`, `Tests no tests`.

- [ ] **Step 3: Write the icon source**

Create `design/icon.svg` (1024 x 1024; colours are the tokens of `src/app/styles.css`: `--bg` `#0f1420`, `--line` `#3a4760`, `--muted` `#9aa8bd`, `--dot` `#8ee0a1`, `--root` `#ffb347`, `--accent` `#4cc2ff`). XML comments must not contain two hyphens in a row, so the comments name the tokens without the `--` prefix; the letter is a path so no font is needed:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <title>Diappason</title>
  <!-- Colours are the tokens of src/app/styles.css: bg, line, muted, dot, root and accent. -->
  <rect width="1024" height="1024" rx="224" fill="#0f1420"/>
  <!-- Fretboard: six strings and the nut on the left, three fret lines on the right. -->
  <g stroke="#3a4760" stroke-width="10" stroke-linecap="round">
    <line x1="130" y1="250" x2="930" y2="250"/>
    <line x1="130" y1="355" x2="930" y2="355"/>
    <line x1="130" y1="460" x2="930" y2="460"/>
    <line x1="130" y1="564" x2="930" y2="564"/>
    <line x1="130" y1="669" x2="930" y2="669"/>
    <line x1="130" y1="774" x2="930" y2="774"/>
    <line x1="690" y1="250" x2="690" y2="774"/>
    <line x1="800" y1="250" x2="800" y2="774"/>
    <line x1="910" y1="250" x2="910" y2="774"/>
  </g>
  <line x1="130" y1="250" x2="130" y2="774" stroke="#9aa8bd" stroke-width="22" stroke-linecap="round"/>
  <!-- A triad: two notes in the dot green and the root in the root orange. -->
  <circle cx="745" cy="355" r="42" fill="#8ee0a1"/>
  <circle cx="855" cy="564" r="42" fill="#ffb347"/>
  <circle cx="745" cy="669" r="42" fill="#8ee0a1"/>
  <!-- The letter D, drawn as a path so the icon does not depend on a font. -->
  <path fill="#4cc2ff" fill-rule="evenodd" d="M200 230H440C600 230 690 340 690 512C690 684 600 794 440 794H200ZM325 346V678H420C500 678 560 620 560 512C560 404 500 346 420 346Z"/>
</svg>
```

- [ ] **Step 4: Render the SVG and look at it**

Run (renders the icon at 512, 128, 64 and 32 pixels in headless Edge; the PNG goes to the scratchpad, outside the project):

```bash
SCRATCH=<project-root>/AppData/Local/Temp/claude/<project-slug>/bb8423ae-f5e5-48de-88b9-46161dfa832d/scratchpad
mkdir -p "$SCRATCH/render"
SVG="file:///<project-root>/design/icon.svg"
cat > "$SCRATCH/render/page.html" <<EOF
<body style="margin:0;background:#444"><img src="$SVG" width="512" height="512"><img src="$SVG" width="128" height="128"><img src="$SVG" width="64" height="64"><img src="$SVG" width="32" height="32"></body>
EOF
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --screenshot="$(cygpath -w "$SCRATCH/render/preview.png")" --window-size=800,520 "file:///$(cygpath -m "$SCRATCH/render/page.html")"
```

Expected: `... bytes written to file ...preview.png`. Open `$SCRATCH/render/preview.png` with the Read tool. Expected picture: a dark rounded square, a big blue D over six dim strings with a light nut on the left, two green dots and one orange dot on the right, and at 32 x 32 the D and the dots still readable. If the PNG shows broken-image icons, the SVG is not valid XML (look for `--` inside a comment).

- [ ] **Step 5: Generate the icon set and keep only what is needed**

Run (the generator also writes mobile folders, which this desktop-only project ignores):

```bash
export PATH="$PATH:<project-root>/.cargo/bin"
printf 'src-tauri/icons/android/\nsrc-tauri/icons/ios/\n' >> .gitignore
npx tauri icon design/icon.svg
rm -r src-tauri/icons/android src-tauri/icons/ios
ls src-tauri/icons
```

Expected `ls`: `128x128.png`, `128x128@2x.png`, `32x32.png`, `64x64.png`, `Square107x107Logo.png`, `Square142x142Logo.png`, `Square150x150Logo.png`, `Square284x284Logo.png`, `Square30x30Logo.png`, `Square310x310Logo.png`, `Square44x44Logo.png`, `Square71x71Logo.png`, `Square89x89Logo.png`, `StoreLogo.png`, `icon.icns`, `icon.ico`, `icon.png` (17 files, about 170 KB). `128x128@2x.png` is 256 x 256 and `icon.png` is 512 x 512.

If `.gitignore` already ends without a newline, check with `tail -c 20 .gitignore` that the two appended paths are on their own lines.

- [ ] **Step 6: Look at the generated 32 x 32 icon**

Open `src-tauri/icons/32x32.png` with the Read tool. Expected: the same picture at 32 x 32, with a recognisable D and visible dots. If it is unreadable, simplify `design/icon.svg` (fewer lines, bigger letter), regenerate and look again.

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run src/app/desktopIcons.test.ts` (expected: 4 tests pass), then `npm test` (expected: 31 files, 892 tests pass), `npx tsc --noEmit` (no output) and `npm run build` (ok).

- [ ] **Step 8: Commit**

```bash
git status --short
git add .gitignore design/icon.svg src-tauri/icons src/app/desktopIcons.test.ts
git commit -m "feat: add the Diappason icon and generate the desktop icon set"
```

Expected `git status --short` before the add: ` M .gitignore`, `?? design/`, `?? src-tauri/icons/`, `?? src/app/desktopIcons.test.ts` (no `android` or `ios` folders).

---

### Task 3: First build, launch check and packaging verification

**Files:**
- Create: `src-tauri/Cargo.lock` (written by the first build)
- Scratch (outside the project): `$SCRATCH/launch.ps1`, `$SCRATCH/cdp.mjs`

**Interfaces:**
- Consumes (Tasks 1 and 2): the scripts `desktop:build` and `desktop:dev`, `src-tauri/`, the icons.
- Produces: the installer `src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe`, the committed `Cargo.lock`, and the measured numbers (build time, sizes) that Task 4 records.

- [ ] **Step 1: Check the toolchain**

Run:

```bash
export PATH="$PATH:<project-root>/.cargo/bin"
cargo --version && rustc --version && npx tauri --version
```

Expected: `cargo 1.99.1 ...`, `rustc 1.99.1 ...`, `tauri-cli 2.12.3` (or a newer 2.x). If `cargo` is not found, the PATH export is missing.

- [ ] **Step 2: Confirm the web side is still green**

Run: `npm test` (expected: 31 files, 892 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok).

- [ ] **Step 3: Build the installer**

Run (the first run downloads and compiles about 340 crates and downloads NSIS, so it needs network access; the measured time was 2 min 13 s, allow up to 15 minutes; set the Bash timeout to 600000 ms and run in the background if needed):

```bash
export PATH="$PATH:<project-root>/.cargo/bin"
time npm run desktop:build
```

Expected tail of the output: `Finished `release` profile [optimized] target(s) in ...`, `Built application at: ...\src-tauri\target\release\diappason.exe`, `Running makensis to produce ...\Diappason_0.1.0_x64-setup.exe`, `Finished 1 bundle at: ...\Diappason_0.1.0_x64-setup.exe (1.89 MiB)`. A line starting `Warn The bundle identifier "com.diappason.app" ... ends with ".app"` is expected and harmless (see the discrepancies). Note the real elapsed time.

- [ ] **Step 4: Record the output paths and sizes**

Run:

```bash
ls -l src-tauri/target/release/bundle/nsis/ src-tauri/target/release/diappason.exe
du -sh src-tauri/target
git status --short
```

Expected: one `.exe` named `Diappason_0.1.0_x64-setup.exe` of about 1.98 MB (1,982,260 bytes here), `diappason.exe` of about 9 MB, `target` about 1.2 GB, and `git status --short` shows only `?? src-tauri/Cargo.lock` (`target/`, `gen/` and `dist/` are ignored). Note the numbers for Task 4.

- [ ] **Step 5: Write the launch scripts (scratchpad)**

Run:

```bash
SCRATCH=<project-root>/AppData/Local/Temp/claude/<project-slug>/bb8423ae-f5e5-48de-88b9-46161dfa832d/scratchpad
cat > "$SCRATCH/launch.ps1" <<'EOF'
# Launches the built program for 5 seconds, reports the window title, then stops it. Run from the project root.
$exe = (Resolve-Path 'src-tauri\target\release\diappason.exe').Path
$p = Start-Process -FilePath $exe -PassThru
Start-Sleep -Seconds 5
$p.Refresh()
"HasExited: $($p.HasExited)"
"Title: [$($p.MainWindowTitle)]"
Stop-Process -Id $p.Id -Force
Start-Sleep -Seconds 1
"Still running after stop: $([bool](Get-Process -Id $p.Id -ErrorAction SilentlyContinue))"
EOF
cat > "$SCRATCH/cdp.mjs" <<'EOF'
// Starts the built program with WebView2 remote debugging on, reloads the page with logging on and prints what the
// page rendered and any error or content-security-policy violation. Usage: node cdp.mjs <path to diappason.exe>
import { spawn } from 'node:child_process';
const port = 9334;
const child = spawn(process.argv[2], [], {
  env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}` },
  stdio: 'ignore',
});
await new Promise((resolve) => setTimeout(resolve, 4000));
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const socket = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((resolve) => (socket.onopen = resolve));
let nextId = 0;
const waiting = new Map();
const events = [];
socket.onmessage = (message) => {
  const data = JSON.parse(message.data);
  if (data.id && waiting.has(data.id)) waiting.get(data.id)(data);
  else events.push(data);
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId;
    waiting.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true })).result.result.value;
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.reload');
await new Promise((resolve) => setTimeout(resolve, 3000));
console.log('url:', await evaluate('location.href'));
console.log('title:', await evaluate('document.title'));
console.log('h1:', await evaluate('document.querySelector("h1")?.textContent'));
console.log('tabs:', await evaluate('JSON.stringify([...document.querySelectorAll("[role=tab]")].map((t) => t.textContent))'));
console.log('window size:', await evaluate('innerWidth + "x" + innerHeight'));
console.log('body background:', await evaluate('getComputedStyle(document.body).backgroundColor'));
const bad = events.filter(
  (event) =>
    /exceptionThrown|violat|Refused|Content Security/i.test(JSON.stringify(event)) ||
    (event.method === 'Log.entryAdded' && event.params.entry.level === 'error'),
);
console.log('devtools events:', events.length, 'errors or violations:', bad.length);
for (const event of bad) console.log(JSON.stringify(event).slice(0, 300));
socket.close();
child.kill();
process.exit(0);
EOF
```

- [ ] **Step 6: Launch the built program and check the process and the window title**

A window appears briefly on the owner's screen. Do not run the installer. Run:

```bash
powershell -NoProfile -File "$(cygpath -w "$SCRATCH/launch.ps1")"
```

Expected exactly:

```text
HasExited: False
Title: [Diappason]
Still running after stop: False
```

If `HasExited` is `True`, run the exe from a terminal to see the error (a missing WebView2 runtime is the usual cause); if the title is empty, the window did not open.

- [ ] **Step 7: Check that the page really rendered (the CSP check)**

Run:

```bash
node "$(cygpath -w "$SCRATCH/cdp.mjs")" "$(cygpath -w "$PWD/src-tauri/target/release/diappason.exe")"
powershell -NoProfile -Command "Get-Process diappason -ErrorAction SilentlyContinue | Stop-Process -Force"
```

Expected:

```text
url: http://tauri.localhost/
title: Diappason
h1: Diappason
tabs: ["Notas y escalas","Detector de acordes","Explorador de tonalidad","Práctica","Tríadas","Constructor de acordes"]
window size: 1280x800
body background: rgb(15, 20, 32)
devtools events: 9 errors or violations: 0
```

(`devtools events` may be a slightly different small number; `errors or violations` must be 0.) If the tabs are missing or a violation is printed, the CSP broke the app: do not edit the spec; find the blocked directive in the printed event, report it to the owner, and record the weakest policy that works in the Rulings of this plan and in `docs/MAINTENANCE.md`.

- [ ] **Step 8: Check the development window (`tauri dev` needs the Vite server on port 1420)**

Run (the first debug compile took 1 min 16 s; it must start from a free port 1420; this leaves processes running until the cleanup below):

```bash
export PATH="$PATH:<project-root>/.cargo/bin"
(npm run desktop:dev > "$SCRATCH/dev.log" 2>&1 &)
start=$(date +%s)
until powershell -NoProfile -Command "if (Get-Process diappason -ErrorAction SilentlyContinue | Where-Object { \$_.MainWindowTitle -ne '' }) { exit 0 } else { exit 1 }"; do
  sleep 5
  [ $(( $(date +%s) - start )) -gt 400 ] && break
done
echo "elapsed $(( $(date +%s) - start ))s"
powershell -NoProfile -Command "Get-Process diappason | Select-Object Id,MainWindowTitle | Format-Table -Auto; (Invoke-WebRequest -UseBasicParsing http://localhost:1420/).StatusCode; netstat -ano | Select-String ':1420 .*LISTENING'"
```

Expected: a `diappason` process with `MainWindowTitle` `Diappason`, status code `200`, and a line `TCP    [::1]:1420 ... LISTENING` (Vite listens on IPv6 localhost and the shell still reaches it). Then stop everything this step started and confirm the port is free:

```bash
powershell -NoProfile -Command "Get-Process diappason -ErrorAction SilentlyContinue | Stop-Process -Force; Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'tauri(\.js)?\s+dev|vite.*--port 1420' -and \$_.Name -in 'node.exe','cmd.exe' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 2; netstat -ano | Select-String ':1420 .*LISTENING'; (Get-Process diappason -ErrorAction SilentlyContinue) -eq \$null"
du -sh src-tauri/target
```

Expected: no `LISTENING` line, then `True`, and `target` about 3.3 GB now (the debug build is 2.1 GB of it). Stop only processes this step started: the owner may have their own dev server on port 5173.

- [ ] **Step 9: Commit the lockfile**

Run `git status --short` (expected: `?? src-tauri/Cargo.lock` only), then:

```bash
git add src-tauri/Cargo.lock
git commit -m "build: add the Cargo lockfile of the desktop shell"
```

---

### Task 4: Documentation

**Files:**
- Modify: `docs/MAINTENANCE.md`, `docs/superpowers/STATUS.md`, `CHANGELOG.md`, `README.md`, `docs/superpowers/specs/2026-10-20-desktop-app-design.md`, `docs/superpowers/plans/2026-10-20-desktop-app.md`

**Interfaces:**
- Consumes: the results of Tasks 1 to 3 (31 files / 892 tests; installer `Diappason_0.1.0_x64-setup.exe`, about 1.9 MiB; first build about 2 min; `target/` about 1.2 GB, 3.3 GB with a dev build). If your measured numbers differ noticeably, use yours in the texts below.
- Produces: the repository state a fresh session needs (STATUS.md), the desktop section of the maintenance guide, a changelog entry, the README quick start, the spec's section 10 and this plan's Progress log.

- [ ] **Step 1: Update `docs/MAINTENANCE.md`**

Make these edits with the Edit tool (the file uses CRLF; do not rewrite it whole).

In `docs/MAINTENANCE.md`, replace:

```md
Everything here was checked against the repository on branch `feat/rename-diappason` (version 0.1.0).
```

with:

```md
Everything here was checked against the repository on branch `feat/desktop-app` (version 0.1.0).
```

In `docs/MAINTENANCE.md`, replace:

```md
| `npm test` | `Test Files 29 passed (29)`, `Tests 881 passed (881)` | about 13 s |
```

with:

```md
| `npm test` | `Test Files 31 passed (31)`, `Tests 892 passed (892)` | about 13 s |
```

In `docs/MAINTENANCE.md`, replace:

```md
If the test count differs from 881 after your change
```

with:

```md
If the test count differs from 892 after your change
```

In `docs/MAINTENANCE.md`, replace:

```md
- Do not use bulk `sed` rewrites on test files.
```

with:

```md
- Do not use bulk `sed` rewrites on test files.
- `src-tauri/target/` (Rust build output) is 1.2 GB after a release build and 3.3 GB once `tauri dev` has also run; it is git-ignored and Vite does not watch it. `cargo clean --manifest-path src-tauri/Cargo.toml` empties it (the next build then takes a few minutes again).
- The desktop dev window needs port 1420 free (`--strictPort`); if it is busy, `npm run desktop:dev` stops with an error instead of choosing another port. The web dev server (`npm run dev`) keeps using 5173.
```

In `docs/MAINTENANCE.md`, replace:

```md
3. Set `"version": "X.Y.Z"` in `package.json` (and the matching two fields in `package-lock.json`: run `npm install` to refresh it).
```

with:

```md
3. Set `"version": "X.Y.Z"` in `package.json` (and the matching two fields in `package-lock.json`: run `npm install` to refresh it) and the same `version` in `src-tauri/Cargo.toml`. The desktop config reads the version from `package.json`; the test `src/app/desktop.test.ts` fails if `Cargo.toml` does not match. Then run `npm run desktop:build` (it refreshes `src-tauri/Cargo.lock`) and commit the lockfile with the release.
```

In `docs/MAINTENANCE.md`, replace this whole block (section 10, `## 10. The desktop app plan (not built)` up to the line before `## 11.`):

```md
## 10. The desktop app plan (not built)

The original design (`docs/superpowers/specs/2026-10-19-diapason-design.md`, decisions D1 and D7) chose Tauri with the same React + TypeScript front end, added after the web version works. The shell would live in a new folder `src-tauri/`, and `core` and `ui` stay unchanged.

Prerequisites, which the owner must install (neither is installed; STATUS.md item A.6):

1. Rust via rustup.
2. Visual Studio Build Tools with the "Desktop development with C++" workload.

What to decide first, then write a spec:

- Whether a desktop app is still wanted versus using the web app in a browser.
- Whether progress should be saved (the Práctica saved-progress item) and where (Tauri file storage versus the browser's `localStorage`).
- The installer format and whether it is signed; the original acceptance check is that `tauri build` produces an installer that launches.
- Port, window title and icon for Diappason.

Follow the normal flow from section 8: spec, owner approval, plan, execution.
```

with:

````md
## 10. The desktop app (Tauri 2)

The original design (`docs/superpowers/specs/2026-10-19-diapason-design.md`, decisions D1 and D7) chose Tauri with the same React + TypeScript front end. It is built on `feat/desktop-app` (spec `2026-10-20-desktop-app-design.md`, plan `2026-10-20-desktop-app.md`). The shell is a window that loads the production build (`dist/`); `src/core`, `src/ui` and `src/app` do not know it exists.

What is where:

| Path | What it is |
|---|---|
| `src-tauri/tauri.conf.json` | product name `Diappason`, identifier `com.diappason.desktop`, version read from `../package.json`, window (1280 x 800, minimum 900 x 600), CSP, bundle target `nsis`, per-user install, publisher `Diappason`, installer language Spanish |
| `src-tauri/src/main.rs`, `src/lib.rs` | the minimal shell: `tauri::Builder::default().run(generate_context!())` |
| `src-tauri/capabilities/default.json` | permissions of the main window: `core:default` only |
| `src-tauri/icons/` | generated icon set (committed; the build needs `icon.ico`) |
| `src-tauri/Cargo.toml`, `Cargo.lock` | Rust package `diappason` (library `diappason_lib`); the lockfile is committed |
| `design/icon.svg` | the single source of the icon |
| `src/app/desktop.test.ts`, `desktopIcons.test.ts` | keep the version, names, bundle target, port, CSP and icon files consistent |

Prerequisites (installed on the owner's machine on 2026-10-20): Rust stable for MSVC (`stable-x86_64-pc-windows-msvc`, 1.99.1), Visual Studio Build Tools 17.14 with the "Desktop development with C++" workload, Node 24, and WebView2 (part of Windows 11). In the Bash tool Rust is not on the PATH: run `export PATH="$PATH:<project-root>/.cargo/bin"` first.

Commands:

```
npm run desktop:dev     # opens the desktop window on the Vite dev server (port 1420, fixed)
npm run desktop:build   # runs `npm run build`, compiles Rust, writes the installer
npm run tauri -- info   # prints the detected toolchain, useful when a build fails
```

- **Installer:** `src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe` (the name follows the version). The unpacked program is `src-tauri/target/release/diappason.exe`. Run the installer by hand; it installs for the current user only (no administrator rights), and uninstalling is from Windows "Installed apps". Close Diappason before reinstalling or uninstalling: the Spanish installer text has an upstream bug that would show a literal `{{product_name}}` when the app is running. In the uninstall dialog, the "delete app data" checkbox removes `%LOCALAPPDATA%\com.diappason.desktop`.
- **First build:** about 2 minutes on this machine (cold Rust cache), larger on slower ones; it downloads NSIS once and needs network access. Later builds only recompile what changed.
- **Unsigned:** Windows SmartScreen shows "Windows protegió su PC" the first time. Choose "Más información" and then "Ejecutar de todas formas". Code signing is out of scope. Windows Defender or another antivirus tool may quarantine an unsigned installer; restore it from Protection history, or rebuild.
- **Bump the version:** change `version` in `package.json` and in `src-tauri/Cargo.toml` (see section 9); `tauri.conf.json` follows `package.json` by itself. The installer file name changes with it.
- **Replace the icon:** edit or replace `design/icon.svg` (1024 x 1024), run `npx tauri icon design/icon.svg` (with the Rust PATH), delete the generated `src-tauri/icons/android` and `src-tauri/icons/ios` folders (they are git-ignored anyway), look at `src-tauri/icons/32x32.png`, run `npm test` and commit. A PNG of at least 1024 x 1024 also works as the source.
- **The identifier** is `com.diappason.desktop` (the owner chose it on 2026-10-20, before the first install, which also removed Tauri's `.app` warning). It only names the app-data folders under `%APPDATA%` and `%LOCALAPPDATA%` (WebView2 data). The NSIS install folder (`%LOCALAPPDATA%\Diappason`) and the uninstall registry key are keyed by `productName`, so changing the identifier later still upgrades an installed copy in place and only leaves the old WebView data behind (the app stores nothing today).
- **Content security policy:** `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'`. The app makes no network calls. If a future feature needs more, change the policy in `tauri.conf.json` and the test that pins it together.
- **Checking a build without installing:** launch `diappason.exe`, read the window title with `Get-Process diappason | Select-Object MainWindowTitle`, and stop it. The scripts used for the first check are described in Task 3 of the plan.
- **Warning at build time:** none expected. The old identifier `com.diappason.app` made Tauri warn that it ends with `.app` (a macOS-only warning); `com.diappason.desktop` removed it.

Not built (out of scope in the spec): auto-update, code signing, macOS and Linux builds, Microsoft Store, system tray, native menus, file access, saved progress.
````

In `docs/MAINTENANCE.md`, replace:

```md
| `2026-10-20-practice-clicks-design.md` | Práctica stays triads-only; string-set filter; answers by clicking and "Comprobar"; first check scores. |
```

with:

```md
| `2026-10-20-practice-clicks-design.md` | Práctica stays triads-only; string-set filter; answers by clicking and "Comprobar"; first check scores. |
| `2026-10-20-desktop-app-design.md` | Tauri 2 shell inside this repository; per-user unsigned NSIS installer; fixed dev port 1420; icon designed as an SVG; web code unchanged. |
```

In `docs/MAINTENANCE.md`, replace:

```md
| `2026-10-20-chord-builder.md` | `extensions.ts`, the builder component and tab. |
```

with:

```md
| `2026-10-20-chord-builder.md` | `extensions.ts`, the builder component and tab. |
| `2026-10-20-desktop-app.md` | Tauri scaffold, configuration test, icon, first build and launch check, documentation. |
```

- [ ] **Step 2: Update `docs/superpowers/STATUS.md`**

Make these edits with the Edit tool (the file uses CRLF and very long lines; never rewrite it whole). If an old text is reported as not unique, add the neighbouring words to it.

In `docs/superpowers/STATUS.md`, replace:

```md
updated 2026-10-20 on branch `feat/rename-diappason` (the top of the branch stack, so it contains everything built). Released as `v0.1.0` and merged to `main` on 2026-10-20.
```

with:

```md
updated 2026-10-20 on branch `feat/desktop-app` (based on `main` at `v0.1.0`; it adds the Tauri desktop shell). `v0.1.0` was released and merged to `main` on 2026-10-20.
```

In `docs/superpowers/STATUS.md`, replace:

```md
desktop shell with Tauri is planned but blocked (Rust and Visual Studio Build Tools with the C++ workload are not installed).
```

with:

```md
a Windows desktop shell (Tauri 2, in `src-tauri/`, with a per-user NSIS installer) is built on `feat/desktop-app`; see `docs/MAINTENANCE.md` section 10.
```

In `docs/superpowers/STATUS.md`, replace:

```md
npm run build
```

with:

```md
npm run build
npm run desktop:dev     # desktop window on the dev server (port 1420; needs Rust on the PATH)
npm run desktop:build   # Windows installer: src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe
```

In `docs/superpowers/STATUS.md`, replace:

```md
Current state on `main` (`v0.1.0`): 29 test files, 881 tests pass (`feat/practice-clicks` had 880,
```

with:

```md
Current state on `feat/desktop-app`: 31 test files, 892 tests pass (`main` at `v0.1.0` had 881, `feat/practice-clicks` had 880,
```

In `docs/superpowers/STATUS.md`, replace:

```md
Integration is undecided. Suggested:
```

with:

```md
After the release: `feat/desktop-app` (based on `main`, 31 files / 892 tests) adds the Tauri desktop shell and the Windows installer; the built installer was checked by launching the program (window title, rendered page), but not installed (owner check A.11).

Integration is undecided. Suggested:
```

In `docs/superpowers/STATUS.md`, replace:

```md
Code layout: `src/core` (pure TypeScript, no React/DOM), `src/ui` (components and pure UI helpers), `src/app` (App, styles, tests that span tabs).
```

with:

```md
- **Desktop app:** `npm run desktop:build` makes `src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe` (about 1.9 MiB, per-user, no administrator rights, Spanish installer, unsigned: SmartScreen asks for confirmation the first time). The program is a window titled `Diappason` (1280 x 800, minimum 900 x 600) that shows the production build; the app's behaviour is unchanged. The icon is `design/icon.svg` (a dark rounded square, a fretboard with a triad and a blue D); the generated sizes are in `src-tauri/icons/`. The identifier is `com.diappason.desktop` (publisher `Diappason`). `npm run desktop:dev` uses port 1420. `src-tauri/target/` is about 1.2 GB (3.3 GB with a dev build) and ignored by git.

Code layout: `src/core` (pure TypeScript, no React/DOM), `src/ui` (components and pure UI helpers), `src/app` (App, styles, tests that span tabs), `src-tauri` (the desktop shell), `design` (the icon source).
```

In `docs/superpowers/STATUS.md`, replace:

```md
section 9 holds the findings made while planning).
```

with:

```md
section 9 holds the findings made while planning), `desktop-app-design` (approved 2026-10-20, implemented on `feat/desktop-app`; section 10 holds the findings made while planning).
```

In `docs/superpowers/STATUS.md`, replace:

```md
`aug-dim-ideas`, `chord-builder`, `practice-clicks`. Each ends
```

with:

```md
`aug-dim-ideas`, `chord-builder`, `practice-clicks`, `desktop-app`. Each ends
```

In `docs/superpowers/STATUS.md`, replace:

```md
6. For a real desktop app: install Rust (rustup) and Visual Studio Build Tools (C++ workload). Then the Tauri shell and installer can be planned.
```

with:

```md
6. Done: Rust and the Visual Studio Build Tools are installed (checked 2026-10-20) and the Tauri shell is built on `feat/desktop-app`; the installer check is item 11.
```

In `docs/superpowers/STATUS.md`, replace:

```md
5. Tauri desktop shell and Windows installer (blocked on A.6).
```

with:

```md
5. Done on `feat/desktop-app`: the Tauri desktop shell and the Windows installer; only the owner's acceptance is pending (A.11). Not built: auto-update, code signing, macOS and Linux, Microsoft Store.
```

In `docs/superpowers/STATUS.md`, replace:

```md
then answer questions 34-37 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
```

with:

```md
then answer questions 34-37 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
11. Run `npm run desktop:build` (or take the installer from the branch's last build), run `src-tauri/target/release/bundle/nsis/Diappason_0.1.0_x64-setup.exe`, start Diappason from the Start menu and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-desktop-app.md` (SmartScreen, the six tabs, the icon, uninstall), closing Diappason before reinstalling or uninstalling (the Spanish installer text has an upstream bug that would show a literal `{{product_name}}` while the app runs) and ticking "delete app data" in the uninstall dialog to remove `%LOCALAPPDATA%\com.diappason.desktop`; then answer questions 39-41 in section 9 (38 is decided) in section 9.
```

In `docs/superpowers/STATUS.md`, replace:

```md
Keep it, or put the settings back above the board?
```

with:

```md
Keep it, or put the settings back above the board?
38. Desktop app, identifier: DECIDED on 2026-10-20. The owner chose `com.diappason.desktop` before the first install; it also removed Tauri's `.app` warning. The install folder (`%LOCALAPPDATA%\Diappason`) and the uninstall registry key are keyed by `productName`, not by the identifier, so even a later change would upgrade in place and only leave old WebView data behind (the app stores nothing today).
39. Desktop app, icon: do you like it (a dark rounded square, a fretboard with two green notes and an orange root, a big blue D)? It can be replaced at any time with one command and a commit (`docs/MAINTENANCE.md` section 10).
40. Desktop app, signing: the installer is unsigned and SmartScreen warns the first time. If you ever share it with others, consider a code-signing certificate.
41. Desktop app, version: should the desktop version follow the app version (0.1.0 now, 0.2.0 with the next release) or stay separate? The plan keeps them identical (one place, `package.json`, plus the Rust package version).
```

In `docs/superpowers/STATUS.md`, replace:

```md
1. `git switch main` and `git pull`; run `npm test` to confirm the baseline (29 files / 881 tests).
```

with:

```md
1. `git switch feat/desktop-app` and `git pull` (or `main` once the branch is merged); run `npm test` to confirm the baseline (31 files / 892 tests).
```

- [ ] **Step 3: Update `CHANGELOG.md` and `README.md`**

In `CHANGELOG.md` (CRLF, Edit tool), replace:

```md
Pending work, as listed in `docs/superpowers/STATUS.md`:
```

with:

```md
### Desktop app (`feat/desktop-app`)

- Windows desktop shell with Tauri 2 in `src-tauri/`: a window titled `Diappason` (1280 x 800, minimum 900 x 600) that shows the production build; `src/core`, `src/ui` and `src/app` are unchanged.
- `npm run desktop:build` produces a per-user, unsigned NSIS installer (`Diappason_0.1.0_x64-setup.exe`, about 1.9 MiB, Spanish installer language); `npm run desktop:dev` opens the window on the dev server (fixed port 1420).
- New icon, designed as `design/icon.svg` (a fretboard with a triad and a D) and generated with `tauri icon`.
- A test keeps the version, product name, window title, bundle target, port, content security policy and icon files consistent (11 new tests; 31 test files, 892 tests).

### Pending work

As listed in `docs/superpowers/STATUS.md`:
```

In `CHANGELOG.md`, replace:

```md
- Tauri desktop app and Windows installer. Blocked until Rust (rustup) and the Visual Studio Build Tools (C++ workload) are installed.
```

with:

```md
- Desktop app: the owner runs the installer, starts Diappason from the Start menu and uninstalls it (acceptance). Code signing and auto-update are not planned.
```

In `README.md` (CRLF, Edit tool), replace:

```md
that runs in the browser; a Windows desktop shell with Tauri is planned but not built.
```

with:

```md
that runs in the browser and also ships as a Windows desktop app (a Tauri 2 shell in `src-tauri/` with a per-user NSIS installer).
```

In `README.md`, replace:

```md
npm run build        # type check, then production build into dist/
```

with:

```md
npm run build        # type check, then production build into dist/
npm run desktop:dev  # desktop window on the dev server (port 1420); needs Rust
npm run desktop:build  # Windows installer in src-tauri/target/release/bundle/nsis/
```

In `README.md`, replace:

```md
Expected today: `npm test` reports 29 test files and 881 tests passing; `tsc` prints nothing; the build succeeds.
```

with:

```md
Expected today: `npm test` reports 31 test files and 892 tests passing; `tsc` prints nothing; the build succeeds.

The desktop commands need Rust (rustup, stable MSVC toolchain) and the Visual Studio Build Tools with the "Desktop development with C++" workload. The first `desktop:build` takes a few minutes and writes about 1.2 GB into `src-tauri/target/` (ignored by git). The installer is unsigned, so Windows SmartScreen asks for confirmation the first time. See `docs/MAINTENANCE.md`, section 10.
```

In `README.md`, replace:

```md
| Types | `@types/react`, `@types/react-dom` | ^19.3.0 |
```

with:

```md
| Types | `@types/react`, `@types/react-dom` | ^19.3.0 |
| Desktop shell | `@tauri-apps/cli` (dev dependency); Rust crates `tauri`, `tauri-build` | ^2.12.3; 2 |
```

In `README.md`, replace:

```md
docs/       MAINTENANCE.md and docs/superpowers/ (specs, plans, STATUS.md)
```

with:

```md
docs/       MAINTENANCE.md and docs/superpowers/ (specs, plans, STATUS.md)
src-tauri/  Tauri 2 desktop shell: configuration, minimal Rust, generated icons
design/     icon.svg, the source of the app icon
```

In `README.md`, replace:

```md
and the Tauri desktop app is blocked on installing Rust and the Visual Studio Build Tools.
```

with:

```md
and the Windows installer (branch `feat/desktop-app`) waits for the owner to run it.
```

- [ ] **Step 4: Update the spec**

In `docs/superpowers/specs/2026-10-20-desktop-app-design.md` (LF, Edit tool), replace:

```md
Fulfils decisions D1 and D7 of
```

with:

```md
Status: Approved by the owner on 2026-10-20. Implemented on `feat/desktop-app` by `docs/superpowers/plans/2026-10-20-desktop-app.md`; section 10 records what planning and the first build found. Sections 1 to 9 were not changed.
Fulfils decisions D1 and D7 of
```

Append to the end of `docs/superpowers/specs/2026-10-20-desktop-app-design.md`:

```md

## 10. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-desktop-app.md` and checked by applying it to a scratch copy of the project, building the installer and launching the built program. No decision of sections 1 to 9 changes.

- **Everything in section 5 works as written.** The keys `productName`, `version` (a path to `package.json`), `identifier`, `build.beforeDevCommand`, `devUrl`, `beforeBuildCommand`, `frontendDist`, `app.windows`, `app.security.csp`, `bundle.targets`, `bundle.icon` and `bundle.windows.nsis.installMode` and `languages` exist in Tauri 2.12 and produced the installer. The CSP does not break the app: the built window shows `http://tauri.localhost/` with the six tabs and no violation. Port 1420 with `--strictPort` works (Vite listens on `[::1]:1420` and the shell reaches `http://localhost:1420`).
- **Identifier warning.** Tauri warns that `com.diappason.app` ends with `.app`, which conflicts with the macOS application bundle extension. It is a warning only (macOS is out of scope); open item 1 of section 9 is still the owner's to decide.
- **Build numbers.** First `desktop:build` on a cold Rust cache: 2 min 13 s (the spec guessed 5 to 15 minutes); installer 1,982,260 bytes (1.89 MiB); `src-tauri/target/` 1.2 GB (3.3 GB after `tauri dev` added a debug build). NSIS and one DLL are downloaded on the first build.
- **Icon set.** `tauri icon` also writes mobile icon folders (`android`, `ios`); they are ignored and removed. `bundle.icon` lists four files; `icon.ico` is the one Windows requires.
- **Version test.** With `version` set to `../package.json` the config cannot drift; the test also pins `src-tauri/Cargo.toml`, which can.
- **Not verified.** The installer was not run, so its Spanish wording, its install folder and the SmartScreen text are for the owner's acceptance.
```

- [ ] **Step 5: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row per task, using the real commit hashes from `git log --oneline -5` (replace each `<hash>`):

```text
| 2026-10-20 | Task 1 | done (<hash>) | Tauri scaffold, scripts, ignore rules, Vite watcher, configuration test; suite 30 files / 888 tests |
| 2026-10-20 | Task 2 | done (<hash>) | design/icon.svg and the generated icon set, icon test; suite 31 / 892 |
| 2026-10-20 | Task 3 | done (<hash>) | first build (<minutes> min <seconds> s, installer <bytes> bytes, target <size>), launch check (title Diappason), tauri dev check, Cargo.lock; suite 31 / 892 |
| 2026-10-20 | Task 4 | done (this commit) | MAINTENANCE, STATUS, CHANGELOG, README, spec status and section 10; owner acceptance pending |
```

For the Task 3 row use the numbers you measured.

- [ ] **Step 6: Full verification**

Run: `npm test` (expected: 31 files, 892 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (expected: only the six docs files modified: `README.md`, `CHANGELOG.md`, `docs/MAINTENANCE.md`, `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-desktop-app-design.md`, `docs/superpowers/plans/2026-10-20-desktop-app.md`).

- [ ] **Step 7: Commit**

```bash
git add README.md CHANGELOG.md docs/MAINTENANCE.md docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-20-desktop-app-design.md docs/superpowers/plans/2026-10-20-desktop-app.md
git commit -m "docs: record the desktop app, its build and the owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. In the project folder run `npm run desktop:build` (or use the installer the agent built) and find `src-tauri\target\release\bundle\nsis\Diappason_0.1.0_x64-setup.exe` (about 1.9 MB).
2. Double-click it. Windows SmartScreen shows "Windows protegió su PC" because the installer is unsigned: choose "Más información" and then "Ejecutar de todas formas". The installer asks for no administrator rights and is in Spanish (does the wording read well?).
3. Start "Diappason" from the Start menu (or the desktop shortcut if the installer offers one). A window titled `Diappason` opens, about 1280 x 800, with the new icon in the title bar and the taskbar. Does the icon look right (dark square, fretboard, orange and green dots, blue D)? Is it readable at the small taskbar size?
4. Open the six tabs: Notas y escalas, Detector de acordes, Explorador de tonalidad, Práctica, Tríadas, Constructor de acordes. Each works as in the browser. In Práctica click notes on the fretboard and press "Comprobar".
5. Resize the window: it cannot become smaller than about 900 x 600, and it resizes and maximises normally. Close it; the program exits (no leftover process in Task Manager).
6. Close Diappason, then uninstall from Windows "Installed apps" (Aplicaciones instaladas): the program disappears from the Start menu. Close Diappason before reinstalling or uninstalling too: the Spanish installer text has an upstream bug that would show a literal `{{product_name}}` while the app runs. In the uninstall dialog, tick "delete app data" to remove `%LOCALAPPDATA%\com.diappason.desktop`.
7. Answer the open questions in STATUS section 9 (39 to 41): icon, signing, version policy (38, the identifier, is decided).

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-20 | Plan | written | Baseline on feat/desktop-app: 29 test files, 881 tests passing. Plan applied to a scratch copy: build 2 min 13 s, installer 1.89 MiB, launch check passed, suite 31 / 892 |
| 2026-10-20 | Task 1 | done (d196e18) | Tauri scaffold, scripts, ignore rules, Vite watcher, configuration test; suite 30 files / 888 tests |
| 2026-10-20 | Task 2 | done (1d46437) | design/icon.svg and the generated icon set, icon test; suite 31 / 892 |
| 2026-10-20 | Task 3 | done (26adbb6) | first build (1 min 30 s for the Rust build, 1 min 37 s for the whole `npm run desktop:build`, installer 1,984,867 bytes, target 1.2 GB), launch check (title Diappason), tauri dev check (window after about 78 s, target 3.3 GB), Cargo.lock; suite 31 / 892 |
| 2026-10-20 | Task 4 | done (03ff8dd) | MAINTENANCE, STATUS, CHANGELOG, README, spec status and section 10; owner acceptance pending |
| 2026-10-20 | Fix wave | done (dff108b code; docs: this commit) | identifier `com.diappason.desktop` and `bundle.publisher` `Diappason` (the `.app` warning is gone; `installer.nsi` has MANUFACTURER "Diappason" and BUNDLEID "com.diappason.desktop"), two new tests (identifier and publisher; capability permissions) plus a `languages` assertion; installer 1,984,415 bytes (1.89 MiB); suite 31 / 894; docs corrected (the identifier does not decide upgrades) |

### Rulings made during planning

- **Four tasks.** The scaffold with its configuration test (one deliverable: config and test cannot be reviewed apart), the icon (a reviewer can reject the picture without touching the config), the first build and launch check (no code; it commits the lockfile), documentation. Cost if wrong: none.
- **The test reads files with Vite's `?raw` and `?inline` imports**, not `node:fs`: `tsconfig.json` limits `types` to `vite/client`, so Node's types are not available and `tsc` would fail. Cost if wrong: add `@types/node` and use `readFileSync`.
- **The Rust package is a plain library plus a binary.** `[lib] name = "diappason_lib"` with the default crate type (no `staticlib`/`cdylib`, which only mobile needs); `main.rs` calls `diappason_lib::run()` and hides the console window in release. Cost if wrong: add `crate-type` when a mobile build is wanted.
- **The icon list has four entries and the generated mobile folders are deleted and ignored.** Windows needs only `icon.ico` (plus the PNGs); `icon.icns` and the `Square*Logo.png` files are committed because `tauri icon` writes them, but they are not listed. Cost if wrong: add entries to `bundle.icon` and to the test.
- **`Cargo.lock` is committed in Task 3**, not Task 1, because only a build creates it (an application commits its lockfile).
- **No release-profile tuning** (`opt-level`, `lto`, `strip`): the 1.9 MiB installer does not need it and it would lengthen the build. Cost if wrong: three lines in `Cargo.toml`.
- **The version is not bumped.** The installer is `0.1.0`, as the spec says; releasing 0.2.0 follows the release recipe in MAINTENANCE section 9 (STATUS question 41).
- **The identifier is `com.diappason.desktop`** (changed from `com.diappason.app` on 2026-10-20 by the owner, before the first install; STATUS question 38 is decided). Changing it never stops an in-place upgrade: the install folder and the uninstall key follow `productName`.
- **The launch check also reads the page.** The window title alone does not prove the CSP is harmless, so Task 3 reads the page through WebView2's remote-debugging port (an environment variable only for that run). Cost if wrong: drop step 7.
- **The `tauri dev` check is part of Task 3** (not required by the spec): it proves that the fixed port and the Vite server work on this machine, which is the second most likely failure.

### Questions for the owner

1. Identifier: decided, `com.diappason.desktop` (STATUS 38).
2. Do you like the icon? (STATUS 39)
3. Will you ever share the installer? If so, consider code signing. (STATUS 40)
4. Should the desktop version follow the app version? (STATUS 41)

### Deferred minors (not planned)

- No `.msi`, no auto-update, no code signing, no macOS or Linux build, no Microsoft Store (spec section 3); the generated `Square*Logo.png` and `StoreLogo.png` would be the starting point for the Store.
- The `.icns` and mobile icons are not used; regenerate only if a macOS or mobile build is ever wanted.
- A release profile (`lto`, `strip`) could shrink `diappason.exe` (9 MB) at the cost of a longer build.
- The window does not remember its size or position between runs (needs a plugin or saved progress).
- `src-tauri/target/` is large; a CI cache or `cargo clean` policy is not set up.
- `npm run desktop:dev` leaves the Vite process to the Tauri CLI; if a run is killed hard, a stale process may keep port 1420 busy (the check in Task 3 step 8 shows how to find and stop it).
- The Cargo package has no `authors`, `license` or `repository` fields (not required to build).
- The installer's Spanish wording and the install folder are unverified until the owner runs it.
- CSP: `style-src 'unsafe-inline'` looks unnecessary; try `style-src 'self'` later and update `src/app/desktop.test.ts` with it (optional hardening from the final review).
