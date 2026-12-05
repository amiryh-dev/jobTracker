import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useJobs } from '../context/JobsContext.jsx';
import Board from './Board.jsx';

vi.mock('../context/JobsContext.jsx', () => ({ useJobs: vi.fn() }));
afterEach(cleanup);

it('renders a job card and opens it for editing by keyboard', () => {
  const job = { id: '1', company: 'Acme', position: 'Developer', status: 'Applied', location: 'Waterloo' };
  const setEditing = vi.fn();
  vi.mocked(useJobs).mockReturnValue({ jobs: [job], matchesSearch: () => true, setEditing });
  render(<Board />);
  const card = screen.getByText('Acme').closest('[draggable]');
  expect(card.textContent).toContain('Developer');
  expect(card.textContent).toContain('Waterloo');
  fireEvent.keyDown(card, { key: 'Enter' });
  expect(setEditing).toHaveBeenCalledWith(job);
});
