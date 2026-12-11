// The job search workflow: Saved, Applied, Interview, Offer. Everything here is worked out from the
// fields a job already has (status, dates, link), so nothing extra is stored.
import { daysFrom, fmtDate, today } from './helpers.js';

export const FLOW = [
  { key: 'Wishlist', label: 'Saved', hint: 'Tailor your resume, then apply' },
  { key: 'Applied', label: 'Applied', hint: 'Follow up and wait for a reply' },
  { key: 'Interview', label: 'Interview', hint: 'Prepare, attend, then say thanks' },
  { key: 'Offer', label: 'Offer', hint: 'Review the offer and reply' },
];

export const hintOf = (key) => FLOW.find((s) => s.key === key)?.hint || 'Closed. Not moving forward.';
export const stageIndex = (status) => FLOW.findIndex((s) => s.key === status);

export function nextStatus(status) {
  const i = stageIndex(status);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1].key : null;
}

// What to save when a job moves one step forward. Moving to Applied also records today's date.
export function advancePatch(job) {
  const to = nextStatus(job.status);
  if (!to) return null;
  return { to, patch: { status: to, ...(to === 'Applied' && !job.appliedDate ? { appliedDate: today() } : {}) } };
}

const when = (d) => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`);
const ago = (d) => `${d} day${d === 1 ? '' : 's'} ago`;

// The one thing to do next for a job: { kind, title, detail, level, days? }. Closed jobs have none.
export function nextStep(job) {
  const s = job.status;
  if (s === 'Wishlist') {
    return { kind: 'apply', title: 'Apply to this job', detail: job.jobLink ? 'Tailor your resume, then apply on the posting.' : 'Tailor your resume, then apply.', level: 'later' };
  }
  if (s === 'Applied') {
    if (job.followUpDate) {
      const d = daysFrom(job.followUpDate);
      if (d <= 0) return { kind: 'followup', title: 'Follow up now', detail: d === 0 ? 'Your follow-up is due today.' : `Your follow-up was due ${ago(-d)}.`, level: 'urgent', days: d };
      if (d <= 3) return { kind: 'followup', title: `Follow up ${when(d)}`, detail: 'Send a short note to the recruiter.', level: 'soon', days: d };
      return { kind: 'wait', title: 'Wait for a reply', detail: `Follow up on ${fmtDate(job.followUpDate)}.`, level: 'later', days: d };
    }
    const sinceApplied = job.appliedDate ? -daysFrom(job.appliedDate) : 0;
    if (sinceApplied >= 7) return { kind: 'followup', title: 'Follow up', detail: `It has been ${sinceApplied} days since you applied.`, level: 'soon', days: 0 };
    return { kind: 'plan', title: 'Set a follow-up date', detail: 'Pick a day to check in.', level: 'later' };
  }
  if (s === 'Interview') {
    if (!job.interviewDate) return { kind: 'plan', title: 'Add the interview date', detail: 'Open the job and set the date and type.', level: 'soon' };
    const d = daysFrom(job.interviewDate);
    const what = `${fmtDate(job.interviewDate)}${job.interviewType ? ` \u00b7 ${job.interviewType}` : ''}`;
    if (d >= 0) return { kind: 'interview', title: d === 0 ? 'Interview today' : `Interview ${when(d)}`, detail: what, level: d <= 2 ? 'urgent' : d <= 7 ? 'soon' : 'later', days: d };
    if (d >= -3) return { kind: 'thanks', title: 'Send a thank-you note', detail: `Your interview was ${ago(-d)}.`, level: 'soon', days: d };
    return { kind: 'result', title: 'Update the result', detail: 'Move this job to Offer or Rejected.', level: 'soon', days: d };
  }
  if (s === 'Offer') return { kind: 'offer', title: 'Review and reply to the offer', detail: 'Compare it with your goals and respond before the deadline.', level: 'urgent' };
  return null;
}

const LEVEL = { urgent: 1, soon: 2, later: 3 };

// The to-do list: upcoming interviews first, then urgent, soon and later tasks. Waiting is not a task.
export function buildTodos(jobs) {
  return jobs
    .map((job) => {
      const step = nextStep(job);
      return step && step.kind !== 'wait' ? { id: job.id, job, ...step, rank: step.kind === 'interview' ? 0 : LEVEL[step.level], days: step.days ?? 999 } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank || a.days - b.days || a.job.company.localeCompare(b.job.company));
}

const TIPS = {
  'Phone screen': 'Practise a 60 second intro and keep your resume open.',
  Technical: 'Review the skills in the posting and practise solving problems out loud.',
  Behavioural: 'Prepare three stories with the situation, action and result.',
  'On-site': 'Plan your route and bring copies of your resume.',
};
export const prepTip = (type) => TIPS[type] || 'Research the company and prepare two questions to ask.';
