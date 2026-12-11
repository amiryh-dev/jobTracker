import { useEffect, useState } from 'react';

const KEY = 'jobtracker.weeklyGoal';       // manual override, set by the person
const AUTO_KEY = 'jobtracker.weeklyGoalAuto'; // auto goal generated for the current week
export const DEFAULT_GOAL = 6;

const clamp = (n) => Math.max(1, Math.min(100, Math.round(n)));

const readManual = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw == null) return null;
    const n = Number(raw);
    return n >= 1 && n <= 100 ? n : null;
  } catch {
    return null;
  }
};

const weekStartISO = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

const readAuto = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null');
    if (saved && saved.week === weekStartISO() && saved.goal >= 1) return saved.goal;
  } catch { /* private mode */ }
  return DEFAULT_GOAL;
};

// Builds this week's goal once per week from the average applications of the
// last four weeks (+1 to keep pushing), clamped to a sensible range.
export function ensureAutoGoal(jobs) {
  try {
    const week = weekStartISO();
    const existing = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null');
    if (existing && existing.week === week) return existing.goal;

    const counts = [];
    for (let i = 1; i <= 4; i += 1) {
      const end = new Date();
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const a = start.toISOString().slice(0, 10);
      const b = end.toISOString().slice(0, 10);
      counts.push(jobs.filter((j) => j.appliedDate && j.appliedDate >= a && j.appliedDate <= b).length);
    }
    const active = counts.filter((n) => n > 0);
    const avg = active.length ? active.reduce((s, n) => s + n, 0) / active.length : DEFAULT_GOAL;
    const goal = clamp(avg + 1);

    localStorage.setItem(AUTO_KEY, JSON.stringify({ week, goal }));
    window.dispatchEvent(new Event('weeklygoal'));
    return goal;
  } catch {
    return DEFAULT_GOAL;
  }
}

// Weekly application goal used by the sidebar, dashboard and Weekly Goals page.
// A manual value wins; otherwise the auto goal generated for this week is used.
export function useWeeklyGoal() {
  const read = () => readManual() ?? readAuto();
  const [goal, setGoal] = useState(read);

  useEffect(() => {
    const sync = () => setGoal(readManual() ?? readAuto());
    window.addEventListener('weeklygoal', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('weeklygoal', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = (n) => {
    const v = clamp(Number(n) || DEFAULT_GOAL);
    try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ }
    window.dispatchEvent(new Event('weeklygoal'));
    setGoal(v);
  };

  return [goal, update];
}
