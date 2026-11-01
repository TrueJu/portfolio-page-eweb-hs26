export const PAGE_SIZE = 4;

const comparators = {
  pushed: (a, b) => b.pushedAt.localeCompare(a.pushedAt),
  created: (a, b) => a.createdAt.localeCompare(b.createdAt),
  name: (a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }),
  code: (a, b) => b.bytes - a.bytes,
};

export function filterRepos(repos, { query = '', language = '', sort = 'pushed' }) {
  const needle = query.trim().toLowerCase();
  return repos
    .filter((repo) => !language || language in repo.languages)
    .filter((repo) => `${repo.name} ${repo.description}`.toLowerCase().includes(needle))
    .sort(comparators[sort]);
}

export function paginate(items, page, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages };
}

// One row per language, either by bytes or by the number of repos that use it.
export function languageTotals(repos, metric) {
  const totals = new Map();
  for (const repo of repos) {
    for (const [language, bytes] of Object.entries(repo.languages)) {
      totals.set(language, (totals.get(language) ?? 0) + (metric === 'bytes' ? bytes : 1));
    }
  }
  return [...totals]
    .map(([language, value]) => ({ language, value }))
    .sort((a, b) => b.value - a.value || a.language.localeCompare(b.language));
}
