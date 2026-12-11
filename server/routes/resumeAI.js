import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { askOpenAI } from '../lib/openai.js';
import { cleanBody, cleanChanges, cleanResume, lockFacts } from '../lib/resumeRules.js';

// POST /api/resume-ai/fix | parse | letter | letter-fix
const router = Router();
router.use(requireAuth);

// At most 12 AI calls per minute for each signed-in user (kept in memory, good enough for one instance).
const recent = new Map();
router.use((req, res, next) => {
  const now = Date.now();
  const hits = (recent.get(req.userId) || []).filter((t) => now - t < 60000);
  if (hits.length >= 12) return res.status(429).json({ message: 'Too many AI requests. Wait a minute and try again.' });
  recent.set(req.userId, [...hits, now]);
  next();
});

const NO_INVENTING = 'Never invent employers, dates, schools, tools, numbers or achievements.';
const SHAPE =
  '{"name","email","phone","location","links","title","focus","summary","highlights","skillGroups":[{"label","items"}],' +
  '"experience":[{"role","company","location","dates","bullets","kind"}],' +
  '"education":[{"degree","school","location","gpa","dates","note","projectTitle","projectBullets"}],' +
  '"certifications":[{"name","issuer","date"}]}';

// Runs one AI task and turns errors into clean JSON responses.
const handle = (task) => async (req, res, next) => {
  try {
    res.json(await task(req.body || {}));
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
};
const bad = (message) => Object.assign(new Error(message), { status: 400 });
const need = (cond, message) => { if (!cond) throw bad(message); };

router.post('/fix', handle(async ({ resume, job }) => {
  need(resume && typeof resume === 'object', 'Send a resume to improve.');
  const out = await askOpenAI({
    json: true,
    maxTokens: 2500,
    system:
      'You are a careful resume editor for a job seeker in Canada. Improve the wording: start bullets with strong action verbs, ' +
      'use past tense for finished roles, remove filler, fix spelling and grammar, keep bullets short. ' +
      `${NO_INVENTING} Reply as JSON: {"resume": <same shape as the input>, "changes": [up to 8 short sentences about what you changed]}.`,
    user: JSON.stringify({ resume: cleanResume(resume), targetJob: typeof job === 'string' ? job.slice(0, 3000) : '' }),
  });
  return { resume: lockFacts(cleanResume(resume), out.resume), changes: cleanChanges(out.changes) };
}));

router.post('/parse', handle(async ({ text }) => {
  need(typeof text === 'string' && text.trim().length > 30, 'Paste or upload some resume text first.');
  const out = await askOpenAI({
    json: true,
    maxTokens: 3000,
    system:
      `Turn raw resume text into JSON with this shape: ${SHAPE}. Copy facts from the text only. Join wrapped lines. ` +
      'highlights, bullets and projectBullets are strings with one item per line. kind is "related" for relevant jobs, ' +
      '"additional" for other jobs and "project" for projects. Leave unknown fields empty. ' + NO_INVENTING,
    user: text.slice(0, 12000),
  });
  return { resume: cleanResume(out.resume || out) };
}));

router.post('/letter', handle(async ({ resume, job, tone }) => {
  need(resume && typeof resume === 'object', 'Fill in your resume first.');
  need(job && (job.company || job.position), 'Add the company or the job title.');
  const out = await askOpenAI({
    json: true,
    system:
      'Write the body of a cover letter: 4 short paragraphs, 250 to 320 words, specific to the job, using only facts from the resume. ' +
      `Tone: ${['friendly', 'confident', 'formal'].includes(tone) ? tone : 'professional'}. No placeholders in brackets, no greeting, no sign-off. ` +
      `${NO_INVENTING} Reply as JSON: {"body": "paragraphs separated by a blank line"}.`,
    user: JSON.stringify({
      resume: cleanResume(resume),
      job: { company: String(job.company || '').slice(0, 120), position: String(job.position || '').slice(0, 120), description: String(job.description || '').slice(0, 3000) },
    }),
  });
  return { body: cleanBody(out.body) };
}));

router.post('/letter-fix', handle(async ({ body }) => {
  need(typeof body === 'string' && body.trim().length > 30, 'Write or generate a letter first.');
  const out = await askOpenAI({
    json: true,
    system:
      'Improve the clarity, grammar and flow of this cover letter body. Keep every fact and keep the length close to the original. ' +
      `${NO_INVENTING} Reply as JSON: {"body": "...", "changes": [up to 6 short sentences]}.`,
    user: body.slice(0, 6000),
  });
  return { body: cleanBody(out.body), changes: cleanChanges(out.changes) };
}));

export default router;
