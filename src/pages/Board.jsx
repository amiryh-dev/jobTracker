import { useState } from 'react';
import { useJobs } from '../context/JobsContext.jsx';
import JobCard from '../components/JobCard.jsx';
import { STATUSES, labelOf } from '../lib/helpers.js';
import { hintOf, nextStatus, nextStep } from '../lib/workflow.js';
import { useJobActions } from '../lib/useJobActions.js';
import Icon from '../components/Icon.jsx';

// The pipeline: drag a job to the stage it has reached. Each card shows what to do next.
export default function Board() {
  const { jobs, matchesSearch, updateJob, setEditing, showToast } = useJobs();
  const { advance } = useJobActions();
  const [over, setOver] = useState('');
  const [dragId, setDragId] = useState('');

  const drop = async (status) => {
    setOver('');
    const job = jobs.find((j) => j.id === dragId);
    setDragId('');
    if (!job || job.status === status) return;
    try {
      await updateJob(job.id, { status }, `Moved ${job.company} to ${STATUSES.find((s) => s.key === status).label}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div className="board">
      {STATUSES.map((s) => {
        const items = jobs.filter((j) => j.status === s.key && matchesSearch(j));
        return (
          <section key={s.key} className={`col glass${over === s.key ? ' over' : ''}`} aria-label={`${s.label} column`}
            onDragOver={(e) => { e.preventDefault(); setOver(s.key); }}
            onDragLeave={() => setOver('')}
            onDrop={(e) => { e.preventDefault(); drop(s.key); }}>
            <h3><i style={{ background: s.color }} />{s.label}<span>{items.length}</span></h3>
            <p className="col-hint">{hintOf(s.key)}</p>
            {items.length ? items.map((j) => (
              <JobCard key={j.id} job={j} onOpen={setEditing} dragging={dragId === j.id}
                next={nextStep(j)}
                advance={nextStatus(j.status) ? { label: labelOf(nextStatus(j.status)), run: () => advance(j) } : null}
                dragProps={{ draggable: true, onDragStart: () => setDragId(j.id), onDragEnd: () => setDragId('') }} />
            )) : <div className="drop-hint">Drag a card here</div>}
            {s.key === 'Wishlist' && (
              <button className="add-card" onClick={() => setEditing({ status: 'Wishlist' })}><Icon name="plus" />Add job</button>
            )}
          </section>
        );
      })}
    </div>
  );
}
