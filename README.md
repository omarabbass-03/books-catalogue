# Books Catalogue

A small web app for searching books and saving favorites. It is built with plain HTML, CSS and JavaScript, without any frameworks or libraries. Vite is used only to run and build the project, and Vitest and Playwright only to test it.

**Live demo:** https://bookscatalogue.vercel.app/

## Task

[Simple books catalogue](https://drive.google.com/file/d/1swszcMU9rF_-zRJaA2VchPuU_d7yrAbs/view?usp=sharing)

## How to run the app

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
git clone https://github.com/omarabbass-03/books-catalogue.git
cd books-catalogue
npm install
npm run dev
```

Then open the link shown in the terminal (usually http://localhost:5173).

To create and preview the production build:

```bash
npm run build
npm run preview
```

The build is saved in `dist/` and contains:

- `index.html`
- `app.js` - all JavaScript, with the CSS included
- `assets/` - icons

## Features

- Search by title, author or keyword, with the "Find" button or while typing
- Bookshelf on the home screen with suggested searches
- Book cards with cover, title, authors, year and rating (when available)
- "No cover" placeholder for books without an image
- Filter results by author
- Add and remove favorites, saved in localStorage
- Messages for loading, empty input, no results, network and server errors, slow responses and favorites that can't be saved
- Light and dark themes, with the choice saved
- Responsive layout for desktop, tablet and mobile
- Keyboard navigation and screen reader labels

## Tests

The tests need Node.js 22.22.2+, 24.15+ or 26+, which is newer than the app itself needs. Install the test browsers once:

```bash
npx playwright install chromium firefox webkit
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests |
| `npm run test:unit` | Unit tests (Vitest) |
| `npm run test:unit:watch` | Unit tests, run again on every change |
| `npm run test:e2e` | Browser tests (Playwright) |
| `npm run test:e2e:ui` | Browser tests in Playwright's visual mode, useful for debugging |

To run part of the browser tests, add a file name or a title: `npm run test:e2e -- search` or `npm run test:e2e -- -g "author filter"`. To use one browser: `npm run test:e2e -- --project=firefox`.

- **Unit tests** check the functions in `api/`, `components/` and `utils/` on their own.
- **Browser tests** check whole user workflows, including everything in `main.js`, in Chromium, Firefox and WebKit (Safari's engine). They build the app and start it on port 4183 automatically. Open Library is replaced with sample data, so no internet connection is needed.

## Folder structure

```
books-catalogue/
├── index.html          page structure
├── vite.config.js      build settings
├── vitest.config.js    unit test settings
├── playwright.config.js  browser test settings
├── tests/
│   ├── books.js        sample books used by all tests
│   ├── run-vitest.js   starts Vitest
│   ├── unit/           Vitest tests
│   └── e2e/            Playwright tests
└── src/
    ├── main.js         connects the page, data and events
    ├── api/            requests to the Open Library API
    ├── components/     functions that create book cards, covers and the favorites list
    ├── utils/          helpers for localStorage, theme and debounce
    ├── styles/         CSS, including theme colors and responsive layout
    └── assets/icons/   SVG icons
```

## API

Book data and covers come from [Open Library](https://openlibrary.org/developers/api). No API key is needed.