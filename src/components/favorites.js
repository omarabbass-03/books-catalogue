import { createBookCover } from './bookCover.js';

// Builds one row in the favorites list
function createFavoriteItem(book, onRemove) {
  const item = document.createElement('li');
  item.className = 'favorite-item';

  const info = document.createElement('div');
  info.className = 'favorite-info';

  const title = document.createElement('h3');
  title.className = 'book-title';
  title.textContent = book.title;

  const author = document.createElement('p');
  author.className = 'book-author';
  author.textContent = book.author_name?.join(', ') ?? 'Unknown author';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'text-button';
  button.textContent = 'Remove';
  button.setAttribute('aria-label', `Remove ${book.title} from favorites`);
  button.addEventListener('click', () => onRemove(book));

  info.append(title, author, button);
  item.append(createBookCover(book), info);
  return item;
}

// Shows all favorites, or a message if there are none
export function renderFavorites(container, favorites, onRemove) {
  if (!favorites.length) {
    const message = document.createElement('p');
    message.className = 'favorites-empty';
    message.textContent = 'No favorites yet. Add a book and it will stay here after you close the page.';
    container.replaceChildren(message);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'favorites-items';
  list.append(...favorites.map((book) => createFavoriteItem(book, onRemove)));
  container.replaceChildren(list);
}