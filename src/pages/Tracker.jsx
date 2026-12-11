import { Navigate, useSearchParams } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import { buildTodos } from '../lib/workflow.js';
import FlowStrip from '../components/FlowStrip.jsx';
import Board from './Board.jsx';
import Applications from './Applications.jsx';
import Interviews from './Interviews.jsx';
import '../workflow.css';

// The tab keys stay the same so older links still work. Only the names people see changed.
const TABS = [
  { key: 'board', label: 'Pipeline' },
  { key: 'list', label: 'Applications' },
  { key: 'interviews', label: 'Next steps' },
];

// One page for the whole job search workflow. The strip on top shows the stages and the next step.
// Pipeline, Applications and Next steps all read the same jobs from JobsContext.
export default function Tracker() {
  const { jobs } = useJobs();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'board';

  const open = jobs.filter((j) => !['Offer', 'Rejected'].includes(j.status)).length;
  const counts = { board: open, list: jobs.length, interviews: buildTodos(jobs).length };

  if (!TABS.some((t) => t.key === tab)) return <Navigate to='/tracker?tab=board' replace />;

  const setTab = (key) => {
    const next = new URLSearchParams(params);
    next.set('tab', key);
    next.delete('status');
    setParams(next, { replace: true });
  };

  // Clicking a stage in the strip shows the applications in that stage.
  const showStage = (status) => setParams({ tab: 'list', status });

  return (
    <>
      <FlowStrip onStage={showStage} />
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
