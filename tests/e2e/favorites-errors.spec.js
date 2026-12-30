// What happens when the browser can't save a change to the favorites
import { expect, getUi, test } from './fixtures.js';

const MESSAGE = "Couldn't update your favorites.";

// These run inside the page
const failures = {
  'localStorage is blocked': () => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Access denied', 'SecurityError');
      },
    });
  },
  'the storage quota is exceeded': () => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    };
  },
};

let ui;
test.beforeEach(async ({ page }) => {
  ui = getUi(page);
  await page.goto('/');
});

// Good Omens is saved, Dune is not
async function saveOneBook() {
  await ui.search('dune');
  await ui.add('Good Omens').click();
  await expectOnlyGoodOmens();
}

async function expectOnlyGoodOmens() {
  await expect(ui.favoriteItems.getByRole('heading')).toHaveText(['Good Omens']);
  await expect(ui.favorites).toContainText('1 book saved');
}

for (const [name, breakStorage] of Object.entries(failures)) {
  test.describe(`when ${name}`, () => {
    test('adding a book shows the message and does not mark it as saved', async ({ page }) => {
      await saveOneBook();
      await page.evaluate(breakStorage);
      await ui.add('Dune').click();

      await expect(ui.message).toHaveText(MESSAGE);
      await expect(ui.message).toBeInViewport();
      await expect(ui.add('Dune')).toBeVisible(); // the heart is still empty
      await expectOnlyGoodOmens();

      await ui.search('omens'); // new cards don't show it as saved either
      await expect(ui.add('Dune')).toBeVisible();
      await expect(ui.unheart('Good Omens')).toBeVisible();

      await page.reload(); // storage works again
      await expectOnlyGoodOmens();
    });

    test('removing a book from the list keeps it there, with focus on its button', async ({ page }) => {
      await saveOneBook();
      await page.evaluate(breakStorage);
      await ui.removeFromList('Good Omens').focus();
      await page.keyboard.press('Enter');

      await expect(ui.message).toHaveText(MESSAGE);
      await expectOnlyGoodOmens();
      await expect(ui.unheart('Good Omens')).toBeVisible();
      await expect(ui.removeFromList('Good Omens')).toBeFocused();

      await page.reload();
      await expectOnlyGoodOmens();
    });

    test('removing a book with the heart on its card keeps it', async ({ page }) => {
      await saveOneBook();
      await page.evaluate(breakStorage);
      await ui.unheart('Good Omens').click();

      await expect(ui.message).toHaveText(MESSAGE);
      await expect(ui.unheart('Good Omens')).toBeVisible();
      await expectOnlyGoodOmens();
    });

    test('the message also appears if storage never worked', async ({ page }) => {
      await page.addInitScript(breakStorage);
      await page.reload();
      await ui.search('dune');
      await ui.add('Dune').click();

      await expect(ui.message).toHaveText(MESSAGE);
      await expect(ui.add('Dune')).toBeVisible();
      await expect(ui.favorites).toContainText('0 books saved');
    });
  });
}

test('a storage that is really full shows the message', async ({ page }) => {
  await ui.search('dune');
  await page.evaluate(() => {
    let filler = '';
    for (let size = 2 ** 23; size >= 1; size /= 2) {
      try {
        localStorage.setItem('filler', filler + 'x'.repeat(size));
        filler += 'x'.repeat(size);
      } catch {
        // Too big, try half
      }
    }
  });
  await ui.add('Dune').click();
  await expect(ui.message).toHaveText(MESSAGE);
  await expect(ui.favoriteItems).toHaveCount(0);
});

test.describe('the message', () => {
  test('is announced: its live region is on the page, empty, from the start', async ({ page }) => {
    await expect(ui.message).toHaveCount(1); // found by role, so screen readers can see it too
    await expect(ui.message).toBeEmpty();
    await page.evaluate(() => (window.region = document.querySelector('[role="alert"]')));

    await ui.search('dune');
    await page.evaluate(failures['the storage quota is exceeded']);
    await ui.add('Dune').click();
    await expect(ui.message).toHaveText(MESSAGE);
    expect(await page.evaluate(() => window.region.textContent)).toBe(MESSAGE); // same element
    await expect(ui.status).toHaveText('Showing 4 books'); // the search status is untouched
  });

  test('disappears after 5 seconds, counted from the last failure', async ({ page }) => {
    await page.clock.install();
    await page.reload();
    await ui.search('dune');
    await page.evaluate(failures['the storage quota is exceeded']);

    await ui.add('Dune').click();
    await expect(ui.message).toHaveText(MESSAGE);
    await page.clock.runFor(3000);
    await ui.add('Dune').click();
    await page.clock.runFor(3000);
    await expect(ui.message).toHaveText(MESSAGE);
    await page.clock.runFor(2000);
    await expect(ui.message).toBeEmpty();
  });

  test('disappears right away when the next try works', async ({ page }) => {
    await ui.search('dune');
    await page.evaluate(() => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = () => {
        Storage.prototype.setItem = setItem; // fails only once
        throw new DOMException('Storage is full', 'QuotaExceededError');
      };
    });
    await ui.add('Dune').click();
    await expect(ui.message).toHaveText(MESSAGE);

    await ui.add('Dune').click();
    await expect(ui.unheart('Dune')).toBeVisible();
    await expect(ui.message).toBeEmpty({ timeout: 1000 });
  });

  test('is not shown when saving works', async () => {
    await saveOneBook();
    await ui.removeFromList('Good Omens').click();
    await expect(ui.favoriteItems).toHaveCount(0);
    await expect(ui.message).toBeEmpty();
  });
});
