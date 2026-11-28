import { formatMonth } from './format.js';

// GitHub only knows when a repo was uploaded and nothing about work in private repos.
// data/timeline.json adds both: earlier starts, and projects that are not public.
export async function loadExtraWork() {
  try {
    const response = await fetch('data/timeline.json');
    if (!response.ok) throw new Error(`timeline.json: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(error);
    return { startedEarlier: {}, notPublic: [] };
  }
}

// Same shape as a repo from GitHub, so that search and language filter work on it too.
export function toPrivateProject({ name, language, startedAt = null, createdAt, pushedAt }) {
  return {
    name, startedAt, createdAt, pushedAt, description: '', mainLanguage: language, languages: { [language]: 0 }, public: false,
  };
}

export function timelineItems(repos, startedEarlier) {
  return repos
    .map((repo) => {
      const earlier = startedEarlier[repo.name];
      const startedAt = earlier?.date ?? repo.startedAt ?? null;
      return { ...repo, startedAt, startLabel: earlier?.label ?? null, begin: startedAt ?? repo.createdAt };
    })
    .sort((a, b) => a.begin.localeCompare(b.begin));
}

export function describeItem(item) {
  const from = formatMonth(item.createdAt);
  const to = formatMonth(item.pushedAt);
  const period = from === to ? from : `${from} bis ${to}`;
  const start = item.startedAt ? `begonnen ${item.startLabel ?? formatMonth(item.startedAt)}, auf GitHub ${period}` : period;
  return `${item.name}, ${item.mainLanguage}: ${start}${item.public === false ? ' (nicht öffentlich)' : ''}`;
}
