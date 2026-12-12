import { readFileSync } from 'node:fs';
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const { repos } = JSON.parse(readFileSync(new URL('../../data/github-snapshot.json', import.meta.url)));

// Stands in for the GitHub API, so the tests neither use up the rate limit nor
// depend on what is on GitHub today. It knows the same repos as the snapshot.
export const test = base.extend({
  github: [async ({ page }, use) => {
    const github = { online: true, requests: [], changed: [] };

    await page.route('https://api.github.com/**', (route) => {
      const { pathname } = new URL(route.request().url());
      github.requests.push(pathname);
      if (!github.online) return route.fulfill({ status: 403, json: { message: 'rate limit' } });
      if (pathname.endsWith('/languages')) return route.fulfill({ json: { Rust: 1000 } });
      return route.fulfill({ json: repos.map((repo) => toApi(repo, github.changed.includes(repo.name))) });
    });

    await use(github);
  }, { auto: true }],
});

function toApi(repo, changed) {
  return {
    name: repo.name,
    fork: false,
    description: repo.description,
    html_url: repo.url,
    homepage: repo.homepage,
    created_at: repo.createdAt,
    pushed_at: changed ? new Date().toISOString() : repo.pushedAt,
    languages_url: `https://api.github.com/repos/TrueJu/${repo.name}/languages`,
  };
}
