import { useEffect, useState } from 'react';

const KEY = 'jobtracker.weeklyGoal';
export const DEFAULT_GOAL = 6;

const read = () => {
  try {
    const n = Number(localStorage.getItem(KEY));
    return n >= 1 && n <= 100 ? n : DEFAULT_GOAL;
  } catch {
    return DEFAULT_GOAL;
  }
};

// Weekly application goal, saved in this browser and shared by the sidebar, dashboard and Weekly Goals page.
export function useWeeklyGoal() {
  const [goal, setGoal] = useState(read);
  useEffect(() => {
    const sync = () => setGoal(read());
    window.addEventListener('weeklygoal', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('weeklygoal', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const update = (n) => {
    const v = Math.max(1, Math.min(100, Math.round(Number(n) || DEFAULT_GOAL)));
    try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ }
    window.dispatchEvent(new Event('weeklygoal'));
    setGoal(v);
  };
  return [goal, update];
}
