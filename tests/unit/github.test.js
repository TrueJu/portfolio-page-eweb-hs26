import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { loadRepos, mapLimited, nextPage, toRepo } from '../../js/github.js';

const HOUR = 60 * 60 * 1000;
const START = Date.parse('2026-11-07T12:00:00Z');

let requests;
let online;
let remote;
let snapshot;

function repo(name, extra = {}) {
  return {
    name, fork: false, html_url: `https://github.com/TrueJu/${name}`,
    created_at: '2020-01-01T00:00:00Z', pushed_at: '2021-01-01T00:00:00Z',
    languages_url: `https://api.github.com/repos/TrueJu/${name}/languages`, ...extra,
  };
}

beforeEach(() => {
  requests = [];
  online = true;
  remote = [repo('a'), repo('b'), repo('fork', { fork: true })];
  snapshot = { fetchedAt: 1, repos: [] };

  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  globalThis.fetch = async (url) => {
    requests.push(url);
    if (url.startsWith('data/')) return snapshot ? Response.json(snapshot) : new Response('', { status: 404 });
    if (!online) return new Response('rate limit', { status: 403 });
    return Response.json(url.endsWith('/languages') ? { HTML: 10, JavaScript: 50 } : remote);
  };
  console.warn = () => {};
});

test('loads own repos with their languages, forks are left out', async () => {
  const { repos, source } = await loadRepos({ now: START });
  assert.equal(source, 'live');
  assert.deepEqual(repos.map((r) => [r.name, r.mainLanguage, r.bytes]), [['a', 'JavaScript', 60], ['b', 'JavaScript', 60]]);
});

test('a fresh cache needs no request', async () => {
  await loadRepos({ now: START });
  requests = [];
  assert.equal((await loadRepos({ now: START + HOUR })).source, 'cache');
  assert.equal(requests.length, 0);
});

test('after the cache expired only changed repos are asked for languages', async () => {
  await loadRepos({ now: START });
  requests = [];
  remote = [repo('a'), repo('b', { pushed_at: '2026-11-06T00:00:00Z' })];
  await loadRepos({ now: START + 7 * HOUR });
  assert.deepEqual(requests.filter((url) => url.endsWith('/languages')), ['https://api.github.com/repos/TrueJu/b/languages']);
});

test('a first visit only asks for languages of repos that changed since the snapshot', async () => {
  snapshot.repos = [toRepo(repo('a'), { Python: 5 })];
  const { repos, source } = await loadRepos({ now: START });
  assert.equal(source, 'live');
  assert.deepEqual(repos.map((r) => [r.name, r.mainLanguage]), [['a', 'Python'], ['b', 'JavaScript']]);
  assert.deepEqual(requests.filter((url) => url.endsWith('/languages')), ['https://api.github.com/repos/TrueJu/b/languages']);
});

test('without a snapshot GitHub is asked for everything, without both there is an error', async () => {
  snapshot = null;
  assert.equal((await loadRepos({ now: START })).repos.length, 2);
  online = false;
  globalThis.localStorage.setItem('github-repos-v1', 'broken');
  await assert.rejects(loadRepos({ now: START }), /403/);
});

test('rate limit: old cache first, snapshot without a cache', async () => {
  online = false;
  assert.equal((await loadRepos({ now: START })).source, 'snapshot');
  online = true;
  await loadRepos({ now: START });
  online = false;
  assert.equal((await loadRepos({ now: START + 7 * HOUR })).source, 'stale');
});

test('a request that never gets an answer is given up', async (t) => {
  t.mock.method(AbortSignal, 'timeout', () => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new Error('timeout')), 1);
    return controller.signal;
  });
  const answer = globalThis.fetch;
  globalThis.fetch = (url, options) => (url.startsWith('data/')
    ? answer(url)
    : new Promise((_, reject) => {
      options?.signal?.addEventListener('abort', () => reject(options.signal.reason));
    }));
  assert.equal((await loadRepos({ now: START })).source, 'snapshot');
});

test('next page from the link header', () => {
  assert.equal(nextPage('<https://x/?page=1>; rel="prev", <https://x/?page=3>; rel="next"'), 'https://x/?page=3');
  assert.equal(nextPage('<https://x/?page=1>; rel="first"'), null);
  assert.equal(nextPage(null), null);
});

test('mapLimited keeps the order and the limit', async () => {
  let running = 0;
  let most = 0;
  const result = await mapLimited([3, 1, 2, 5], 2, async (n) => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, n));
    running--;
    return n * 2;
  });
  assert.deepEqual(result, [6, 2, 4, 10]);
  assert.equal(most, 2);
});
