import { createBookCover } from './bookCover.js';
import heartIcon from '../assets/icons/heart.svg';
import heartFilledIcon from '../assets/icons/heart-filled.svg';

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

// Updates the heart without rebuilding the card
export function setFavoriteState(card, isFavorite) {
  const button = card.querySelector('.heart-button');
  const action = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
  button.title = action; // tooltip
  button.setAttribute('aria-label', `${action}: ${card.dataset.title}`);
  button.querySelector('img').src = isFavorite ? heartFilledIcon : heartIcon;
}

function createHeartButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'heart-button';

  const icon = document.createElement('img');
  icon.alt = '';
  icon.width = 18;
  icon.height = 18;
  button.append(icon);
  return button;
}

// Builds one book card. onToggle runs when the heart is clicked
export function createBookCard(book, isFavorite, onToggle) {
  const card = document.createElement('article');
  card.className = 'book-card';
  card.dataset.key = book.key;
  card.dataset.title = book.title;

  const media = document.createElement('div');
  media.className = 'book-media';
  const heart = createHeartButton();
  heart.addEventListener('click', () => onToggle(book));
  media.append(createBookCover(book), heart);

  const title = document.createElement('h3');
  title.className = 'book-title';
  title.textContent = book.title;
  title.title = book.title; // full title on hover if it's cut off

  const author = document.createElement('p');
  author.className = 'book-author';
  author.textContent = book.author_name?.join(', ') || 'Unknown author';

  const info = document.createElement('div');
  info.className = 'book-info';
  info.append(title, author, createDetails(book));

  card.append(media, info);
  setFavoriteState(card, isFavorite);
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