import { dune } from '../books.js';
import { deferred, expect, getUi, stopTime, test } from './fixtures.js';

let ui;
test.beforeEach(async ({ page }) => {
  ui = getUi(page);
  await page.goto('/');
});

test.describe('logo', () => {
  test('returns to the shelf without reloading, and keeps favorites', async ({ page }) => {
    await page.evaluate(() => (window.notReloaded = true));
    await ui.search('dune');
    await ui.add('Dune').click();
    await ui.logo.click();

    await expect(ui.shelf).toBeVisible();
    await expect(ui.cards).toHaveCount(0);
    await expect(ui.input).toHaveValue('');
    await expect(ui.status).toBeEmpty();
    await expect(ui.author).toBeHidden();
    await expect(ui.favoriteItems).toHaveCount(1);
    expect(await page.evaluate(() => window.notReloaded)).toBe(true);
  });

  test('cancels a search that is still loading', async ({ page, api }) => {
    const response = deferred();
    api.reply(() => response.promise);
    await ui.search('dune');
    await expect(ui.skeletons).toHaveCount(10);
    await ui.logo.click();

    response.resolve([dune]);
    await page.waitForTimeout(200); // time for a wrong update to show up
    await expect(ui.cards).toHaveCount(0);
    await expect(ui.skeletons).toHaveCount(0);
    await expect(ui.status).toBeEmpty();
  });

  test('cancels a search that is waiting for typing to stop', async ({ page, api }) => {
    await stopTime(page);
    await ui.input.fill('dune');
    await ui.logo.click();
    await page.clock.runFor(600); // longer than the 400 ms debounce
    expect(api.searches).toEqual([]);
    await expect(ui.shelf).toBeVisible();
    await expect(ui.status).toBeEmpty(); // a leftover search would show "Enter a query"
  });

  test('opens a new tab with Ctrl or Cmd', async ({ page, context }) => {
    await ui.search('dune');
    await expect(ui.cards).toHaveCount(4);
    const newTab = context.waitForEvent('page');
    await ui.logo.click({ modifiers: ['ControlOrMeta'] });

    await expect(getUi(await newTab).shelf).toBeVisible();
    await expect(ui.cards).toHaveCount(4); // this tab is unchanged
    await expect(page).toHaveURL('/');
  });
});

test.describe('shelf', () => {
  test('clicking a spine searches for that author', async ({ api }) => {
    await ui.shelf.page().getByRole('button', { name: 'Stanisław Lem' }).click();
    await expect(ui.input).toHaveValue('Stanisław Lem');
    await expect(ui.input).toBeFocused();
    await expect(ui.cards).toHaveCount(4);
    expect(api.searches).toEqual(['Stanisław Lem']);
  });

  test('works with the keyboard', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Homer' }).focus();
    await page.keyboard.press('Enter');
    await expect(ui.cards).toHaveCount(4);
    expect(api.searches).toEqual(['Homer']);
  });
});

test('the skip link is the first tab stop and leads to the search box', async ({ page, browserName }) => {
  const skipLink = page.getByRole('link', { name: 'Skip to search' });
  await expect(page.locator('a, button, input, select, [tabindex]').first()).toHaveText('Skip to search');

  // Safari's Tab key skips all links unless the user turns that on, so there the link is focused directly
  if (browserName === 'webkit') await skipLink.focus();
  else await page.keyboard.press('Tab');

  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(ui.input).toBeFocused();
});

test('the footer links to Open Library', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'Open Library' })).toHaveAttribute(
    'href',
    'https://openlibrary.org'
  );
});

test.describe('screen sizes', () => {
  const favoritesLink = (page) => page.getByRole('link', { name: /^Favorites/ });

  test('desktop shows all 12 spines and no Favorites link', async ({ page }) => {
    await expect(page.locator('.spine:visible')).toHaveCount(12);
    await expect(favoritesLink(page)).toBeHidden();
  });

  test.describe('phone', () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test('shows 7 spines and fits the screen width', async ({ page }) => {
      await expect(page.locator('.spine:visible')).toHaveCount(7);
      await ui.search('dune');
      await expect(ui.cards).toHaveCount(4);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBe(0);
    });

    test('the Favorites link shows the count and jumps to the list', async ({ page }) => {
      await ui.search('dune');
      await ui.add('Dune').click();
      await expect(favoritesLink(page)).toHaveText(/Favorites\s+1/);

      await expect(ui.favorites).not.toBeInViewport();
      await favoritesLink(page).click();
      await expect(ui.favorites).toBeInViewport();
    });
  });
});
