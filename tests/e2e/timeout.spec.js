// Searches that take too long. page.clock moves the page's timers forward, so no test waits 15 seconds
import { createServer } from 'node:http';
import { dune, goodOmens } from '../books.js';
import { deferred, expect, getUi, test } from './fixtures.js';

const TIMEOUT_MESSAGE = 'Open Library is taking too long. Try again.';

let ui;
test.beforeEach(async ({ page }) => {
  ui = getUi(page);
  await page.clock.install();
  await page.goto('/');
});

// Starts a search that gets no answer until the returned response is resolved
async function searchWithoutAnswer(api, query) {
  const response = deferred();
  const sent = api.searches.length;
  api.reply(() => response.promise);
  await ui.search(query);
  // Usually one request, but two if a slow computer takes over 400 ms between typing and clicking
  await expect.poll(() => api.searches.length).toBeGreaterThan(sent);
  await expect(ui.skeletons).toHaveCount(10);
  return response;
}

// With status 204 the browser starts to leave, then stays on the page
async function followLinkToNowhere(page) {
  const answered = deferred();
  await page.route('**/nowhere', async (route) => {
    await route.fulfill({ status: 204 });
    answered.resolve();
  });
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '/nowhere';
    document.body.append(link);
    link.click();
  });
  await answered.promise;
}

// Starts a search whose response begins but never finishes, then runs the checks.
// page.route() can only send whole responses, so this needs a real server
async function searchWithUnfinishedResponse(page, runChecks) {
  const server = createServer((request, response) => {
    response.writeHead(200, {
      'access-control-allow-origin': '*',
      'content-type': 'application/json',
    });
    response.write('{"docs": [');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}/`;

  try {
    await page.route(url, (route) => route.continue());
    await page.evaluate((slowUrl) => {
      const realFetch = window.fetch;
      window.fetch = async (_, options) => {
        const response = await realFetch(slowUrl, options);
        window.responseStarted = true;
        return response;
      };
    }, url);
    await ui.search('dune');
    await page.waitForFunction(() => window.responseStarted);
    await expect(ui.status).toHaveText('Loading...');
    await runChecks();
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('shows the message after 15 seconds, and a new try works', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await page.clock.runFor(13_000);
  await expect(ui.status).toHaveText('Loading...');

  await page.clock.runFor(2_000);
  await expect(ui.status).toHaveText(TIMEOUT_MESSAGE);
  await expect(ui.skeletons).toHaveCount(0);
  await expect(ui.cards).toHaveCount(0);
  await expect(ui.author).toBeHidden();

  api.reply(() => [dune]);
  await ui.find.click();
  await expect(ui.titles).toHaveText(['Dune']);
  await expect(ui.status).toHaveText('Showing 1 book');
});

test('ignores a response that arrives after the timeout', async ({ page, api }) => {
  const response = await searchWithoutAnswer(api, 'dune');
  await page.clock.runFor(15_000);
  await expect(ui.status).toHaveText(TIMEOUT_MESSAGE);

  response.resolve([dune]);
  await page.waitForTimeout(200); // time for a wrong update to show up
  await expect(ui.status).toHaveText(TIMEOUT_MESSAGE);
  await expect(ui.cards).toHaveCount(0);
});

test('a newer search is not affected when the older one would time out', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'older');
  await page.clock.runFor(10_000);
  const newer = await searchWithoutAnswer(api, 'newer');

  await page.clock.runFor(7_000); // 17 seconds for the older search, 7 for the newer one
  await expect(ui.status).toHaveText('Loading...');
  await expect(ui.skeletons).toHaveCount(10);

  newer.resolve([goodOmens]);
  await expect(ui.titles).toHaveText(['Good Omens']);
});

test('a newer search has its own 15 seconds', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'older');
  await page.clock.runFor(10_000);
  await searchWithoutAnswer(api, 'newer');
  await page.clock.runFor(15_000);
  await expect(ui.status).toHaveText(TIMEOUT_MESSAGE);
});

for (const [name, answer, message] of [
  ['results', [dune], 'Showing 1 book'],
  ['a network error', 'offline', 'Network error. Check your connection and try again.'],
  ['a server error', { status: 500 }, 'Server error. Open Library has a problem, try again later.'],
]) {
  test(`no timeout replaces ${name} later`, async ({ page, api }) => {
    api.reply(() => answer);
    await ui.search('dune');
    await expect(ui.status).toHaveText(message);
    await page.clock.runFor(20_000);
    await expect(ui.status).toHaveText(message);
  });
}

test('going home during a search shows no error, then or later', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await ui.logo.click();
  await page.clock.runFor(20_000);
  await expect(ui.status).toBeEmpty();
  await expect(ui.shelf).toBeVisible();
});

test('shortening the query during a search shows no timeout later', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await ui.search('du');
  await page.clock.runFor(20_000);
  await expect(ui.status).toHaveText('Type at least 3 characters');
});

test('leaving the page during a search shows no error', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await page.evaluate(() => {
    const status = document.querySelector('#status');
    new MutationObserver(() => {
      sessionStorage.setItem('shown', status.textContent);
    }).observe(status, { childList: true });
  });
  await page.goto('/?elsewhere');
  await expect(ui.shelf).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('shown'))).toBeNull();
});

test('a link that leads nowhere does not leave the search stuck', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await followLinkToNowhere(page);

  // Firefox and WebKit have cancelled the request by now. In Chromium it's still waiting
  await page.clock.runFor(2_000);
  await expect(ui.status).toHaveText('Loading...');
  await page.clock.runFor(15_000);
  await expect(ui.status).toHaveText(/Network error|taking too long/);
  await expect(ui.skeletons).toHaveCount(0);
});

test('going home after such a link shows no error later', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'dune');
  await followLinkToNowhere(page);
  await page.clock.runFor(2_000); // the error is being held back in Firefox and WebKit
  await expect(ui.status).toHaveText('Loading...');

  await ui.logo.click();
  await page.clock.runFor(20_000);
  await expect(ui.status).toBeEmpty();
  await expect(ui.skeletons).toHaveCount(0);
  await expect(ui.shelf).toBeVisible();
});

test('a new search after such a link is not replaced by an old error', async ({ page, api }) => {
  await searchWithoutAnswer(api, 'older');
  await followLinkToNowhere(page);

  api.reply(() => [dune]);
  await ui.search('newer');
  await expect(ui.titles).toHaveText(['Dune']);
  await page.clock.runFor(20_000);
  await expect(ui.titles).toHaveText(['Dune']);
  await expect(ui.status).toHaveText('Showing 1 book');
});

test('also times out when the response starts but never finishes', async ({ page }) => {
  await searchWithUnfinishedResponse(page, async () => {
    await page.clock.runFor(15_000);
    await expect(ui.status).toHaveText(TIMEOUT_MESSAGE);
    await expect(ui.skeletons).toHaveCount(0);
  });
});

test('a link that leads nowhere does not leave a half-finished response stuck', async ({ page }) => {
  await searchWithUnfinishedResponse(page, async () => {
    await followLinkToNowhere(page);

    // Firefox has cancelled the request by now, and calls it an AbortError
    await page.clock.runFor(2_000);
    await expect(ui.status).toHaveText('Loading...');
    await page.clock.runFor(15_000);
    await expect(ui.status).toHaveText(/Network error|taking too long/);
    await expect(ui.skeletons).toHaveCount(0);
  });
});
