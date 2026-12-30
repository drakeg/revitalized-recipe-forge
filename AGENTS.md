# Contributor and agent instructions

Work in fast, reviewable sprints. Use a feature or fix branch, ship a PR, inspect checks, correct failures and continue with the next ready backlog item. Keep README.md, SPRINTS.md, BACKLOG.md and RELEASES.md aligned with code changes.

## Quality gates
- Run `npm ci`, `npm run typecheck`, `npm run build`, and the PostgreSQL-backed `npm test`.
- Tests require an explicitly disposable `TEST_DATABASE_URL`. The test suite drops schemas; NEVER point it at customer or production data.
- Keep first-visit owner bootstrap atomic and close it after the initial owner is created.
- Preserve existing data and migration compatibility.
- Keep network-facing recipe imports SSRF-safe and enforce content-type, size and timeout restrictions.
- Do not claim deployment or tests passed until actual results have been inspected.
- Production configuration and privileges must not depend on a hardcoded default credential.

## README badges
Keep verified language/framework badges directly beneath the title in 2–3 compact rows. Link to source manifests and workflows. Keep CI, releases, license, issues and PR counts dynamic. Do not hardcode successful status or unverified versions. Update badges in normal development PRs when the stack changes.

## UX and commercial focus
Deliver real workflows over mock landing pages. Avoid generic generated-looking UI and preserve the existing visual system unless redesign is requested. Target individuals and small teams needing accessible recipe organization and meal planning. Treat any pricing as a hypothesis until pilot users validate it.
