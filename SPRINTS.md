# Development sprints

## Sprint 1 — Reliable recipe imports and repository hygiene (in progress)

Goal: let users import recipes safely from the web while keeping the application easy to deploy.

- [x] Reject non-HTML remote content before buffering, including binary responses.
- [x] Refuse remote pages whose declared Content-Length exceeds the size limit.
- [x] Add a basic regression check for the import guards.
- [x] Refresh README with technology and live GitHub status badges.
- [x] Run complete PostgreSQL-backed CI on main after Sprint 1 merge.
- [x] Verify coordinated Vite 8 / React Router 7 upgrade (#23 merged; main CI passed; #18 superseded).
- [ ] Verify the full browser import → analyze → save workflow on a deployed installation.

Acceptance: supported recipe pages can be imported; unsupported content fails cleanly; CI typecheck, build and database tests pass.

## Sprint 2 — Functional recipe workflow (in progress)

- Test paste, upload, and URL import end to end, including failure states.
- Verify saved recipe navigation, edits and collection membership in the deployed browser.
- [x] Make meal-plan shopping list generation atomic and add two-account API regression tests (#26 merged).
- Implement manual recipe entry, persistent editing, private collection membership, and legacy ingredient tables; verify new regression coverage.
- Verify shopping list generation, editing and check-off in browser on a deployed installation.
- Audit usage limits and premium feature gates.

## Sprint 2.5 — Food app consolidation (January 2027)

- [x] USDA nutrition from lost-plates replaces the AI's numbers; no number when it can't be worked out.
- [x] Optional ingredient swaps under recipes.
- [x] PostDose planner at `/planner`, free and without sign-up; saving to an account needs no Premium.
- [x] Ingredient groups ("For the sauce") are kept in shopping lists and nutrition.
- [ ] Deploy, then redirect postdose-three.vercel.app to `/planner` and point the PostDose and HealthyEats READMEs here.
- [ ] Archive healthyeats after the owner's go-ahead.

## Sprint 3 — SMB pilot readiness (planned)

- Validate tenant/account isolation and permission boundaries.
- Simplify onboarding and settings UI without disrupting existing data.
- Add an accessible demonstration dataset and deployment checklist.
- Gather real pilot feedback before assigning a commercial price.
