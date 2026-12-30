import { createBookCover } from './bookCover.js';

// Year, plus the average rating when Open Library has one
function createDetails(book) {
  const details = document.createElement('p');
  details.className = 'book-details';

  const year = document.createElement('span');
  year.textContent = book.first_publish_year ?? 'Unknown year';
  details.append(year);

  if (book.ratings_average) {
    const score = book.ratings_average.toFixed(1);
    const rating = document.createElement('span');
    rating.textContent = `★ ${score}`;
    rating.setAttribute('role', 'img');
    rating.setAttribute('aria-label', `Rated ${score} out of 5`);
    details.append(rating);
  }

  return details;
}

// Updates a card button without rebuilding the card
export function setFavoriteButton(button, isFavorite) {
  button.textContent = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
  button.classList.toggle('is-saved', isFavorite);
}

// Builds one book card. onToggle runs when the favorites button is clicked
export function createBookCard(book, isFavorite, onToggle) {
  const card = document.createElement('article');
  card.className = 'book-card';

  const title = document.createElement('h3');
  title.className = 'book-title';
  title.textContent = book.title;
  title.title = book.title; // full title on hover if it's cut off

  const author = document.createElement('p');
  author.className = 'book-author';
  author.textContent = book.author_name?.join(', ') ?? 'Unknown author';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button favorite-button';
  button.dataset.key = book.key;
  button.setAttribute('aria-description', book.title);
  button.addEventListener('click', () => onToggle(book));
  setFavoriteButton(button, isFavorite);

  card.append(createBookCover(book), title, author, createDetails(book), button);
  return card;
}

// Empty card shown while books are loading
export function createSkeletonCard() {
  const card = document.createElement('div');
  card.className = 'book-card skeleton';
  card.setAttribute('aria-hidden', 'true');

  const cover = document.createElement('div');
  cover.className = 'book-cover';
  const line = document.createElement('div');
  line.className = 'skeleton-line';

  card.append(cover, line);
  return card;
}