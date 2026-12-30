# Books Catalogue

A small web app for searching books and saving favorites. It is built with plain HTML, CSS and JavaScript, without any frameworks or libraries. Vite is used only to run and build the project.

**Live demo:** ADD_YOUR_LINK_HERE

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
- Messages for loading, empty input, no results and network errors
- Light and dark themes, with the choice saved
- Responsive layout for desktop, tablet and mobile
- Keyboard navigation and screen reader labels

## Folder structure

```
books-catalogue/
├── index.html          page structure
├── vite.config.js      build settings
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