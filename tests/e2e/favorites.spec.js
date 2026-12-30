import { dune } from '../books.js';
import { deferred, expect, getUi, test } from './fixtures.js';

let ui;
test.beforeEach(async ({ page }) => {
  ui = getUi(page);
  await page.goto('/');
});

test('starts empty', async () => {
  await expect(ui.favorites).toContainText('0 books saved');
  await expect(ui.favorites).toContainText('No favorites yet');
});

test('adds books in order and updates the count', async () => {
  await ui.search('dune');
  await ui.add('Good Omens').click();
  await expect(ui.favorites).toContainText('1 book saved');
  await expect(ui.unheart('Good Omens')).toBeVisible();

  await ui.add('Dune').click();
  await expect(ui.favorites).toContainText('2 books saved');
  await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Good Omens', 'Dune']);
});

test('removes a book with the heart on its card', async () => {
  await ui.search('dune');
  await ui.add('Dune').click();
  await ui.unheart('Dune').click();

  await expect(ui.add('Dune')).toBeVisible();
  await expect(ui.favoriteItems).toHaveCount(0);
  await expect(ui.favorites).toContainText('No favorites yet');
});

test('removes a book from the list, updates its card and moves focus', async () => {
  await ui.search('dune');
  await ui.add('Dune').click();
  await ui.add('Good Omens').click();
  await ui.removeFromList('Dune').click();

  await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Good Omens']);
  await expect(ui.add('Dune')).toBeVisible();
  await expect(ui.unheart('Good Omens')).toBeVisible();
  await expect(ui.favorites.getByRole('heading', { name: 'Favorites' })).toBeFocused();
});

test('keeps favorites after a reload and marks them in new results', async ({ page }) => {
  await ui.search('dune');
  await ui.add('Dune').click();
  await page.reload();

  await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Dune']);
  await ui.search('dune');
  await expect(ui.unheart('Dune')).toBeVisible();
  await expect(ui.add('Good Omens')).toBeVisible();
});

test('remembers a removal after a reload', async ({ page }) => {
  await ui.search('dune');
  await ui.add('Dune').click();
  await ui.removeFromList('Dune').click();
  await page.reload();
  await expect(ui.favorites).toContainText('0 books saved');
});

test('keeps the author filter when a favorite changes', async () => {
  await ui.search('dune');
  await ui.author.selectOption('Frank Herbert');
  await ui.add('Dune').click();
  await expect(ui.titles).toHaveText(['Dune', 'Dune Messiah']);
});

test('starts empty when the saved data is not valid JSON', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('favorites', '{broken'));
  await page.reload();
  await expect(ui.favorites).toContainText('No favorites yet');
  await ui.search('dune');
  await expect(ui.cards).toHaveCount(4);
});

test('removing a favorite while a search is loading updates the list', async ({ api }) => {
  await ui.search('dune');
  await ui.add('Dune').click();
  await expect(ui.favoriteItems).toHaveCount(1);

  api.reply(() => deferred().promise);
  await ui.search('something else');
  await expect(ui.skeletons).toHaveCount(10);
  await ui.removeFromList('Dune').click();

  await expect(ui.favoriteItems).toHaveCount(0);
  await expect(ui.favorites).toContainText('0 books saved');
});

test.describe('with the app open in two tabs', () => {
  let otherUi;
  test.beforeEach(async ({ context }) => {
    const otherPage = await context.newPage();
    await otherPage.goto('/');
    otherUi = getUi(otherPage);
    await ui.search('dune');
    await otherUi.search('dune');
  });

  test('keeps the favorites added in both', async ({ page }) => {
    await ui.add('Dune').click();
    await expect(ui.favoriteItems).toHaveCount(1);
    await otherUi.add('Good Omens').click();
    await expect(otherUi.favoriteItems.getByRole('heading')).toHaveText(['Dune', 'Good Omens']);

    await page.reload();
    await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Dune', 'Good Omens']);
  });

  test('does not add the same book twice', async () => {
    await ui.add('Dune').click();
    await expect(ui.favoriteItems).toHaveCount(1);
    await otherUi.add('Dune').click();
    await expect(otherUi.unheart('Dune')).toBeVisible();
    await expect(otherUi.favoriteItems).toHaveCount(1);
  });

  test('removing a book that the other tab already removed does not add it back', async ({ page }) => {
    await ui.add('Dune').click();
    await expect(ui.favoriteItems).toHaveCount(1);
    await otherUi.add('Good Omens').click(); // the other tab now has both books
    await otherUi.removeFromList('Dune').click();
    await expect(otherUi.favoriteItems).toHaveCount(1);

    await ui.removeFromList('Dune').click(); // still listed in this tab
    await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Good Omens']);
    await page.reload();
    await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Good Omens']);
  });
});

for (const invalid of [null, 'text', { title: 'No key' }, { key: 'x', title: 'X', author_name: 'Text' }]) {
  test(`skips an invalid saved favorite: ${JSON.stringify(invalid)}`, async ({ page }) => {
    await page.evaluate(
      (saved) => localStorage.setItem('favorites', JSON.stringify(saved)),
      [invalid, dune]
    );
    await page.reload();

    await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Dune']); // valid books stay
    await expect(ui.theme).toBeVisible(); // the last thing set up when the page starts
    await ui.search('dune');
    await expect(ui.unheart('Dune')).toBeVisible();
  });
}

test('a book with an empty author list shows "Unknown author" on its card and in the list', async ({ api }) => {
  api.reply(() => [{ ...dune, author_name: [] }]);
  await ui.search('dune');
  await expect(ui.cards.first()).toContainText('Unknown author');
  await ui.add('Dune').click();
  await expect(ui.favoriteItems.first()).toContainText('Unknown author');
});
