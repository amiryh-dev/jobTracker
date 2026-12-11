# 10 minute walkthrough

A script for the final presentation and video. The assignment asks you to describe the code in `server.js`. In this project that file is **`server/app.js`**, so spend your code time there.

## Timeline

| Time | What to show | What to say |
|---|---|---|
| 0:00 to 1:00 | Slide 1 and the live site | Job Tracker keeps every application in one place, from Saved to Offer. MERN stack on Vercel. |
| 1:00 to 3:30 | Live demo: sign up, add a job, drag it on the board, open the list, export CSV | Each click calls our REST API. The token is saved and sent on every request. |
| 3:30 to 5:30 | Resume Builder: upload a PDF, show the sections filled in, switch to Cover letter | The browser reads the file. The parser sorts it into sections. Nothing is uploaded to a server until you press an AI button. |
| 5:30 to 8:30 | Open `server/app.js` and walk through it (below) | This is the heart of the back end. |
| 8:30 to 9:30 | Open `.github/workflows/ci.yml` and the Vercel project | Every pull request runs tests and a build. Merging to `production` deploys. |
| 9:30 to 10:00 | Retrospective and future ideas | Two sentences each. |

## Walking through `server/app.js` (3 minutes)

Read it top to bottom. It is about 60 lines.

1. **Imports.** Express, Mongoose, then one file of routes for each part of the app: auth, jobs, users, referrals, chat and resume AI. This is the MVC split: routes decide the URL, controllers hold the logic, models describe the data.
2. **`express.json({ limit: '100kb' })`.** Turns the request body into `req.body` and refuses very large bodies.
3. **Security headers.** Three small headers and `x-powered-by` switched off. No extra package.
4. **`/api/health`.** A route that needs no database. Handy to check that the deploy is alive.
5. **Database middleware.** Before any other `/api` route, `connectDB()` runs. On Vercel each request may start a fresh function, so `db.js` caches the connection.
6. **Route mounting.** `app.use('/api/jobs', jobRoutes)` and the others. Show one of them: `server/routes/jobs.js` points each URL and method at a controller function.
7. **404 for unknown API routes.** Always JSON, never HTML.
8. **One error handler at the bottom.** Validation errors become a 400 with a readable message, bad JSON becomes a 400, everything else is a 500 and is logged. Controllers just call `next(err)`.

## Three ideas to explain simply

**Sign in.** The password is hashed with bcrypt and never stored as text. After sign in the server returns a JWT. The browser sends it as `Authorization: Bearer <token>`. `requireAuth` in `server/middleware/auth.js` checks it and puts the user id on the request.

**Your data stays yours.** Every job query includes the signed-in user's id. Asking for someone else's job returns 404, as if it did not exist.

**The AI cannot change facts.** The OpenAI key lives only on the server (`server/lib/openai.js`). `server/lib/resumeRules.js` takes the AI's answer and keeps only reworded bullets, highlights and summary. Names, dates, employers, schools, skills and certifications are copied back from the original. There is a unit test for this.

## Files worth opening on screen

| File | Why |
|---|---|
| `server/app.js` | The whole API in one place |
| `server/routes/jobs.js` and `server/controllers/jobController.js` | One full CRUD example |
| `server/middleware/auth.js` | 20 lines, easy to explain |
| `server/routes/resumeAI.js` | Four small AI routes sharing one helper |
| `src/pages/ResumeBuilder.jsx` | Shows the two tabs, only 20 lines |
| `.github/workflows/ci.yml` | Test and build on every pull request |

The PDF reader (`src/lib/resumeFile.js`) and parser (`src/lib/resumeParse.js`) are long. Describe what they do in one sentence each and do not read them out.

## Likely questions

- **Why a serverless API?** Vercel runs Express as a function, so there is no server to manage. That is why the database connection is cached.
- **Where is the password checked?** In the auth controller with bcrypt compare. The route file only maps the URL.
- **What if the AI key is missing?** The AI routes return a clear 503 message and the rest of the app keeps working.
- **What was hard?** Merging two diverged branches (23 conflicts), port 5000 used by macOS AirPlay, and running Express on Vercel.
- **What would you add?** Email reminders, Google sign in, resume file storage, live job import.

## Before you record

1. Sign in on the live site and add two or three sample jobs.
2. Have a sample PDF résumé ready for the import demo.
3. Check that `OPENAI_API_KEY` is set in Vercel if you want to show the AI buttons.
4. Close other tabs and raise the browser zoom so code and pages are readable.
