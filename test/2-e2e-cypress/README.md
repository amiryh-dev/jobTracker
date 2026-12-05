# End to end testing with Cypress

**Project requirement (Part B, 2):** "b) Perform an E2E testing on your App. c) Provide the recording … and the resulting code from the test and the snapshot."

**Tool:** Cypress 13 (`cypress.config.js`). The test runs against the real React app, Express API and MongoDB Atlas. It creates its own throwaway account and deletes it at the end.

**Run:** start the app with `npm run dev`, then `npm run e2e` (headless, saves a video) or `npm run e2e:open` (Cypress app).

## Deliverables

| Asked for | File |
|---|---|
| Recording | [`cypress-run-recording.mp4`](cypress-run-recording.mp4): video of the full run |
| Code | [`job-tracker.cy.js`](job-tracker.cy.js) (copy of `cypress/e2e/job-tracker.cy.js`) |
| Snapshot | [`cypress-run-result.png`](cypress-run-result.png): **3 tests, 3 passing** (full output: `cypress-run-output.txt`) |
| Step snapshots | `snapshots/01-landing.jpg`, `02-empty-dashboard.jpg`, `03-board-after-drag.jpg`, `04-after-account-delete.jpg` |

## What the test covers

1. Landing page shows the site name, team logo, Sign in and Start free.
2. Sign up → dashboard with the signed in navigation (user name, My Profile, Sign out, current page highlighted).
3. **Create** a job → **Read** it on Applications and in search → **Update** the role → **Update** the status by dragging the card on the Board → **Delete** the job.
4. My Profile → **delete the account** (User delete) → redirected to Sign in.
5. Signing in to the deleted account fails.

The Chrome Recorder ("AI Cypress") version of the test is in [`../3-ai-cypress-recorder`](../3-ai-cypress-recorder/README.md).
