import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { mapAdzuna } from '../lib/adzuna.js';

// GET /api/job-search?what=...&where=...&page=1  Live Canadian job listings from Adzuna. The keys stay on the server.
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const id = process.env.ADZUNA_APP_ID;
  const key = process.env.ADZUNA_APP_KEY;
  if (!id || !key) {
    return res.status(503).json({ message: 'Job listings are not set up yet. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to the Vercel project settings.' });
  }
  const what = String(req.query.what || '').trim().slice(0, 100);
  const where = String(req.query.where || '').trim().slice(0, 100);
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 20);
  if (!what) return res.status(400).json({ message: 'Enter a role or keyword to search.' });

  const params = new URLSearchParams({ app_id: id, app_key: key, results_per_page: '20', 'content-type': 'application/json', what });
  if (where) params.set('where', where);
  try {
    const r = await fetch(`https://api.adzuna.com/v1/api/jobs/ca/search/${page}?${params}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) {
      console.error('Adzuna request failed with status', r.status);
      return res.status(502).json({ message: 'The job listings service could not answer right now. Try again in a moment.' });
    }
    res.json({ ...mapAdzuna(await r.json()), page });
  } catch (err) {
    console.error('Adzuna request failed:', err.name);
    res.status(502).json({ message: 'The job listings service could not answer right now. Try again in a moment.' });
  }
});

export default router;
