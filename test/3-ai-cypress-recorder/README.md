# AI Cypress test with Chrome DevTools Recorder (Project Part 2, B.2 c)

The user flow is saved as a **Chrome DevTools Recorder recording** (JSON) and converted to a Cypress test with `@cypress/chrome-recorder`. The generated test runs against the real app, API and database.

## Result ✅ 1 test, 1 passing (runs again and again: it deletes its own account at the end)

| Item | File |
|---|---|
| The recording (Chrome Recorder JSON, 25 steps) | [`JobTracker.json`](JobTracker.json) · source: `recordings/JobTracker.json` |
| The generated Cypress code | [`JobTracker.cy.js`](JobTracker.cy.js) · source: `cypress/integration/JobTracker.cy.js` |
| Snapshot of the run result | [`cypress-run-result.png`](cypress-run-result.png) (full output: `cypress-run-output.txt`) |
| Snapshots during the run | [`snapshot-mid.jpg`](snapshot-mid.jpg) (sign up form) · [`snapshot-end.jpg`](snapshot-end.jpg) (My Profile after the job was deleted) |
| Video of the run | [`JobTracker-run.mp4`](JobTracker-run.mp4) |

## What the recording does

1. Opens the landing page and clicks **Start free**.
2. Signs up as `Recorder Test` (`recorder@example.test`, a throwaway test account).
3. **Add job** → Company `Recorder Co`, Role `QA Intern`, Location `Toronto` → **Add application**.
4. Visits **Board**, **Applications** and **Interviews** from the sidebar, checking each URL.
5. Opens the `Recorder Co` card on the Board → **Delete** → **Delete**.
6. **My Profile** → **Delete my account** → enters the password → **Delete permanently**, and checks it lands on Sign in.

## Commands

With the app running (`npm run dev`):

```bash
npm run recorder:convert -- recordings/JobTracker.json      # Recorder JSON → cypress/integration/JobTracker.cy.js
npx cypress run --spec cypress/integration/JobTracker.cy.js  # run it (saves a video in cypress/videos)
```

## Open the recording in Chrome

1. Open http://localhost:5173 in Chrome, then DevTools (**Cmd + Option + J** / **Ctrl + Shift + J**) → **Recorder** tab.
2. Click **Import recording** (up arrow) and choose `recordings/JobTracker.json`.
3. The 25 steps appear in the panel. Click **Replay** to play them in the browser.
