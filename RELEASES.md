# Release notes

## Unreleased

### Changed
- Rejected unsupported non-HTML recipe URL content and oversized declared responses before buffering remote bodies.
- Kept recipe URL analysis restricted to HTML or XHTML.
- Added regression coverage, development documentation, and verified technology/dynamic repository badges.

- Upgraded Vite, esbuild and React Router together with the compatible SWC React plugin and Lovable tagger; refreshed the npm lockfile and Node minimum.

- Shopping-list generation now validates the ingredients and creates the list and its items atomically under the caller’s existing permissions; empty lists are not created.
- Updated vulnerable transitive dependencies and aligned the Vite config with native ESM.

- Added a manual recipe editor and entry workflow for Premium members; existing saved recipes can be edited without a new AI analysis.
- Added private collection detail pages with add/remove membership and linked recipes.
- Added legacy Markdown ingredient table support for viewing and shopping lists; corrected misleading sharing controls.

### Verified
- #23 merged; main CI passed; overlapping #18 closed.
- #26 merged; 18/18 database and unit tests passed; dependency audit clean.

### Pending verification
- Complete a real deployed browser workflow smoke test.
- Verify expanded recipe editor, collection and ingredient regression coverage.

No new release is tagged by these documentation changes.
