import { expect, getUi, test } from './fixtures.js';

const html = (page) => page.locator('html');

for (const [system, other] of [
  ['light', 'dark'],
  ['dark', 'light'],
]) {
  test.describe(`with a ${system} system theme`, () => {
    test.use({ colorScheme: system });

    test('follows the system, then switches and remembers the choice', async ({ page }) => {
      const { theme } = getUi(page);
      await page.goto('/');
      await expect(html(page)).toHaveAttribute('data-theme', system);
      await expect(theme).toHaveAccessibleName(`Switch to ${other} theme`);
      const background = await html(page).evaluate((el) => getComputedStyle(el).backgroundColor);

      await theme.click();
      await expect(html(page)).toHaveAttribute('data-theme', other);
      await expect(html(page)).not.toHaveCSS('background-color', background);
      await expect(theme).toHaveAccessibleName(`Switch to ${system} theme`);

      await page.reload();
      await expect(html(page)).toHaveAttribute('data-theme', other);

      await theme.click();
      await expect(html(page)).toHaveAttribute('data-theme', system);
    });
  });
}

test('the page works when the browser blocks localStorage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Access denied', 'SecurityError');
      },
    });
  });
  const ui = getUi(page);
  await page.goto('/');
  await expect(html(page)).toHaveAttribute('data-theme', 'light'); // the system theme

  await ui.theme.click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await ui.search('dune');
  await expect(ui.cards).toHaveCount(4);
  await ui.logo.click();
  await expect(ui.shelf).toBeVisible();
});

test('the theme still switches when it cannot be saved', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    };
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await getUi(page).theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
