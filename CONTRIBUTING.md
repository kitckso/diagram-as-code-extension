# Contributing

Thanks for considering a contribution!

## Development setup

Requires Node.js 22+ and pnpm.

```bash
pnpm install
pnpm dev          # Chrome, hot reload
pnpm dev:firefox  # Firefox, hot reload
```

## Checks

Run these before opening a pull request:

```bash
pnpm format   # apply Prettier formatting
pnpm compile  # TypeScript check
pnpm test     # unit tests
pnpm build && pnpm build:firefox
```

## Pull requests

- Keep changes focused and describe what user-visible behavior changed.
- Add or update tests in `utils/*.test.ts` for URL parsing/encoding changes.
- Update `README.md` when behavior, supported sources, or setup changes.
- Don't add new network requests, analytics, or permissions without explaining why in the PR.

## Reporting issues

Use the issue templates and include the URL or diagram code that failed, plus your browser and extension version when relevant.
