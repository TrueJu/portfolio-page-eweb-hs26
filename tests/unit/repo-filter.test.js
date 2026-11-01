import assert from 'node:assert/strict';
import test from 'node:test';
import { filterRepos, languageTotals, paginate } from '../../js/repo-filter.js';

const repos = [
  { name: 'beta', description: 'Sorting demo', createdAt: '2022', pushedAt: '2023', bytes: 30, languages: { TypeScript: 20, CSS: 10 } },
  { name: 'Alpha', description: '', createdAt: '2020', pushedAt: '2025', bytes: 5, languages: { JavaScript: 5 } },
  { name: 'gamma', description: '', createdAt: '2021', pushedAt: '2021', bytes: 90, languages: { JavaScript: 90 } },
];
const names = (list) => list.map((repo) => repo.name);

test('search looks at name and description and ignores case', () => {
  assert.deepEqual(names(filterRepos(repos, { query: ' SORT ' })), ['beta']);
  assert.deepEqual(names(filterRepos(repos, { query: 'alpha' })), ['Alpha']);
  assert.deepEqual(filterRepos(repos, { query: 'nothing' }), []);
});

test('language filter also finds languages that are not the main one', () => {
  assert.deepEqual(names(filterRepos(repos, { language: 'CSS' })), ['beta']);
});

test('sort orders', () => {
  assert.deepEqual(names(filterRepos(repos, { sort: 'pushed' })), ['Alpha', 'beta', 'gamma']);
  assert.deepEqual(names(filterRepos(repos, { sort: 'created' })), ['Alpha', 'gamma', 'beta']);
  assert.deepEqual(names(filterRepos(repos, { sort: 'name' })), ['Alpha', 'beta', 'gamma']);
  assert.deepEqual(names(filterRepos(repos, { sort: 'code' })), ['gamma', 'beta', 'Alpha']);
});

test('pages stay inside the valid range', () => {
  assert.deepEqual(paginate([1, 2, 3, 4, 5], 2, 2), { items: [3, 4], page: 2, pages: 3 });
  assert.equal(paginate([1, 2, 3], 9, 2).page, 2);
  assert.deepEqual(paginate([], 1, 2), { items: [], page: 1, pages: 1 });
});

test('language totals by code size and by number of repos', () => {
  assert.deepEqual(languageTotals(repos, 'bytes')[0], { language: 'JavaScript', value: 95 });
  assert.deepEqual(languageTotals(repos, 'repos').map((d) => d.value), [2, 1, 1]);
});
