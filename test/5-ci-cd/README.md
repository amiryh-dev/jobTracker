# CI/CD demo (Project Part 2, B.2) — Kush

**CI:** `.github/workflows/ci.yml` (copy in this folder: `ci.yml`) runs `npm ci`, `npm test` and `npm run build` on every pull request and on every push to `main` or `production`.
**CD:** Vercel is connected to the GitHub repo and redeploys the live site automatically when the `production` branch changes.

Flow: new branch → pull request into `main` (CI runs) → merge → pull request `main` → `production` → merge → Vercel deploys.

## Result ✅

| Step | What happened | Evidence |
|---|---|---|
| Before | Live site (https://job-tracker-wheat-eight.vercel.app) showing the previous version | [`1-before.png`](1-before.png) |
| New branch | `release/part2` pushed; pull request [#4](https://github.com/amiryh-dev/jobTracker/pull/4) into `main` | [`2-pull-request.png`](2-pull-request.png) |
| CI | GitHub Actions `test-and-build` and Vercel checks passed on the pull request | [`2b-ci-checks.png`](2b-ci-checks.png) |
| Merge to main | Pull request #4 merged into `main` by Kush | [#4](https://github.com/amiryh-dev/jobTracker/pull/4) |
| Deploy | Pull request [#5](https://github.com/amiryh-dev/jobTracker/pull/5) `main` → `production` merged by Kush; CI passed; Vercel deployed automatically | [`2c-production-pr.png`](2c-production-pr.png) |
| After | Live site showing the new landing page and design | [`3-after.png`](3-after.png) |

## How to repeat it

1. Take a screenshot of the live site.
2. Create a branch, commit a change and push it. Open a pull request into `main` and wait for the green CI check.
3. Merge it, then open a pull request from `main` into `production` and merge it.
4. When Vercel → Deployments shows **Ready**, refresh the live site and take the after screenshot.
