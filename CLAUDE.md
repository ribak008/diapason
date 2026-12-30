# Diappason

Personal study app for guitar: Vite + React + TypeScript, plus a Windows desktop shell (Tauri 2, `src-tauri/`).

## Start here

- `docs/superpowers/STATUS.md`: current state, decisions, pending work and open questions. Read it first.
- `docs/MAINTENANCE.md`: architecture, recipes for adding features, known gotchas, releases.
- `docs/superpowers/specs/` and `docs/superpowers/plans/`: one spec and one plan per feature; each plan ends with a Progress log.

## Commands

```
npm install
npm run dev
npm test             # vitest run
npm run typecheck
npm run build
```

Run the last three before reporting work as done. The Windows installer (`npm run desktop:build`) is built on the owner's PC: it needs Windows, Rust and the MSVC build tools.

## Language

- UI copy: neutral Spanish in the tú form, never voseo or regional slang. `src/app/spanish.test.tsx` fails if English UI words appear.
- Code, comments, test titles, commit messages and docs: English.
- Reply to the owner in the language they write in.

## Domain rules

- String 1 is always the thinnest (high E) and string 6 the thickest in every label and prompt. In code, string index 0 is the lowest string (string 6); only the displayed number is flipped.
- Note names are letters (`C`, `F#`, `Am/C`), never solfège. Intervals: `J`, `M`, `m`, `aug`, `dis`.
- The fretboard is horizontal, nut on the left, highest string on top, 12 frets by default.
- "Marcar tríadas" stays triads-only (owner decision).
- An augmented triad is symmetrical, so any inversion is a right answer in "Reconocer tríadas".
- Practice tabs must not give the answer away before checking: no labels and no root colour on the dots.
- Report factual errors in music theory text, even in text that was already approved.

## Code rules

- `src/core` is pure TypeScript: no React, no DOM, no module state.
- Tests sit next to the file they test. Tests that need a DOM start with `// @vitest-environment jsdom`.
- jsdom cannot see layout, focus after a real click, or animations. Check visual and keyboard changes in a real browser at 1280x800 and 900x600 (the minimum window).

## Workflow

- Small, clear changes: do them directly, with a failing test first.
- New features: ask the owner one question at a time, write a spec, get approval, write a plan, get approval, then implement test first.
- Before a pull request with non-trivial code, have a fresh agent review the diff.
- Record progress in the plan's Progress log and in `STATUS.md`; nothing important lives only in a chat.

## Git

- Work on a branch from `main`. Merging into `main`, tagging and releasing need the owner's explicit approval.
- Conventional commits, no `Co-Authored-By` and no AI attribution in commits or pull requests.
- This repository is public: never commit personal emails, local machine paths or secrets.
