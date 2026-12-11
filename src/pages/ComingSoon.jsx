import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const COPY = {
  '/resume-builder': ['Resume Builder', 'Build and download a resume for each role.'],
  '/job-search': ['Job Search', 'Search job boards and save roles straight to your board.'],
  '/ai-discussion': ['AI Discussion', 'Chat with an AI assistant about your search, resume and interviews.'],
  '/weekly-goals': ['Weekly Goals', 'Set your own weekly targets and track your streak.'],
  '/refer-a-friend': ['Refer a Friend', 'Share your personal link so friends can sign up.'],
  '/knowledge-base': ['Knowledge Base', 'Guides on resumes, interviews and follow ups.'],
};

export default function ComingSoon() {
  const { pathname } = useLocation();
  const [title, text] = COPY[pathname] || ['This page', 'It is on the way.'];
  return (
    <div className='panel welcome'>
      <h2>{title} is coming soon</h2>
      <p className='muted'>{text}</p>
      <Link className='btn primary' to='/tools'><Icon name='folder' />Browse all tools</Link>
    </div>
  );
}
