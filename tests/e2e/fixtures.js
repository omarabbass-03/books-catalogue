import { test as base, expect } from '@playwright/test';
import { allBooks } from '../books.js';

export { expect };

const COVER = '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="3"/>';

export const test = base.extend({
  // Replaces Open Library, so tests never use the real network.
  // api.searches lists the queries sent. api.reply(handler) changes the answer:
  // the handler gets the query and returns books, { status, body } or 'offline'.
  api: [
    async ({ context, baseURL }, use) => {
      let handler = () => allBooks;
      const api = {
        searches: [],
        reply(newHandler) {
          handler = newHandler;
        },
      };

      await context.route(
        (url) => url.origin !== new URL(baseURL).origin,
        async (route) => {
          const url = new URL(route.request().url());
          if (url.hostname === 'covers.openlibrary.org') {
            return route.fulfill({ contentType: 'image/svg+xml', body: COVER });
          }
          if (url.hostname !== 'openlibrary.org') return route.abort(); // Google Fonts

          const query = url.searchParams.get('q');
          api.searches.push(query);
          const answer = await handler(query);
          if (answer === 'offline') return route.abort('internetdisconnected');

          const { status = 200, body } = Array.isArray(answer) ? { body: { docs: answer } } : answer;
          return route.fulfill({
            status,
            headers: { 'access-control-allow-origin': '*' },
            json: body ?? {},
          });
        }
      );

      await use(api);
      await context.unrouteAll({ behavior: 'ignoreErrors' });
    },
    { auto: true },
  ],

  // Fails any test in which the app throws an uncaught error
  noPageErrors: [
    async ({ page }, use) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors, 'uncaught errors on the page').toEqual([]);
    },
    { auto: true },
  ],
});

// A promise that the test resolves itself, to control when a response arrives
export function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// Stops the page's timers, so the 400 ms wait of the live search only ends when a test runs the clock.
// Otherwise a slow computer can let it end between typing and clicking, which sends an extra request
export async function stopTime(page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
}

// The parts of the page, found the way a user would find them where possible
export function getUi(page) {
  const favorites = page.getByRole('complementary', { name: 'Favorites' });
  return {
    input: page.getByLabel('Title, author or keyword'),
    find: page.getByRole('button', { name: 'Find' }),
    status: page.getByRole('status'),
    message: page.getByRole('alert'),
    shelf: page.getByRole('heading', { name: 'Take one off the shelf' }),
    cards: page.getByRole('article'),
    titles: page.getByRole('article').getByRole('heading'),
    skeletons: page.locator('.skeleton'),
    author: page.getByLabel('Author', { exact: true }),
    favorites,
    favoriteItems: favorites.getByRole('listitem'),
    logo: page.getByRole('link', { name: 'The Library' }),
    theme: page.getByRole('button', { name: /Switch to/ }),
    add: (title) => page.getByRole('button', { name: `Add to Favorites: ${title}`, exact: true }),
    unheart: (title) =>
      page.getByRole('button', { name: `Remove from Favorites: ${title}`, exact: true }),
    removeFromList: (title) =>
      page.getByRole('button', { name: `Remove ${title} from favorites`, exact: true }),
    async search(query) {
      await this.input.fill(query);
      await this.find.click();
    },
  };
}
