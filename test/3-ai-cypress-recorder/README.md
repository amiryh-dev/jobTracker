# AI Cypress test with Chrome DevTools Recorder (Project Part 2, B.2 c)

Our approach: record the app in Chrome's **Recorder** panel, export the recording as JSON, and convert it to a Cypress test with `@cypress/chrome-recorder`.
Everything except the recording itself is already set up in this repo.

## What to hand in

1. **The recording:** `recordings/JobTracker.json` (and a screenshot of the Recorder panel showing the steps).
2. **The generated code:** `cypress/integration/JobTracker.cy.js`.
3. **The snapshot:** a screenshot of the Cypress run with the test passing (plus the video Cypress saves).

## 0. Before you record (once)

- Start the app: `npm run dev` and open **http://localhost:5173** in Chrome.
- Create a test account on the Sign up page, for example name `Recorder Test`, email `recorder@example.test`.
  **Use a throwaway password.** The recording saves everything you type, so the password will be in the JSON and the test file.
- Sign out again.

## 1. Record in Chrome

1. On http://localhost:5173 open DevTools: **Cmd + Option + J** (Mac) or **Ctrl + Shift + J** (Windows).
2. Open the **Recorder** tab (it may be under **>>**) and click **Create a new recording**.
3. Recording name: `JobTracker`. Selector attribute: leave empty. Selector types: keep **CSS, ARIA, Text, XPath, Pierce** ticked.
4. Click **Start recording**, then click through the app:
   1. Landing page → **Sign in**
   2. Type the test email and password → **Sign in**
   3. Dashboard → **Add job** → Company `Recorder Co`, Role `QA Intern` → **Add application**
   4. Sidebar: **Board** → **Applications** → **Interviews** → **My Profile**
   5. **Board** → click the `Recorder Co` card → **Delete** → **Delete** (so each replay leaves no data behind)
   6. **Sign out**
5. Click **End recording**. Optionally press **Replay** to check it plays back.
6. Take a screenshot of the Recorder panel with the step list (this is the "recording").
7. Click the **Export** (down arrow) button → **JSON** → save it as `recordings/JobTracker.json` in this project.

## 2. Convert to a Cypress test

```bash
npm run recorder:convert -- recordings/JobTracker.json
```

This creates `cypress/integration/JobTracker.cy.js` (the same as running `npx @cypress/chrome-recorder recordings/JobTracker.json`, with the output written into `cypress/integration`). Open it to see the generated `cy.visit`, `cy.get(...).click()` and `cy.type` steps.

## 3. Run it and take the snapshot

With `npm run dev` still running:

```bash
npx cypress run --spec cypress/integration/JobTracker.cy.js
```

or open the Cypress app with `npm run e2e:open`, pick **E2E Testing → Chrome → JobTracker.cy.js**, and screenshot the green result.
The headless run also saves a video in `cypress/videos/`.

Copy the Recorder screenshot, the run screenshot, `JobTracker.json`, `JobTracker.cy.js` and the video into this folder (`test/3-ai-cypress-recorder/`).

## If the replay fails

- **Sign in fails:** the test account was deleted or the password changed. Create it again with the same details.
- **An element is not found:** the recording clicked something by its position. Record that step again, clicking directly on the button text.
- The hand written suite `cypress/e2e/job-tracker.cy.js` (`npm run e2e`) covers the full CRUD flow and is a good backup to show alongside the recorded one.
