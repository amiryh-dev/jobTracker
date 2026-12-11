import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';

export default function ReferFriend() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api('/referrals').then(setInfo).catch((e) => setError(e.message));
  }, []);

  const link = info ? `${window.location.origin}/signup?ref=${info.code}` : '';
  const mail = `mailto:?subject=${encodeURIComponent('Try Job Tracker')}&body=${encodeURIComponent(`I use Job Tracker to keep my job search organised. Sign up here: ${link}`)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy did not work. Select the link and copy it by hand.');
    }
  };

  return (
    <section className='panel refer'>
      <h3>Invite friends to Job Tracker</h3>
      <p className='muted' style={{ margin: '4px 0 16px' }}>Share your personal link. When a friend signs up with it, they show up in your count.</p>

      {error && <div className='err' role='alert'>{error}</div>}
      {!info && !error && <p className='empty'>Getting your link…</p>}

      {info && (
        <>
          <div className='refer-row'>
            <input readOnly value={link} aria-label='Your invite link' onFocus={(e) => e.target.select()} />
            <button className='btn primary' onClick={copy}><Icon name={copied ? 'check' : 'gift'} />{copied ? 'Copied' : 'Copy link'}</button>
            <a className='btn' href={mail}><Icon name='paper-plane-tilt' />Email it</a>
          </div>
          <div className='refer-stat'>
            <b>{info.count}</b>
            <span>{info.count === 1 ? 'friend has' : 'friends have'} joined with your link</span>
          </div>
        </>
      )}
    </section>
  );
}
