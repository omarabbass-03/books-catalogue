import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';
import { createBookCard } from './components/bookCard.js';
import { renderFavorites } from './components/favorites.js';
import { loadFavorites, saveFavorites } from './utils/storage.js';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const statusText = document.querySelector('#status');
const results = document.querySelector('#results');

const favoritesList = document.querySelector('#favorites-list');

let books = [];
let favorites = loadFavorites();

// Temporary: replaced in the favorites step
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

function renderResults() {
  const cards = books.map((book) =>
    createBookCard(book, isFavorite(book), toggleFavorite)
  );
  results.replaceChildren(...cards);
}

function updateFavorites() {
  renderFavorites(favoritesList, favorites, toggleFavorite);
}

async function handleSearch() {
  const query = input.value.trim();
  books = [];
  renderResults();

  if (!query) {
    statusText.textContent = 'Enter a query';
    return;
  }

  statusText.textContent = 'Loading...';

  try {
    books = await searchBooks(query);
    statusText.textContent = books.length ? '' : 'Nothing found';
    renderResults();
  } catch (error) {
    console.error(error);
    statusText.textContent = 'Network error';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading
  handleSearch();
});

updateFavorites();