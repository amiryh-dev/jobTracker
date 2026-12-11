import express from 'express';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import authRoutes from './routes/auth.js';
import jobRoutes from './routes/jobs.js';
import jobLinkRoutes from './routes/jobLink.js';
import jobSearchRoutes from './routes/jobSearch.js';
import userRoutes from './routes/users.js';
import resumeAiRoutes from './routes/resumeAI.js';
import { chatRoutes, referralRoutes } from './routes/extras.js';

if (!process.env.JWT_SECRET) console.warn('JWT_SECRET is not set. Sign in will fail until you add it.');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// A few safe default security headers (no extra package needed)
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Make sure MongoDB is connected before any route that needs it
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    res.status(503).json({ message: 'Cannot reach the database right now. Try again in a moment.' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/job-link', jobLinkRoutes);
app.use('/api/job-search', jobSearchRoutes);
app.use('/api/users', userRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/resume-ai', resumeAiRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found.' }));

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first?.message || 'Some fields are not valid.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must be valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

export default app;
