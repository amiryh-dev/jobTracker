// Turns the list of friends who joined into weekly numbers for the charts.
export const MILESTONES = [1, 3, 5, 10, 25];
export const nextMilestone = (n) => MILESTONES.find((m) => m > n) ?? null;

const mondayOf = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

// One row per week, oldest first: friends who joined that week, and the running total.
export function weeklyJoins(joined, now = new Date(), weeks = 8) {
  const first = mondayOf(now);
  first.setDate(first.getDate() - (weeks - 1) * 7);
  const times = (joined || []).map((j) => new Date(j.at).getTime()).filter(Number.isFinite);
  let total = times.filter((t) => t < first.getTime()).length;
  return Array.from({ length: weeks }, (_, i) => {
    const start = new Date(first);
    start.setDate(start.getDate() + i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const value = times.filter((t) => t >= start.getTime() && t < end.getTime()).length;
    total += value;
    return { label: start.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }), value, total, highlight: i === weeks - 1 };
  });
}
