# Contributing to SourceLoop

[Open an issue](https://github.com/lteawoo/SourceLoop/issues) for a reproducible bug or a proposed change. Include the expected behavior, actual result and smallest example that shows the difference.

## Local checks

Use Node.js 24 or later and pnpm. Run these commands at the repository root.

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
node dist/index.js --help
```

Use fixtures for repeatable tests. For a change to browser behavior, describe which flows and interface languages you checked. Use an isolated test notebook and a separate research profile. The [test plan](docs/test-plan.md) includes citation checks.

## Pull requests

- Keep each change focused and add a regression test for bug fixes.
- Update [English](README.md) and [Korean](README.ko.md) entry points when installation or usage changes.
- Include commands run, results and any untested steps. Keep credentials, browser state and private research out of patches and screenshots.
- Use a copy of [the sample vault](examples/sample-vault) when capturing Obsidian examples so local workspace settings stay outside the repository.
