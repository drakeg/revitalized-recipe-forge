# Release notes

## Unreleased

### Changed
- Rejected unsupported non-HTML recipe URL content and oversized declared responses before buffering remote bodies.
- Kept recipe URL analysis restricted to HTML or XHTML.
- Added regression coverage, development documentation, and verified technology/dynamic repository badges.

- Upgraded Vite, esbuild and React Router together with the compatible SWC React plugin and Lovable tagger; refreshed the npm lockfile and Node minimum.

### Pending verification
- Complete green CI on the Sprint 1 PR and a real deployed workflow smoke test.
- Verify the coordinated dependency upgrade (#23) and retire the overlapping Vite-only PR (#18) once the checks pass.

No new release is tagged by these documentation changes.
