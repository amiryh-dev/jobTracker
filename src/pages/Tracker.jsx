import { Navigate, useSearchParams } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import Board from './Board.jsx';
import Applications from './Applications.jsx';
import Interviews from './Interviews.jsx';

const TABS = [
  { key: 'board', label: 'Board' },
  { key: 'list', label: 'List' },
  { key: 'interviews', label: 'Interviews' },
];

// One page for the whole application pipeline. Board, List and Interviews all
// read the same jobs from JobsContext, so they belong together instead of on
// three separate pages that show the same data.
export default function Tracker() {
  const { jobs } = useJobs();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'board';

  const open = jobs.filter((j) => !['Offer', 'Rejected'].includes(j.status)).length;
  const interviewed = jobs.filter((j) => j.interviewDate).length;
  const counts = { board: open, list: jobs.length, interviews: interviewed };

  if (!TABS.some((t) => t.key === tab)) return <Navigate to='/tracker?tab=board' replace />;

  const setTab = (key) => {
    const next = new URLSearchParams(params);
    next.set('tab', key);
    next.delete('status');
    setParams(next, { replace: true });
  };

  return (
    <>
      <div className='toolbar'>
        <div className='seg' role='tablist' aria-label='Tracker view'>
          {TABS.map((t) => (
            <button key={t.key} role='tab' aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
              {t.label} <span className='chip-n'>{counts[t.key]}</span>
            </button>
          ))}
        </div>
      </div>
      {tab === 'board' && <Board />}
      {tab === 'list' && <Applications />}
      {tab === 'interviews' && <Interviews />}
    </>
  );
}
