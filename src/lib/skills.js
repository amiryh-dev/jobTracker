// A short list of common skills. Used to find which skills a job posting asks for and which ones a resume lists.
// The first name is the one shown to the user. The others are other ways people write it.
import { matchPercent, resumeSearchText } from './matching.js';

const SKILLS = [
  ['Python'], ['Java'], ['JavaScript'], ['TypeScript'], ['C++'], ['C#'], ['Golang'], ['Rust'], ['Kotlin'], ['Swift'],
  ['PHP'], ['Ruby'], ['Scala'], ['SQL'], ['NoSQL'], ['Bash'], ['HTML'], ['CSS'], ['Sass'],
  ['React', 'reactjs', 'react.js'], ['Angular'], ['Vue', 'vue.js'], ['Next.js', 'nextjs'], ['Node.js', 'nodejs', 'node'],
  ['Express.js', 'expressjs'], ['Django'], ['Flask'], ['Spring Boot'], ['.NET'], ['FastAPI'], ['Redux'], ['Tailwind'],
  ['Bootstrap'], ['jQuery'],
  ['Pandas'], ['NumPy'], ['Scikit-learn', 'sklearn'], ['TensorFlow'], ['PyTorch'], ['Machine Learning'], ['Deep Learning'],
  ['NLP'], ['Data Analysis'], ['Data Engineering'], ['ETL'], ['Power BI'], ['Tableau'], ['Spark'], ['Hadoop'], ['Kafka'], ['Airflow'],
  ['MongoDB'], ['MySQL'], ['PostgreSQL', 'postgres'], ['SQLite'], ['Oracle'], ['Redis'], ['Elasticsearch'], ['DynamoDB'], ['Firebase'],
  ['AWS', 'amazon web services'], ['Azure'], ['GCP', 'google cloud'], ['Docker'], ['Kubernetes', 'k8s'], ['Terraform'], ['Jenkins'],
  ['CI/CD', 'cicd'], ['GitHub Actions'], ['Linux'], ['Git'], ['GitHub'], ['DevOps'], ['Microservices'],
  ['REST API', 'restful', 'rest apis'], ['GraphQL'], ['API'], ['Agile'], ['Scrum'], ['Jira'], ['Unit Testing'], ['Jest'],
  ['Cypress'], ['Selenium'], ['JUnit'], ['Postman'], ['Figma'], ['Data Structures'], ['Algorithms'], ['OOP', 'object-oriented'],
  ['Cybersecurity'],
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// One pattern per skill: the name must stand alone, so "java" does not match inside "javascript".
const PATTERNS = SKILLS.map(([name, ...others]) => ({
  name,
  re: new RegExp(`(?:^|[^a-z0-9+#.])(?:${[name, ...others].map((v) => escape(v.toLowerCase())).join('|')})s?(?![a-z0-9+#])`),
}));

export function findSkills(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  return PATTERNS.filter(({ re }) => re.test(t)).map(({ name }) => name);
}

// How well a resume covers a job description. Uses the skills the job asks for when it names at least three,
// and the general keyword match otherwise. Returns null until there is a resume and a description.
export function skillMatch(resume, text) {
  if (!resume || !String(text || '').trim()) return null;
  const need = findSkills(text);
  if (need.length < 3) return { percent: matchPercent(resume, { notes: text }), basis: 'keywords', matched: [], missing: [] };
  const have = new Set(findSkills(resumeSearchText(resume)));
  const matched = need.filter((s) => have.has(s));
  return { percent: Math.round((matched.length / need.length) * 100), basis: 'skills', matched, missing: need.filter((s) => !have.has(s)) };
}
