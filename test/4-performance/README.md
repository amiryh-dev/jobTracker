# Performance check and improvements

**Project requirement (Part B, 2):** "Check and improve the performance of your application."

Measured with **Lighthouse 13.5** (Chrome DevTools → Lighthouse, **Desktop** mode) on the landing page.

## Before and after

| | Before | After |
|---|---|---|
| Screenshot | [`before.png`](before.png) | [`after.png`](after.png) |
| Full report | [`before.report.html`](before.report.html) | [`after.report.html`](after.report.html) |
| What was measured | `http://localhost:5173` (development server, `npm run dev`) | `http://localhost:4173` (optimized production build, `npm run build` + `vite preview`) |
| **Performance** | **55** | **100** |
| Accessibility | 96 | 96 |
| Best Practices | 96 | 96 |
| SEO | 100 | 100 |
| First Contentful Paint | 4.8 s | 0.5 s |
| Largest Contentful Paint | 8.9 s | 0.5 s |
| Total Blocking Time | 0 ms | 0 ms |
| Cumulative Layout Shift | 0 | 0.002 |
| Total download size | 10,647 KiB | 117 KiB |

Numbers in the table are from the screenshots. The `.report.html` / `.report.json` files are full Lighthouse reports of the same two pages, run again a few minutes later, so their numbers differ slightly (Lighthouse varies a little between runs): before 55 / FCP 4.8 s / LCP 9.1 s, after 100 / FCP 0.7 s / LCP 0.7 s.

The "before" run flagged: *Minify JavaScript* (1,981 KiB), *Reduce unused JavaScript* (4,852 KiB) and *Avoid enormous network payloads* (10,647 KiB). The production build fixes all three: the code is minified, unused code is removed, and only the parts of each page that are needed are loaded.

## What we changed in the code

These changes are part of the "after" build:

1. **Removed the icon font.** Icons used to come from a CDN as two render-blocking stylesheets and ~273 KiB of font files, for about 20 icons. We now import only the icons we use from `@phosphor-icons/react` (`src/components/Icon.jsx`), so the build keeps just those.
2. **Route code splitting.** `src/App.jsx` loads pages with `React.lazy`. Visitors on the landing page do not download the app pages, and signed in users never download the landing page.
3. **robots.txt** added in `public/` (SEO).
4. **Color contrast.** Darker primary blue (#0071E3) and muted text so text passes WCAG AA.
5. **Heading order.** The decorative product preview on the landing page is one labelled image, so it no longer breaks the heading outline.

We also measured each change on its own with the Lighthouse CLI in **Mobile** mode (slow 4G, slower CPU) on the production build: Performance **79 → 96**, SEO **91 → 100**, page size **404 → 117 KiB**, First Contentful Paint **3.9 s → 1.8 s**. Those reports are `code-changes-mobile-before.report.html` and `code-changes-mobile-after.report.html`.

## How to measure again

```bash
npm run build && npx vite preview --port 4173
```

Open http://localhost:4173 in an Incognito window → DevTools → Lighthouse → Desktop → Analyze page load. Or run it on the deployed Vercel URL.
