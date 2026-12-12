import { Navigate, useSearchParams } from 'react-router-dom';
import Goals from './Goals.jsx';
import ReferFriend from './ReferFriend.jsx';
import KnowledgeBase from './KnowledgeBase.jsx';
import '../toolkit.css';

// One home for the extras. Old links such as /weekly-goals redirect to the matching tab.
const TABS = [
  { key: 'goals', label: 'Goals' },
  { key: 'refer', label: 'Referrals' },
  { key: 'guides', label: 'Guides' },
];

export default function Toolkit() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'goals';
  if (!TABS.some((t) => t.key === tab)) return <Navigate to='/toolkit?tab=goals' replace />;

  return (
    <>
      <div className='toolbar'>
        <div className='seg' role='tablist' aria-label='Toolkit'>
          {TABS.map((t) => (
            <button key={t.key} role='tab' aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setParams({ tab: t.key }, { replace: true })}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {tab === 'goals' && <Goals />}
      {tab === 'refer' && <ReferFriend />}
      {tab === 'guides' && <KnowledgeBase />}
    </>
  );
}
