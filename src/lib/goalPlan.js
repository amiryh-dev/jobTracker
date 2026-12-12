// Builds a weekly job search plan for a typical role. Pure functions, so they are easy to test.
// Each goal has three targets, one for each pace: [light, steady, full time].
export const PACES = [
  { key: 'light', label: 'Light', hint: 'About 5 hours a week' },
  { key: 'steady', label: 'Steady', hint: 'About 10 hours a week' },
  { key: 'full', label: 'Full time', hint: '25 hours or more a week' },
];

const COMMON = [
  { id: 'apply', title: 'Send applications', why: 'More tailored applications lead to more interviews.', unit: 'applications', targets: [3, 6, 12], auto: true },
  { id: 'tailor', title: 'Tailor your resume to a posting', why: 'Match the skills a job asks for. See Resume Builder.', unit: 'resumes', targets: [2, 4, 8] },
  { id: 'network', title: 'Message people at companies you like', why: 'A referral often gets your resume read first.', unit: 'messages', targets: [1, 3, 6] },
  { id: 'followup', title: 'Follow up on past applications', why: 'One polite note after a week is enough.', unit: 'follow-ups', targets: [1, 2, 4] },
  { id: 'mock', title: 'Practise interview answers out loud', why: 'Use the STAR method from the Guides tab.', unit: 'sessions', targets: [1, 2, 4] },
];

export const ROLES = [
  { key: 'developer', label: 'Software developer', extra: [
    { id: 'practice', title: 'Solve coding practice problems', why: 'Technical screens test data structures and algorithms.', unit: 'problems', targets: [3, 8, 15] },
    { id: 'build', title: 'Work on a portfolio project', why: 'A working project shows more than a list of skills.', unit: 'sessions', targets: [1, 2, 4] },
  ] },
  { key: 'data', label: 'Data analyst', extra: [
    { id: 'practice', title: 'Do SQL and spreadsheet exercises', why: 'Most analyst interviews include a data task.', unit: 'exercises', targets: [3, 6, 12] },
    { id: 'build', title: 'Add an analysis or dashboard to your portfolio', why: 'Show how you turn data into a decision.', unit: 'projects', targets: [1, 1, 2] },
  ] },
  { key: 'design', label: 'Designer', extra: [
    { id: 'practice', title: 'Run a design exercise or critique', why: 'Many interviews include a design challenge.', unit: 'exercises', targets: [1, 2, 4] },
    { id: 'build', title: 'Polish a portfolio case study', why: 'Explain the problem, your process and the result.', unit: 'case studies', targets: [1, 1, 2] },
  ] },
  { key: 'marketing', label: 'Marketing or communications', extra: [
    { id: 'practice', title: 'Write a sample campaign or post', why: 'Samples prove you can do the work.', unit: 'samples', targets: [1, 2, 4] },
    { id: 'build', title: 'Learn one analytics or ad tool', why: 'Tool skills show up in most postings.', unit: 'sessions', targets: [1, 2, 3] },
  ] },
  { key: 'sales', label: 'Sales or business development', extra: [
    { id: 'practice', title: 'Practise your pitch and objection handling', why: 'Interviewers often ask you to sell to them.', unit: 'sessions', targets: [1, 3, 5] },
    { id: 'build', title: 'Research target accounts', why: 'Knowing the market sets you apart.', unit: 'accounts', targets: [2, 5, 10] },
  ] },
  { key: 'manager', label: 'Project or product manager', extra: [
    { id: 'practice', title: 'Prepare a case or prioritisation story', why: 'Be ready to explain a decision you owned.', unit: 'stories', targets: [1, 2, 4] },
    { id: 'build', title: 'Study for a certification or course', why: 'Credentials help when you are changing roles.', unit: 'hours', targets: [1, 3, 6] },
  ] },
  { key: 'support', label: 'Customer service or admin', extra: [
    { id: 'practice', title: 'Practise situational interview questions', why: 'Expect "tell me about a difficult customer".', unit: 'questions', targets: [3, 6, 10] },
    { id: 'build', title: 'Practise a tool such as a CRM or spreadsheet', why: 'Listed tools get screened for.', unit: 'sessions', targets: [1, 2, 3] },
  ] },
  { key: 'other', label: 'Another role', extra: [
    { id: 'practice', title: 'Practise common interview questions', why: 'Short, specific answers beat long ones.', unit: 'questions', targets: [3, 6, 10] },
    { id: 'build', title: 'Learn one skill your target jobs ask for', why: 'Check the Resume match card for gaps.', unit: 'sessions', targets: [1, 2, 4] },
  ] },
];

export function buildPlan(roleKey, paceKey) {
  const role = ROLES.find((r) => r.key === roleKey) || ROLES[ROLES.length - 1];
  const i = Math.max(0, PACES.findIndex((p) => p.key === paceKey));
  return [...COMMON, ...role.extra].map(({ targets, ...goal }) => ({ ...goal, target: targets[i] }));
}

// Share of the plan finished, from 0 to 100. Going past a target does not count extra.
export function planPercent(plan, counts) {
  if (!plan.length) return 0;
  const parts = plan.map((g) => Math.min(1, (counts[g.id] || 0) / g.target));
  return Math.round((parts.reduce((a, b) => a + b, 0) / plan.length) * 100);
}
