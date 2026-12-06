# Testing · Project Part 2 (Team Next Step · Job Tracker)

Our testing evidence for the project requirements in **Part B – Final Release, item 2**, one folder per requirement.

| # | Project requirement | Folder | Status |
|---|---|---|---|
| 1 | "Perform unit testing on any of the components or pages in your App. Provide the screen snapshot of the result from the unit testing." | [`1-unit-tests/`](1-unit-tests/README.md) | ✅ 31 tests passing, screenshot included |
| 2 | "Perform an E2E testing on your App." "Provide … the resulting code from the test and the snapshot." | [`2-e2e-cypress/`](2-e2e-cypress/README.md) | ✅ 3 Cypress tests passing, video, code and screenshots included |
| 3 | "Provide the recording from AI cypress and the resulting code from the test and the snapshot." (Chrome DevTools Recorder → JSON → `@cypress/chrome-recorder`) | [`3-ai-cypress-recorder/`](3-ai-cypress-recorder/README.md) | ✅ 25-step Recorder JSON converted to Cypress; 1 test passing, code, video and snapshots included |
| 4 | "Check and improve the performance of your application." | [`4-performance/`](4-performance/README.md) | ✅ Lighthouse before/after (desktop): Performance 55 → 100, First Contentful Paint 4.8 s → 0.5 s, download 10.6 MB → 117 KB |
| 5 | "Demonstrate the CI/CD … create a new branch … merge with the main branch … Provide the screen snapshot of your web Application before the update and after the update." | [`5-ci-cd/`](5-ci-cd/README.md) | ✅ New branch → PR #4 into main (CI green) → PR #5 into production → Vercel deploy; before/after screenshots included |

## Commands

```bash
npm test                 # unit tests (Vitest)
npm run dev              # start the app (needed for Cypress)
npm run e2e              # Cypress E2E, headless with video
npm run e2e:open         # Cypress app
npm run recorder:convert -- recordings/JobTracker.json   # Chrome Recorder JSON → Cypress test
```
