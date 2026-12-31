# Release notes

## Unreleased

### Changed
- Rejected unsupported non-HTML recipe URL content and oversized declared responses before buffering remote bodies.
- Kept recipe URL analysis restricted to HTML or XHTML.
- Added regression coverage, development documentation, and verified technology/dynamic repository badges.

- Upgraded Vite, esbuild and React Router together with the compatible SWC React plugin and Lovable tagger; refreshed the npm lockfile and Node minimum.

- Shopping-list generation now validates the ingredients and creates the list and its items atomically under the caller’s existing permissions; empty lists are not created.
- Updated vulnerable transitive dependencies and aligned the Vite config with native ESM.

### Verified
- #23 merged; main CI passed; overlapping #18 closed.

### Pending verification
- Complete a real deployed browser workflow smoke test.
- Verify Sprint 2 database migration, regression tests and dependency audit.

No new release is tagged by these documentation changes.
