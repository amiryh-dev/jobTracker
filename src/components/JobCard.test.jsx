import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JobCard from './JobCard.jsx';

const job = {
  id: 'j1', company: 'Cedar Systems', position: 'Software Eng. Co-op', status: 'Applied',
  location: 'Waterloo', appliedDate: '2026-11-20',
};

describe('<JobCard />', () => {
  it('shows the company, role, location and applied date', () => {
    render(<JobCard job={job} onOpen={() => {}} />);
    expect(screen.getByText('Cedar Systems')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Software Eng. Co-op' })).toBeInTheDocument();
    expect(screen.getByText('Waterloo')).toBeInTheDocument();
    expect(screen.getByText(/Nov\.? 20/)).toBeInTheDocument();
  });

  it('marks an offer as received', () => {
    render(<JobCard job={{ ...job, status: 'Offer' }} onOpen={() => {}} />);
    expect(screen.getByText('Offer received')).toBeInTheDocument();
  });

  it('shows "Follow up" when the follow up date has passed', () => {
    render(<JobCard job={{ ...job, followUpDate: '2020-01-01' }} onOpen={() => {}} />);
    expect(screen.getByText('Follow up')).toBeInTheDocument();
  });

  it('opens the application on click and on Enter', async () => {
    const onOpen = vi.fn();
    render(<JobCard job={job} onOpen={onOpen} />);
    const card = screen.getByRole('article');
    await userEvent.click(card);
    card.focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledWith(job);
  });
});
