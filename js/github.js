const API = 'https://api.github.com';
const USER = 'TrueJu';
const CACHE_KEY = 'github-repos-v1';
const CACHE_TTL = 6 * 60 * 60 * 1000;
const PARALLEL_REQUESTS = 4;
const REQUEST_TIMEOUT = 8000;

// Returns { repos, fetchedAt, source }. Without a token GitHub allows 60 requests
// per hour and IP, so we ask as little as possible:
//   1. cache younger than CACHE_TTL: no request at all
//   2. otherwise the repo list, and languages only for repos that changed since the
//      cache or, on a first visit, since the snapshot in data/
//   3. if GitHub does not answer: the old cache or the snapshot itself
export async function loadRepos({ now = Date.now() } = {}) {
  const cached = readCache();
  if (cached && now - cached.fetchedAt < CACHE_TTL) {
    return { ...cached, source: 'cache' };
  }

  const known = cached ?? await readSnapshot();
  try {
    const repos = await fetchRepos(known?.repos);
    const entry = { repos, fetchedAt: now };
    writeCache(entry);
    return { ...entry, source: 'live' };
  } catch (error) {
    console.warn('GitHub API not available:', error.message);
    if (!known) throw error;
    return { ...known, source: cached ? 'stale' : 'snapshot' };
  }
}

export async function fetchRepos(known = []) {
  const raw = await fetchAllPages(`${API}/users/${USER}/repos?per_page=100`);
  const own = raw.filter((repo) => !repo.fork && repo.name !== USER);
  const knownByName = new Map(known.map((repo) => [repo.name, repo]));

  const repos = await mapLimited(own, PARALLEL_REQUESTS, async (repo) => {
    const before = knownByName.get(repo.name);
    const languages = before?.pushedAt === repo.pushed_at
      ? before.languages
      : (await getJson(repo.languages_url)).data;
    return toRepo(repo, languages);
  });

  return repos.filter((repo) => repo.bytes > 0);
}

export function toRepo(raw, languages) {
  return {
    name: raw.name,
    description: raw.description ?? '',
    url: raw.html_url,
    homepage: raw.homepage || null,
    createdAt: raw.created_at,
    pushedAt: raw.pushed_at,
    languages,
    mainLanguage: mainLanguage(languages),
    bytes: Object.values(languages).reduce((sum, bytes) => sum + bytes, 0),
  };
}

function mainLanguage(languages) {
  const [first] = Object.entries(languages).sort((a, b) => b[1] - a[1]);
  return first ? first[0] : null;
}

async function fetchAllPages(url) {
  const items = [];
  while (url) {
    const { data, link } = await getJson(url);
    items.push(...data);
    url = nextPage(link);
  }
  return items;
}

export function nextPage(linkHeader) {
  return linkHeader?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return { data: await response.json(), link: response.headers.get('link') };
}

export async function mapLimited(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function readSnapshot() {
  try {
    return (await getJson('data/github-snapshot.json')).data;
  } catch {
    return null; // then GitHub has to answer for every repo
  }
}

function readCache() {
  try {
    const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
    return Array.isArray(entry?.repos) ? entry : null;
  } catch {
    return null;
  }
}

function writeCache(entry) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // storage full or blocked, the page works without it
  }
}
