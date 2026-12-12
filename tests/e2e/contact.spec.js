import { expect, test } from './fixtures.js';

test.beforeEach(({ page }) => page.goto('/'));

test('an empty form shows three errors and moves to the first field', async ({ page }) => {
  await page.getByRole('button', { name: 'Im Mailprogramm öffnen' }).click();
  await expect(page.locator('.field__msg:visible')).toHaveCount(3);
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Name', { exact: true })).toHaveAttribute('aria-invalid', 'true');
});

test('an error goes away as soon as the address is correct', async ({ page }) => {
  const email = page.getByLabel('E-Mail');
  await email.fill('name@firma');
  await email.blur();
  await expect(page.locator('#email-msg')).toContainText('ungültig');
  await email.fill('name@firma.ch');
  await expect(page.locator('#email-msg')).toBeEmpty();
});

test('a complete form goes through and names the address as a fallback', async ({ page }) => {
  await page.getByLabel('Name', { exact: true }).fill('Anna Muster');
  await page.getByLabel('E-Mail').fill('anna@muster.ch');
  await page.getByLabel('Nachricht').fill('Hallo, ich habe eine Frage.');
  await expect(page.locator('[data-char-count]')).toHaveText('27 von 1500 Zeichen');
  await page.getByRole('button', { name: 'Im Mailprogramm öffnen' }).click();
  await expect(page.locator('[data-inquiry-feedback]')).toContainText('kontakt@widmerwebsites.ch');
  await expect(page.locator('.field__msg:visible')).toHaveCount(0);
});
