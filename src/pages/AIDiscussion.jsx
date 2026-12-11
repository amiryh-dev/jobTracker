import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';

const STARTERS = [
  'Review my resume summary',
  'Write a follow up email after an interview',
  'Help me prepare for a behavioural interview',
  'How do I negotiate a salary offer?',
];

export default function AIDiscussion() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const send = async (content) => {
    const q = content.trim();
    if (!q || busy) return;
    const next = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setText('');
    setBusy(true);
    setError('');
    try {
      const { reply } = await api('/chat', { method: 'POST', body: { messages: next } });
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className='panel chat'>
      <div className='chat-log' aria-live='polite'>
        {!messages.length && (
          <div className='chat-empty'>
            <h3>Ask about your job search</h3>
            <p className='muted'>Resumes, cover letters, interviews, follow ups and offers.</p>
            <div className='chips presets'>
              {STARTERS.map((s) => <button key={s} className='chip' onClick={() => send(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'bot'}`}>{m.content}</div>
        ))}
        {busy && <div className='msg bot muted'>Thinking…</div>}
        <div ref={end} />
      </div>
      {error && <div className='err' role='alert'>{error}</div>}
      <form className='chat-form' onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder='Ask the AI coach anything' aria-label='Message' maxLength={4000} />
        <button className='btn primary' disabled={busy || !text.trim()}><Icon name='paper-plane-tilt' />Send</button>
        {messages.length > 0 && <button type='button' className='btn' onClick={() => { setMessages([]); setError(''); }}>Clear</button>}
      </form>
    </section>
  );
}
