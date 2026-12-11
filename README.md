# Job Tracker

COMP229 – Web Application Development · Team **Next Step**

A MERN web app for tracking job applications from Wishlist to Offer, with a résumé builder, a cover letter builder and an AI career coach.

**Live site:** https://job-tracker-wheat-eight.vercel.app

## Features

- Sign up, sign in and sign out with JWT. Edit your profile or delete your account.
- Tracker: drag and drop board, applications list (search, filter, sort, CSV export), interviews and follow up reminders.
- Dashboard with charts, plus weekly goals that update from your recent activity.
- Job Search: open LinkedIn, Indeed, Google Jobs and Job Bank in one click, or paste a posting link to fill in a job.
- Resume Builder: import a PDF, Word (.docx), text, Markdown, RTF or JSON file. Each section (contact, highlights, skills, education, experience, certifications) is filled in and shown in a one-page layout you can print to PDF.
- Cover Letter tab: pick a job from your board and write the letter with AI, or paste your own.
- AI tools: coach chat, **Fix with AI** (rewords your bullets, never changes facts), **Sort with AI** (organises messy pasted text) and **Write letter**.
- Match percentage between your résumé and the jobs you saved.

## Tech stack

| Layer | Technology |
|---|---|
| Front end (View) | React 18 + Vite, React Router |
| Back end | Node.js + Express (MVC) |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT (Bearer token) + bcrypt password hashing |
| AI | OpenAI Chat Completions, called only from the server |
| Hosting | Vercel (static front end + serverless API) |

## Project structure (MVC)

```
api/index.js            Vercel serverless entry, loads server/app.js
server/
  app.js                Express app: middleware, routes, error handler
  db.js                 MongoDB connection (cached for serverless)
  dev.js                Local dev server
  models/               M: Mongoose schemas (User, Job)
  controllers/          C: request logic (auth, jobs, users)
  routes/               URL to controller mapping, plus chat, referrals and resume AI
  middleware/auth.js    JWT sign + requireAuth guard
  lib/                  openai.js (one OpenAI call) and resumeRules.js (keeps AI from changing facts)
src/                    V: React front end (pages, components, context, lib)
  lib/resumeFile.js     reads PDF and DOCX text in the browser
  lib/resumeParse.js    sorts that text into résumé sections
docs/WALKTHROUGH.md     10 minute presentation script
```

## Getting started

```bash
npm install
cp .env.example .env     # then fill in MONGODB_URI and JWT_SECRET
npm run dev              # API on http://localhost:5001, web on Vite's port
```

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB Atlas connection string |
| `JWT_SECRET` | yes | Long random string used to sign tokens |
| `OPENAI_API_KEY` | no | Turns on the AI coach and the résumé and cover letter AI tools |
| `OPENAI_MODEL` | no | Defaults to `gpt-4o-mini` |

## API

All routes except `signup`, `signin` and `health` need the header `Authorization: Bearer <token>`.

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account, returns `{ token, user }` |
| POST | `/api/auth/signin` | Sign in, returns `{ token, user }` |
| GET | `/api/auth/me` | Current signed-in user |

### Users (CRUD on your own account)
| Method | Route | Description |
|---|---|---|
| GET | `/api/users/me` | Read profile |
| PUT | `/api/users/me` | Update `name`, `email`, `password` (email and password changes need `currentPassword`) |
| DELETE | `/api/users/me` | Delete account and all its applications (needs `currentPassword`) |

### Jobs (CRUD on job applications)
| Method | Route | Description |
|---|---|---|
| GET | `/api/jobs` | List your applications |
| GET | `/api/jobs/:id` | Read one application |
| POST | `/api/jobs` | Create an application |
| PUT | `/api/jobs/:id` | Update an application |
| DELETE | `/api/jobs/:id` | Delete an application |

### AI (needs `OPENAI_API_KEY`, 12 requests per minute per user)
| Method | Route | Description |
|---|---|---|
| POST | `/api/chat` | AI career coach conversation |
| POST | `/api/resume-ai/fix` | Reword résumé bullets. Names, dates, employers, schools, skills and certifications are locked |
| POST | `/api/resume-ai/parse` | Turn pasted résumé text into sections |
| POST | `/api/resume-ai/letter` | Write a cover letter body from your résumé and a job |
| POST | `/api/resume-ai/letter-fix` | Improve the wording of a cover letter |

### Authorization
- Requests without a valid token get **401**.
- Every job query is filtered by the signed-in user's id, so a user can never read, edit or delete another user's applications (they get **404**).

## Tests

```bash
npm test        # unit tests (Vitest): helpers, résumé parser, AI fact locking, models, auth
npm run e2e     # Cypress end to end tests against a running app
```

Every pull request runs `npm test` and `npm run build` in GitHub Actions (`.github/workflows/ci.yml`).

## Deployment

Work happens on a feature branch, then goes through two pull requests: feature to `main`, then `main` to `production`. Vercel redeploys the live site when `production` changes. Set `MONGODB_URI`, `JWT_SECRET` and optionally `OPENAI_API_KEY` in the Vercel project settings.

## Known limits

- Scanned PDFs (pictures of text) and old binary `.doc` files cannot be read. Save as `.docx` or PDF, or paste the text.
- A PDF that stores some text in an embedded font shows `[unreadable text]` in that spot so nothing is dropped silently.
- Live job listings are not included. The Job Search page opens the job boards instead.
- Email reminders are not built.

## Team Next Step

| Role | Focus |
|---|---|
| Project Manager | Scope and user stories, Jira board, Cypress tests, final integration |
| Back-End Developer | MongoDB models, Express REST API, JWT auth, Atlas database |
| DevOps Engineer | GitHub repo and branches, Vercel deployment, GitHub Actions CI/CD |
| Front-End Developer | React pages and navigation, board, dashboard, responsive and dark UI |
