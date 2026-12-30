import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';
import { createBookCard, createSkeletonCard, setFavoriteButton } from './components/bookCard.js';
import { renderFavorites } from './components/favorites.js';
import { debounce } from './utils/debounce.js';
import { loadFavorites, saveFavorites } from './utils/storage.js';
import { getInitialTheme, saveTheme } from './utils/theme.js';
import moonIcon from './assets/icons/moon.svg';
import sunIcon from './assets/icons/sun.svg';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const SKELETON_COUNT = 10;

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const statusText = document.querySelector('#status');
const shelf = document.querySelector('#shelf');
const results = document.querySelector('#results');
const favoritesTitle = document.querySelector('#favorites-title');
const favoritesList = document.querySelector('#favorites-list');
const favoritesCounts = document.querySelectorAll('[data-favorites-count]');
const authorFilter = document.querySelector('#author-filter');
const authorSelect = document.querySelector('#author-select');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');

let books = [];
let favorites = loadFavorites();
let theme = getInitialTheme();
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
  updateFavoriteButtons();
  updateFavorites();
}

// The clicked "Remove" button disappears, so keyboard focus moves to the heading
function removeFromList(book) {
  toggleFavorite(book);
  favoritesTitle.focus({ preventScroll: true });
}

function updateFavoriteButtons() {
  results.querySelectorAll('.favorite-button').forEach((button) => {
    setFavoriteButton(button, isFavorite({ key: button.dataset.key }));
  });
}

function updateFavorites() {
  renderFavorites(favoritesList, favorites, removeFromList);
  favoritesCounts.forEach((count) => {
    count.textContent = favorites.length;
  });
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

  if (visibleBooks.length) {
    const noun = visibleBooks.length === 1 ? 'book' : 'books';
    statusText.textContent = `Showing ${visibleBooks.length} ${noun}`;
  }
}

function renderSkeletons() {
  results.replaceChildren(...Array.from({ length: SKELETON_COUNT }, createSkeletonCard));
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
  shelf.hidden = query !== '';
  setBooks([]);

  if (!query) {
    statusText.textContent = 'Enter a query';
    return;
  }

  statusText.textContent = 'Loading...';
  renderSkeletons();

  try {
    const found = await searchBooks(query, controller.signal);
    if (!found.length) {
      statusText.textContent = 'Nothing found. Check the spelling or try fewer words.';
    }
    setBooks(found);
  } catch (error) {
    if (error.name === 'AbortError') return; // a newer search replaced this one
    console.error(error);
    setBooks([]);
    statusText.textContent = 'Network error. Check your connection and try again.';
  }
}

const liveSearch = debounce(handleSearch, 400);

// Runs a search right away, without waiting for the debounce
function searchNow() {
  liveSearch.cancel();
  handleSearch();
}

// Theme
function applyTheme() {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  themeIcon.src = theme === 'dark' ? sunIcon : moonIcon;
  themeToggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
}

// Events
input.addEventListener('input', liveSearch);
authorSelect.addEventListener('change', renderResults);

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading
  searchNow();
});

shelf.addEventListener('click', (event) => {
  const spine = event.target.closest('.spine');
  if (!spine) return;
  input.value = spine.textContent;
  input.focus({ preventScroll: true }); // the shelf is about to be hidden
  searchNow();
});

themeToggle.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  saveTheme(theme);
  applyTheme();
});

updateFavorites();
applyTheme();