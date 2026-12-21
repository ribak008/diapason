# Contributing

Contributions are welcome: bug reports, ideas and pull requests. Issues and pull requests may be written in English or Spanish.

## Before you start

For anything larger than a small fix, open an issue first so the approach can be agreed.

## Setup

```
npm install
npm run dev
```

The web app needs only Node.js. The desktop build also needs Rust and the Visual Studio Build Tools (see `README.md`).

## Workflow

1. Fork the repository and create a branch from `main`.
2. Write a failing test, then make it pass. Tests sit next to the file they test.
3. Run the checks:

   ```
   npm test
   npm run typecheck
   npm run build
   ```

4. Use conventional commits (`feat:`, `fix:`, `docs:`, `test:`).
5. Open a pull request against `main` that explains what changes and why.

## Project rules

- `src/core` is pure TypeScript: no React, no DOM, no module state.
- The interface is in neutral Spanish (tú form). Code, comments, test titles, commit messages and documents are in English.

`docs/MAINTENANCE.md` explains the architecture and how to add features.

## License

Contributions are licensed under the [MIT License](LICENSE).
