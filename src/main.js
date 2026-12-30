import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';
import { createBookCard } from './components/bookCard.js';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const statusText = document.querySelector('#status');
const results = document.querySelector('#results');

let books = [];

// Temporary: replaced in the favorites step
function toggleFavorite(book) {
  console.log('Clicked:', book.title);
}

function renderResults() {
  const cards = books.map((book) => createBookCard(book, false, toggleFavorite));
  results.replaceChildren(...cards);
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