# CI/CD demo (Project Part 2, B.2) — Kush

**CI:** `.github/workflows/ci.yml` (copy in this folder: `ci.yml`) runs `npm ci`, `npm test` and `npm run build` on every push and pull request.
**CD:** Vercel is connected to the GitHub repo and redeploys automatically when `main` changes.

> **Important:** `.github` is currently listed in `.gitignore`, so the workflow is not pushed to GitHub and the CI check will not run. Remove the `.github` line from `.gitignore` before the demo.

## Steps

1. Open the live site (https://job-tracker-wheat-eight.vercel.app) and take **screenshot 1 (before)** of the landing page footer.
2. Create a branch:
   ```bash
   git checkout main && git pull
   git checkout -b cicd-demo
   ```
3. Make a visible change. Example: in `src/pages/Landing.jsx`, in the footer, change
   `© 2026 Job Tracker · COMP229 team project, Centennial College`
   to
   `© 2026 Job Tracker · COMP229 team project, Centennial College · Final release`
4. Commit and push:
   ```bash
   git add src/pages/Landing.jsx
   git commit -m "Add final release note to footer"
   git push -u origin cicd-demo
   ```
5. On GitHub, open a pull request from `cicd-demo` into `main`. Wait for the **CI** check to turn green. Take **screenshot 2** of the PR with the green check (and the Vercel preview link if shown).
6. Merge the pull request.
7. Wait for Vercel to finish deploying (Vercel dashboard → Deployments shows "Ready"), refresh the live URL, and take **screenshot 3 (after)** showing the new footer text.
8. Save the three screenshots in this folder as `1-before.png`, `2-pull-request.png`, `3-after.png`.
