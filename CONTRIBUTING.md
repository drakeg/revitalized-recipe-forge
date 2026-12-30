# Contributing

1. Start from current `main` with a short `feat/`, `fix/`, `docs/` or `chore/` branch.
2. Scope changes to a documented Sprint or priority backlog item; explain user impact and risks in the PR.
3. Run `npm ci && npm run typecheck && npm run build`.
4. Run database tests only with a disposable PostgreSQL database, for example `TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/recipe_forge_test npm test`. **Tests destroy test database schemas.**
5. Include a concise manual test plan and screenshots for visible UX changes.
6. Resolve CI failures, rebase as necessary and preserve branch protections.

Dependency updates must be compatible with app code; avoid blindly merging major-version bumps. Group overlapping lockfile PRs after verifying the upgrade path. Maintain accurate README badges and update AGENTS.md when maintenance rules change.
