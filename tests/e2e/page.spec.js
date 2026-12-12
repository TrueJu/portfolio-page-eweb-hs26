import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.repo').first()).toBeVisible();
  await expect(page.locator('.project').first()).toBeVisible();
});

for (const width of [320, 390, 703, 768, 959, 1024, 1440, 1920]) {
  test(`nothing sticks out at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    // The charts follow the new width a moment later, hence the retries.
    await expect(async () => {
      expect(await page.evaluate(() => {
        const edge = document.documentElement.clientWidth;
        const outside = [...document.querySelectorAll('body *')].filter((node) => {
          if (node.closest('.skip-link, .tooltip')) return false;
          const { left, right, width: size } = node.getBoundingClientRect();
          return size > 0 && (left < -1 || right > edge + 1);
        });
        return {
          scrollbar: document.documentElement.scrollWidth > edge,
          outside: outside.map((node) => `${node.tagName} ${node.getAttribute('class')}`),
        };
      })).toEqual({ scrollbar: false, outside: [] });
    }).toPass({ timeout: 3000 });
  });
}

test('the menu marks the section on screen', async ({ page }) => {
  const menu = page.getByRole('navigation', { name: 'Hauptnavigation' });
  const current = menu.locator('[aria-current="true"]');
  await expect(current).toHaveCount(0);
  for (const name of ['Projekte', 'GitHub', 'Werdegang', 'Kontakt']) {
    await menu.getByRole('link', { name }).click();
    await expect(current).toHaveText([name]);
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: name })).toBeInViewport();
  }
  await page.getByRole('link', { name: 'Julien Widmer', exact: true }).click();
  await expect(current).toHaveCount(0);
});

test('the chosen theme survives a reload', async ({ page }) => {
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Zu dunklem Modus wechseln' }).click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Zu hellem Modus wechseln' })).toBeVisible();
});

for (const theme of ['light', 'dark']) {
  test(`no accessibility violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Firefox sometimes crashes while axe runs, the rules are the same in Chromium');
    if (theme === 'dark') await page.getByRole('button', { name: 'Zu dunklem Modus wechseln' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.getByRole('button', { name: 'Im Mailprogramm öffnen' }).click(); // with error messages
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`)).toEqual([]);
  });
}
