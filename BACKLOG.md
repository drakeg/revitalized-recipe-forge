# Prioritized backlog

| Priority | Work | Acceptance criteria |
| --- | --- | --- |
| Done | Reconcile dependency security PRs #18 and #23 | #23 merged; main CI passed; #18 closed |
| P0 | Deployed import smoke test | Import, analyze, edit and save verified in browser |
| Done | Recipe import handling | Non-HTML and oversized responses rejected; SSRF defenses retained |
| Done | Dependency audit cleanup (#26) | Previous npm audit clean and full CI passed |
| P1 | Full user recipe flow | Manual add, revise, save and revisit; private collection membership; deployed import smoke still needed |
| P1 | Meal plan to shopping list | Atomic generation (#26), table and list ingredient parsing, two-account API regression, deployed browser walkthrough |
| P1 | Admin setup and delegated roles | First-owner bootstrap atomic; non-owner administration tested |
| P2 | White-label configuration and accessibility | Persistent branding, responsive views, keyboard usability |
| P2 | Commercial pilot | Identify concrete users, observe usage, obtain willingness-to-pay feedback |

Do not mark an item complete without a commit, CI check or documented manual verification.
