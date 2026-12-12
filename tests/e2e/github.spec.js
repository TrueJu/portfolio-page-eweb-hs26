import { expect, repos, test } from './fixtures.js';

const status = (page) => page.locator('[data-github-status]');
const count = (page) => page.locator('[data-repo-count]');
const listed = (page) => page.locator('.repo__name');

test('a first visit needs one request, plus one per changed repo', async ({ page, github }) => {
  github.changed = [repos[0].name];
  await page.goto('/');
  await expect(status(page)).toContainText('direkt von GitHub');
  expect(github.requests).toEqual(['/users/TrueJu/repos', `/repos/TrueJu/${repos[0].name}/languages`]);
  await expect(listed(page).first()).toHaveText(repos[0].name);
  await expect(page.locator('.repo__meta').first()).toContainText('Rust');
});

test('a second visit uses the cache', async ({ page, github }) => {
  await page.goto('/');
  await expect(status(page)).toContainText('direkt von GitHub');
  github.requests.length = 0;
  await page.reload();
  await expect(count(page)).toContainText(`${repos.length} Repositories`);
  expect(github.requests).toEqual([]);
});

test('when GitHub refuses, the snapshot fills the whole section', async ({ page, github }) => {
  github.online = false;
  await page.goto('/');
  await expect(status(page)).toContainText('Gespeicherter Stand vom');
  await expect(count(page)).toContainText(`${repos.length} Repositories`);
  await expect(page.locator('[data-timeline] .row').first()).toBeVisible();
  await expect(page.locator('.bars li').first()).toBeVisible();
});

test('paging goes to the last page and back', async ({ page }) => {
  await page.goto('/');
  const pages = Math.ceil(repos.length / 4);
  const next = page.getByRole('button', { name: 'Weiter' });
  const previous = page.getByRole('button', { name: 'Zurück' });
  await expect(previous).toBeDisabled();
  for (let i = 1; i < pages; i++) await next.click();
  await expect(count(page)).toContainText(`Seite ${pages} von ${pages}`);
  await expect(next).toBeDisabled();
  await expect(previous).toBeFocused();
  await previous.click();
  await expect(count(page)).toContainText(`Seite ${pages - 1} von ${pages}`);
});

test('search and language filter change list, timeline and bars together', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Suche').fill('SORTING');
  await expect(listed(page)).toHaveText(['sorting_visualization']);
  await expect(page.locator('[data-timeline] .row')).toHaveCount(1);
  await expect(page.locator('.bars__name').first()).toHaveText('TypeScript');

  await page.getByRole('combobox', { name: 'Sprache' }).selectOption('Python');
  await expect(count(page)).toHaveText('Kein öffentliches Repository passt zu dieser Suche.');
  await expect(listed(page)).toHaveCount(0);

  await page.getByLabel('Suche').fill('');
  const python = repos.filter((repo) => 'Python' in repo.languages).map((repo) => repo.name);
  await expect(listed(page)).toHaveCount(Math.min(4, python.length));
  expect(python).toEqual(expect.arrayContaining(await listed(page).allTextContents()));
});

test('the language bars switch between code size and number of repos', async ({ page }) => {
  await page.goto('/');
  const value = page.locator('.bars__value').first();
  await expect(value).toContainText('kB');
  await page.getByRole('button', { name: 'Anzahl Repos' }).click();
  await expect(value).toContainText('Repos');
});
