import { expect, test } from './fixtures.js';

const withoutWebGL = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return type.startsWith('webgl') ? null : original.call(this, type, ...rest);
  };
};

// On a phone the controls are below the scene, and the sort stops when the scene is
// off screen. This way both are visible.
const showControls = (page) => page.locator('.sorter').evaluate((node) => node.scrollIntoView({ block: 'end' }));

test('without WebGL flat bars appear, and quicksort puts them in order', async ({ page }) => {
  await page.addInitScript(withoutWebGL);
  await page.goto('/');
  const heights = () => page.locator('.sorter__bar').evaluateAll((bars) => bars.map((bar) => Number(bar.getAttribute('height'))));
  await expect(page.locator('.sorter__bar')).toHaveCount(24);

  await showControls(page);
  await page.getByLabel('Algorithmus').selectOption('quick');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.locator('.sorter__bar--done')).toHaveCount(24, { timeout: 25_000 });

  const result = await heights();
  expect(result).toEqual([...result].sort((a, b) => a - b));
  expect(Number(await page.locator('[data-sorter-comparisons]').textContent())).toBeGreaterThan(23);
});

test('with WebGL the 3D scene appears', async ({ page }) => {
  await page.goto('/');
  const webgl = await page.evaluate(() => document.createElement('canvas').getContext('webgl2') !== null);
  test.skip(!webgl, 'this browser has no WebGL');
  await expect(page.locator('.hero__scene canvas.is-ready')).toBeVisible({ timeout: 20_000 });
});

test('pause stops the counter, shuffling sets it back', async ({ page }) => {
  await page.goto('/');
  const comparisons = page.locator('[data-sorter-comparisons]');
  await showControls(page);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(comparisons).not.toHaveText('0');
  await page.getByRole('button', { name: 'Pause' }).click();
  const stopped = await comparisons.textContent();
  await page.waitForTimeout(300);
  await expect(comparisons).toHaveText(stopped);
  await page.getByRole('button', { name: 'Neu mischen' }).click();
  await expect(comparisons).toHaveText('0');
});

test('started again off screen, the sort still runs only once after scrolling back', async ({ page }) => {
  await page.addInitScript(() => {
    const running = new Set();
    const { setInterval: set, clearInterval: clear } = window;
    window.setInterval = (...args) => {
      const id = set(...args);
      running.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      running.delete(id);
      clear(id);
    };
    window.runningTimers = () => running.size;
  });
  const timers = () => page.evaluate(() => window.runningTimers());
  const toggle = page.locator('[data-sorter-toggle]');
  const press = () => toggle.evaluate((button) => button.click()); // click() would scroll back first

  await page.goto('/');
  await press();
  await expect(toggle).toHaveText('Pause');

  await page.evaluate(() => window.scrollTo(0, 3000));
  await expect(toggle).toHaveText('Start');
  await press();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  expect(await timers()).toBe(1);

  await press();
  expect(await timers()).toBe(0);
  await expect(toggle).toHaveText('Start');
});
