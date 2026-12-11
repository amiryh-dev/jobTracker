import { useSearchParams } from 'react-router-dom';
import ResumeEditor from '../components/ResumeEditor.jsx';
import LetterEditor from '../components/LetterEditor.jsx';

// One page, two tabs: /resume-builder (resume) and /resume-builder?tab=letter (cover letter).
export default function ResumeBuilder() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'letter' ? 'letter' : 'resume';

  return (
    <>
      <div className='rb-tabs' role='tablist'>
        <button role='tab' aria-selected={tab === 'resume'} className={`btn${tab === 'resume' ? ' primary' : ''}`} onClick={() => setParams({})}>Resume</button>
        <button role='tab' aria-selected={tab === 'letter'} className={`btn${tab === 'letter' ? ' primary' : ''}`} onClick={() => setParams({ tab: 'letter' })}>Cover letter</button>
      </div>
      {tab === 'resume' ? <ResumeEditor /> : <LetterEditor />}
    </>
  );
}
