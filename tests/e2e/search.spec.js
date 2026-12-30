import { bareBook, dune, goodOmens } from '../books.js';
import { deferred, expect, getUi, stopTime, test } from './fixtures.js';

let ui;
test.beforeEach(async ({ page }) => {
  ui = getUi(page);
  await page.goto('/');
});

test('starts with the shelf and sends no request', async ({ api }) => {
  await expect(ui.shelf).toBeVisible();
  await expect(ui.status).toBeEmpty();
  await expect(ui.cards).toHaveCount(0);
  await expect(ui.author).toBeHidden();
  expect(api.searches).toEqual([]);
});

test.describe('running a search', () => {
  test('Find button shows book cards and hides the shelf', async ({ page, api }) => {
    await stopTime(page);
    await ui.search('  dune  ');

    await expect(ui.titles).toHaveText(['Dune', 'Good Omens', 'Dune Messiah', 'Lost Manuscript']);
    await expect(ui.status).toHaveText('Showing 4 books');
    await expect(ui.shelf).toBeHidden();
    await expect(ui.cards.first()).toContainText('Frank Herbert');
    await expect(ui.cards.first()).toContainText('1965');
    await expect(ui.cards.first().getByLabel('Rated 4.3 out of 5')).toBeVisible();
    await expect(ui.cards.last()).toContainText('No cover');
    expect(api.searches).toEqual(['dune']); // trimmed
  });

  test('Enter submits without reloading the page', async ({ page, api }) => {
    await stopTime(page);
    await page.evaluate(() => (window.notReloaded = true));
    await ui.input.fill('dune');
    await ui.input.press('Enter');

    await expect(ui.cards).toHaveCount(4);
    expect(await page.evaluate(() => window.notReloaded)).toBe(true);
    expect(api.searches).toEqual(['dune']);
  });

  test('uses the singular for one book', async ({ api }) => {
    api.reply(() => [dune]);
    await ui.search('dune');
    await expect(ui.status).toHaveText('Showing 1 book');
  });

  test('shows skeletons until the response arrives', async ({ api }) => {
    const response = deferred();
    api.reply(() => response.promise);
    await ui.search('dune');

    await expect(ui.status).toHaveText('Loading...');
    await expect(ui.skeletons).toHaveCount(10);

    response.resolve([dune]);
    await expect(ui.cards).toHaveCount(1);
    await expect(ui.skeletons).toHaveCount(0);
  });

  test('ignores a slow response to an older search', async ({ page, api }) => {
    await stopTime(page);
    const slow = deferred();
    api.reply((query) => (query === 'slow' ? slow.promise : [dune]));

    await ui.search('slow');
    await expect.poll(() => api.searches).toEqual(['slow']);
    await ui.search('fast');
    await expect(ui.titles).toHaveText(['Dune']);

    slow.resolve([goodOmens]);
    await ui.author.page().waitForTimeout(200); // time for a wrong update to show up
    await expect(ui.titles).toHaveText(['Dune']);
  });

  test('shows HTML in book data as plain text', async ({ api }) => {
    const title = '<b>Bold</b>';
    api.reply(() => [{ ...bareBook, title }]);
    await ui.search('html');
    await expect(ui.titles).toHaveText([title]);
  });
});

test.describe('searching while typing', () => {
  test('sends one request after typing stops', async ({ page, api }) => {
    await stopTime(page);
    await ui.input.pressSequentially('dune');
    expect(api.searches).toEqual([]);

    await page.clock.runFor(400);
    await expect(ui.cards).toHaveCount(4);
    expect(api.searches).toEqual(['dune']);
  });

  test('Find cancels the waiting search, so only one request is sent', async ({ page, api }) => {
    await stopTime(page);
    await ui.search('dune');
    await expect(ui.cards).toHaveCount(4);
    await page.clock.runFor(600); // longer than the 400 ms debounce
    await expect(ui.cards).toHaveCount(4); // a second search would first clear these
    expect(api.searches).toEqual(['dune']);
  });

  test('clearing the box brings the shelf back', async () => {
    await ui.search('dune');
    await expect(ui.cards).toHaveCount(4);

    await ui.input.fill('');
    await expect(ui.shelf).toBeVisible();
    await expect(ui.cards).toHaveCount(0);
    await expect(ui.status).toHaveText('Enter a query');
  });
});

test.describe('validation', () => {
  for (const [name, query, message] of [
    ['empty', '', 'Enter a query'],
    ['only spaces', '    ', 'Enter a query'],
    ['too short', 'du', 'Type at least 3 characters'],
    ['too short after trimming', ' du ', 'Type at least 3 characters'],
  ]) {
    test(`rejects a query that is ${name}`, async ({ api }) => {
      await ui.search(query);
      await expect(ui.status).toHaveText(message);
      await expect(ui.shelf).toBeVisible();
      expect(api.searches).toEqual([]);
    });
  }

  test('accepts exactly 3 characters', async ({ page, api }) => {
    await stopTime(page);
    await ui.search('dun');
    await expect(ui.cards).toHaveCount(4);
    expect(api.searches).toEqual(['dun']);
  });

  test('a rejected query clears the previous results', async () => {
    await ui.search('dune');
    await expect(ui.cards).toHaveCount(4);
    await ui.search('du');
    await expect(ui.cards).toHaveCount(0);
    await expect(ui.author).toBeHidden();
  });
});

test.describe('when a search fails', () => {
  test('says so when nothing is found', async ({ api }) => {
    api.reply(() => []);
    await ui.search('zzzzzz');
    await expect(ui.status).toHaveText('Nothing found. Check the spelling or try fewer words.');
    await expect(ui.skeletons).toHaveCount(0);
  });

  test('shows an error when offline, and works again on retry', async ({ api }) => {
    api.reply(() => 'offline');
    await ui.search('dune');
    await expect(ui.status).toHaveText('Network error. Check your connection and try again.');
    await expect(ui.skeletons).toHaveCount(0);

    api.reply(() => [dune]);
    await ui.find.click();
    await expect(ui.titles).toHaveText(['Dune']);
    await expect(ui.status).toHaveText('Showing 1 book');
  });

  for (const [name, answer] of [
    ['fails', { status: 500 }],
    ['is unavailable', { status: 503 }],
    ['gets too many requests', { status: 429 }],
    ['answers without a list of books', { body: { error: 'Something broke' } }],
  ]) {
    test(`does not blame the connection when the server ${name}`, async ({ api }) => {
      api.reply(() => answer);
      await ui.search('dune');
      await expect(ui.status).toHaveText('Server error. Open Library has a problem, try again later.');
      await expect(ui.skeletons).toHaveCount(0);
      await expect(ui.cards).toHaveCount(0);

      api.reply(() => [dune]);
      await ui.find.click();
      await expect(ui.status).toHaveText('Showing 1 book');
    });
  }
});

test.describe('author filter', () => {
  test('lists each author once, sorted', async () => {
    await ui.search('dune');
    await expect(ui.author.getByRole('option')).toHaveText([
      'All authors',
      'Frank Herbert',
      'Neil Gaiman',
      'Terry Pratchett',
    ]);
  });

  test('filters the results and can be reset, without a new request', async ({ page, api }) => {
    await stopTime(page);
    await ui.search('dune');
    await ui.author.selectOption('Frank Herbert');
    await expect(ui.titles).toHaveText(['Dune', 'Dune Messiah']);
    await expect(ui.status).toHaveText('Showing 2 books');

    await ui.author.selectOption('Neil Gaiman'); // a second author of the book
    await expect(ui.titles).toHaveText(['Good Omens']);

    await ui.author.selectOption('All authors');
    await expect(ui.cards).toHaveCount(4);
    expect(api.searches).toEqual(['dune']);
  });

  test('is hidden when there is only one author', async ({ api }) => {
    api.reply(() => [dune, bareBook]);
    await ui.search('dune');
    await expect(ui.cards).toHaveCount(2);
    await expect(ui.author).toBeHidden();
  });

  test('resets on a new search', async () => {
    await ui.search('dune');
    await ui.author.selectOption('Neil Gaiman');
    await expect(ui.cards).toHaveCount(1);

    await ui.search('omens');
    await expect(ui.cards).toHaveCount(4);
    await expect(ui.author).toHaveValue('');
  });
});

test('a cover missing on Open Library shows the placeholder', async ({ context, api }) => {
  // The real service answers 200 with a blank GIF, or 404 when asked with ?default=false
  const blank = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  await context.route('https://covers.openlibrary.org/**', (route) =>
    route.request().url().includes('default=false')
      ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: 'image/gif', body: blank })
  );
  api.reply(() => [dune]);
  await ui.search('dune');
  await expect(ui.cards).toHaveCount(1);
  await expect(ui.cards.first()).toContainText('No cover');
  await expect(ui.cards.first().getByRole('img', { name: 'Cover of Dune' })).toHaveCount(0);
});
