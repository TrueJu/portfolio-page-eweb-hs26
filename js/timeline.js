import { formatMonth } from './format.js';

export function timelineItems(repos) {
  return repos
    .map((repo) => {
      return { ...repo, begin: repo.createdAt };
    })
    .sort((a, b) => a.begin.localeCompare(b.begin));
}

export function describeItem(item) {
  const from = formatMonth(item.createdAt);
  const to = formatMonth(item.pushedAt);
  const period = from === to ? from : `${from} bis ${to}`;
  const start = period;
  return `${item.name}, ${item.mainLanguage}: ${start}`;
}
