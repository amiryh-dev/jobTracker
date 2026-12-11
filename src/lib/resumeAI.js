import { api } from '../api.js';

// Thin wrappers around the server's /api/resume-ai routes. The OpenAI key stays on the server.
const post = (path, body) => api(`/resume-ai/${path}`, { method: 'POST', body });

export const aiFixResume = (resume, job = '') => post('fix', { resume, job });
export const aiParseResume = (text) => post('parse', { text });
export const aiWriteLetter = (resume, job, tone) => post('letter', { resume, job, tone });
export const aiFixLetter = (body) => post('letter-fix', { body });
