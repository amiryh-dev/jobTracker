import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { PageError, fetchHtml } from '../lib/safeFetch.js';
import { parseJobHtml } from '../lib/jobPosting.js';

// GET /api/job-link?url=...  Opens a public job posting and returns { company, position, location, description, found }.
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const link = String(req.query.url || '').trim().slice(0, 2000);
  if (!/^https?:\/\/\S+$/i.test(link)) {
    return res.status(400).json({ message: 'Paste a link that starts with http:// or https://' });
  }
  try {
    res.json(parseJobHtml(await fetchHtml(link)));
  } catch (err) {
    const message = err instanceof PageError ? err.message : 'Could not open that page.';
    res.json({ found: false, company: '', position: '', location: '', description: '', message });
  }
});

export default router;
