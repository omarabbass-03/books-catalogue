import italicCss from './styles/italic.css?inline';
import kitCss from './styles/kit.css?inline';
import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';
import { createBookCard, createSkeletonCard, setFavoriteState } from './components/bookCard.js';
import { renderFavorites } from './components/favorites.js';
import { debounce } from './utils/debounce.js';
import { loadFavorites, saveFavorites } from './utils/storage.js';
import { getInitialTheme, saveTheme } from './utils/theme.js';
import moonIcon from './assets/icons/moon.svg';
import sunIcon from './assets/icons/sun.svg';

const style = document.createElement('style');
style.textContent = italicCss + kitCss + css; // font imports must come first
document.head.append(style);

const SKELETON_COUNT = 10;
const MIN_QUERY_LENGTH = 3;
const homeLink = document.querySelector('#home-link');
const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const statusText = document.querySelector('#status');
const shelf = document.querySelector('#shelf');
const results = document.querySelector('#results');
const favoritesTitle = document.querySelector('#favorites-title');
const favoritesList = document.querySelector('#favorites-list');
const favoritesCount = document.querySelector('#favorites-count');
const favoritesSummary = document.querySelector('#favorites-summary');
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
  updateCards();
  updateFavorites();
}

// The clicked heart disappears, so keyboard focus moves to the heading
function removeFromList(book) {
  toggleFavorite(book);
  favoritesTitle.focus({ preventScroll: true });
}

// Updates hearts and buttons without redrawing the cards
function updateCards() {
  results.querySelectorAll('.book-card').forEach((card) => {
    setFavoriteState(card, isFavorite({ key: card.dataset.key }));
  });
}

function countBooks(count) {
  return `${count} ${count === 1 ? 'book' : 'books'}`;
}

function updateFavorites() {
  renderFavorites(favoritesList, favorites, removeFromList);
  favoritesCount.textContent = favorites.length;
  favoritesSummary.textContent = `${countBooks(favorites.length)} saved`;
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
    statusText.textContent = `Showing ${countBooks(visibleBooks.length)}`;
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
  shelf.hidden = query.length >= MIN_QUERY_LENGTH;
  setBooks([]);

  if (!query) {
    statusText.textContent = 'Enter a query';
    return;
  }

  if (query.length < MIN_QUERY_LENGTH) {
    statusText.textContent = `Type at least ${MIN_QUERY_LENGTH} characters`;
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

// Back to the shelf, without reloading the page
function goHome() {
  liveSearch.cancel();
  controller?.abort();
  input.value = '';
  setBooks([]);
  statusText.textContent = '';
  shelf.hidden = false;
  window.scrollTo({ top: 0 });
}

// Theme
function applyTheme() {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  themeIcon.src = theme === 'dark' ? sunIcon : moonIcon;
  themeToggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
}

// Events
homeLink.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return; // let it open in a new tab
  event.preventDefault();
  goHome();
});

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
  searchNow();
  input.focus(); // the clicked spine is now hidden
});

themeToggle.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  saveTheme(theme);
  applyTheme();
});

updateFavorites();
applyTheme();