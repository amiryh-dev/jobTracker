import { Router } from 'express';
import crypto from 'crypto';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

// GET /api/referrals: the signed-in user's invite code, how many friends joined with it,
// and when each one joined (first name only) for the charts.
export const referralRoutes = Router();
referralRoutes.use(requireAuth);
referralRoutes.get('/', async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ message: 'Account not found. Sign in again.' });
    if (!user.referralCode) {
      user.referralCode = crypto.randomBytes(4).toString('hex');
      await user.save();
    }
    const count = await User.countDocuments({ referredBy: user._id });
    const friends = await User.find({ referredBy: user._id }).sort({ createdAt: 1 }).select('name createdAt').lean();
    const joined = friends.map((f) => ({ name: String(f.name || '').split(' ')[0], at: f.createdAt }));
    res.json({ code: user.referralCode, count, joined });
  } catch (err) {
    next(err);
  }
});

const SYSTEM =
  'You are a friendly, practical career coach inside a job application tracker. Help with resumes, cover letters, ' +
  'interview preparation, follow up emails, salary questions and job search planning. Keep answers short and concrete, ' +
  'use plain language, and ask one clarifying question when you need more detail. The user is most likely job searching in Canada.';

// POST /api/chat: forwards the conversation to OpenAI. The key stays on the server.
export const chatRoutes = Router();
chatRoutes.use(requireAuth);
chatRoutes.post('/', async (req, res, next) => {
  try {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      return res.status(503).json({ message: 'AI Discussion is not set up yet. Add OPENAI_API_KEY to the Vercel project settings.' });
    }
    const incoming = Array.isArray(req.body.messages) ? req.body.messages : [];
    const messages = incoming
      .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ message: 'Send a message to start the conversation.' });
    }

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM }, ...messages],
        max_tokens: 700,
      }),
    });
    if (!r.ok) {
      console.error('OpenAI request failed with status', r.status);
      return res.status(502).json({ message: 'The AI service could not answer right now. Try again in a moment.' });
    }
    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content?.trim();
    res.json({ reply: reply || 'Sorry, I could not come up with an answer. Try rephrasing.' });
  } catch (err) {
    next(err);
  }
});
