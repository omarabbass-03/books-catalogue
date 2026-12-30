# Books Catalogue

A small web app for searching books and saving favorites, built with plain HTML, CSS and JavaScript.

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

To create and preview the production build:

```bash
npm run build
npm run preview
```

The build is saved in `dist/` and contains one HTML file, one JS file (with the CSS included) and an `assets` folder with icons.

## Features

- Search by title, author or keyword, with live search while typing
- Filter results by author
- Add and remove favorites, saved in localStorage
- Light and dark themes
- Responsive layout for desktop and mobile

## Folder structure

- `src/api/` - requests to the Open Library API
- `src/components/` - functions that create parts of the page
- `src/utils/` - helpers for storage, theme and debounce
- `src/styles/` - CSS files
- `src/assets/icons/` - SVG icons
- `src/main.js` - connects the page, data and events