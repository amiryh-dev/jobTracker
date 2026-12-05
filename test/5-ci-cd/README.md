# CI/CD demo (Project Part 2, B.2) — Kush

**CI:** `.github/workflows/ci.yml` (copy in this folder: `ci.yml`) runs `npm ci`, `npm test` and `npm run build` on every pull request and on every push to `main` or `production`.
**CD:** Vercel is connected to the GitHub repo and redeploys the live site automatically when the `production` branch changes.

Flow: new branch → pull request into `main` (CI runs) → merge → pull request `main` → `production` → merge → Vercel deploys.

## Steps

1. Open the live site (https://job-tracker-wheat-eight.vercel.app) and take **screenshot 1 (before)**.
2. The new branch `release/part2` is already pushed. On GitHub, open a pull request from `release/part2` into `main`. Wait for the **CI** check to turn green and take **screenshot 2** of the pull request with the green check.
3. Merge the pull request into `main`.
4. Open a second pull request from `main` into `production`, wait for CI, and merge it.
5. Wait for Vercel to finish deploying (Vercel dashboard → Deployments shows "Ready"), refresh the live URL, and take **screenshot 3 (after)** showing the new design.
6. Save the three screenshots in this folder as `1-before.png`, `2-pull-request.png`, `3-after.png`.
