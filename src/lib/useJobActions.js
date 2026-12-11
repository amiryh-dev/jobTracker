import { useJobs } from '../context/JobsContext.jsx';
import { advancePatch } from './workflow.js';
import { fmtDate, labelOf, toISO } from './helpers.js';

// Actions shared by the pipeline, the applications list and the next steps list.
export function useJobActions() {
  const { updateJob, showToast } = useJobs();

  // Move a job one stage forward.
  const advance = async (job) => {
    const move = advancePatch(job);
    if (!move) return;
    try {
      await updateJob(job.id, move.patch, `Moved ${job.company} to ${labelOf(move.to)}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  // After following up, check in again in a week.
  const followedUp = async (job) => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const date = toISO(d);
    try {
      await updateJob(job.id, { followUpDate: date }, `Next follow-up for ${job.company}: ${fmtDate(date)}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return { advance, followedUp };
}
