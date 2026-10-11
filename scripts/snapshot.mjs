// Writes the fallback for visitors who hit GitHub's rate limit.
// Run before a release: npm run snapshot
import { writeFile } from 'node:fs/promises';
import { fetchRepos } from '../js/github.js';

const file = new URL('../data/github-snapshot.json', import.meta.url);
const repos = await fetchRepos();
await writeFile(file, `${JSON.stringify({ fetchedAt: Date.now(), repos }, null, 2)}\n`);
console.log(`${repos.length} repos written`);
