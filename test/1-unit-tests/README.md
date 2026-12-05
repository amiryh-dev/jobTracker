# Unit testing

**Project requirement (Part B, 2):** "Perform unit testing on any of the components or pages in your App. a) Provide the screen snapshot of the result from the unit testing."

**Tools:** Vitest 2 + React Testing Library + jsdom. Config: `vite.config.js` (`test` section), setup: `src/test/setup.js`.

**Run:** `npm test`

## Result

- Screenshot: [`unit-tests-result.png`](unit-tests-result.png): **6 test files, 31 tests, all passing**
- Full output: [`unit-tests-output.txt`](unit-tests-output.txt)

## Test files

| File | What it tests | Tests |
|---|---|---|
| `src/lib/helpers.test.js` | Status labels and colors, open/closed statuses, date formatting, days until a date, follow up rules | 7 |
| `src/components/JobCard.test.jsx` | Card shows company, role, location and date; "Offer received"; "Follow up" when late; opens on click and Enter | 4 |
| `src/pages/SignIn.test.jsx` | Empty form error, sends email and password, shows the server error | 3 |
| `src/pages/Landing.test.jsx` | Site name, team logo and main button; invalid email error; valid email goes to sign up | 3 |
| `server/test/models.test.js` | Job model validation (required fields, statuses, date format, job link, JSON output) and User model (email, password hidden, bcrypt) | 10 |
| `server/test/auth.test.js` | `requireAuth` middleware: valid token, missing token, forged token, 7 day expiry | 4 |
