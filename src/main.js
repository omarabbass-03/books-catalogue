import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';
import { createBookCard } from './components/bookCard.js';
import { renderFavorites } from './components/favorites.js';
import { debounce } from './utils/debounce.js';
import { loadFavorites, saveFavorites } from './utils/storage.js';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const statusText = document.querySelector('#status');
const results = document.querySelector('#results');
const favoritesList = document.querySelector('#favorites-list');
const authorFilter = document.querySelector('#author-filter');
const authorSelect = document.querySelector('#author-select');

let books = [];
let favorites = loadFavorites();
let controller; // cancels the previous request

// Favorites
function isFavorite(book) {
  return favorites.some((favorite) => favorite.key === book.key);
}

// Adds the book, or removes it if it's already a favorite
function toggleFavorite(book) {
  favorites = isFavorite(book)
    ? favorites.filter((favorite) => favorite.key !== book.key)
    : [...favorites, book];

  saveFavorites(favorites);
  renderResults();
  updateFavorites();
}

function updateFavorites() {
  renderFavorites(favoritesList, favorites, toggleFavorite);
}

// Results
function renderResults() {
  const author = authorSelect.value;
  const visibleBooks = author
    ? books.filter((book) => book.author_name?.includes(author))
    : books;

  const cards = visibleBooks.map((book) =>
    createBookCard(book, isFavorite(book), toggleFavorite)
  );
  results.replaceChildren(...cards);
}

// Fills the dropdown with each author from the current results once
function updateAuthorFilter() {
  const authors = [...new Set(books.flatMap((book) => book.author_name ?? []))].sort();

  authorSelect.replaceChildren(
    new Option('All authors', ''),
    ...authors.map((author) => new Option(author, author))
  );
  authorFilter.hidden = authors.length < 2;
}

function setBooks(newBooks) {
  books = newBooks;
  updateAuthorFilter();
  renderResults();
}

// Search
async function handleSearch() {
  controller?.abort();
  controller = new AbortController();

  const query = input.value.trim();
  setBooks([]);

  if (!query) {
    statusText.textContent = 'Enter a query';
    return;
  }

  statusText.textContent = 'Loading...';

  try {
    const found = await searchBooks(query, controller.signal);
    statusText.textContent = found.length ? '' : 'Nothing found';
    setBooks(found);
  } catch (error) {
    if (error.name === 'AbortError') return; // a newer search replaced this one
    console.error(error);
    statusText.textContent = 'Network error';
  }
}

const liveSearch = debounce(handleSearch, 400);

// Events
input.addEventListener('input', liveSearch);
authorSelect.addEventListener('change', renderResults);

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading
  liveSearch.cancel(); // avoid searching twice
  handleSearch();
});

updateFavorites();