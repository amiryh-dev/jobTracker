import { useState } from 'react';
import { useJobs } from '../context/JobsContext.jsx';
import Icon from '../components/Icon.jsx';

const BOARDS = [
  { name: 'LinkedIn', url: (k, l) => `https://www.linkedin.com/jobs/search/?keywords=${k}&location=${l}` },
  { name: 'Indeed Canada', url: (k, l) => `https://ca.indeed.com/jobs?q=${k}&l=${l}` },
  { name: 'Google Jobs', url: (k, l) => `https://www.google.com/search?q=${k}+jobs+in+${l}&ibp=htl;jobs` },
  { name: 'Job Bank', url: (k, l) => `https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=${k}&locationstring=${l}` },
];

export default function JobSearch() {
  const { setEditing } = useJobs();
  const [keyword, setKeyword] = useState('');
  const [place, setPlace] = useState('');
  const [saved, setSaved] = useState({ company: '', position: '', jobLink: '' });

  const open = (board) => {
    const url = board.url(encodeURIComponent(keyword.trim()), encodeURIComponent(place.trim()));
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const setField = (e) => setSaved((s) => ({ ...s, [e.target.name]: e.target.value }));
  const saveToBoard = (e) => {
    e.preventDefault();
    setEditing({ ...saved, status: 'Wishlist', appliedDate: '' });
    setSaved({ company: '', position: '', jobLink: '' });
  };

  return (
    <>
      <section className='panel'>
        <h3>Search job boards</h3>
        <p className='muted' style={{ marginTop: 4 }}>Enter a role and a place, then open the same search on each site.</p>
        <div className='js-form'>
          <label>Role or keyword<input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder='Frontend developer' /></label>
          <label>Location<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder='Kitchener, ON or Remote' /></label>
        </div>
        <div className='js-boards'>
          {BOARDS.map((b) => (
            <button key={b.name} className='btn primary' disabled={!keyword.trim()} onClick={() => open(b)}>
              <Icon name='magnifying-glass' />{b.name}
            </button>
          ))}
        </div>
      </section>

      <section className='panel js-save'>
        <h3>Found one? Save it to your board</h3>
        <p className='muted' style={{ marginTop: 4 }}>Paste the details and it lands in Saved, ready for you to apply.</p>
        <form className='js-form' onSubmit={saveToBoard}>
          <label>Company<input name='company' value={saved.company} onChange={setField} /></label>
          <label>Role<input name='position' value={saved.position} onChange={setField} /></label>
          <label style={{ gridColumn: '1 / -1' }}>Job posting link<input name='jobLink' value={saved.jobLink} onChange={setField} placeholder='https://' /></label>
          <div><button className='btn primary'><Icon name='plus' />Review and save</button></div>
        </form>
      </section>
    </>
  );
}
