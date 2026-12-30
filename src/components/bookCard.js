const COVER_URL = 'https://covers.openlibrary.org/b/id';

// Returns the cover image, or a "No cover" box if the book has none
function createCover(book) {
  if (!book.cover_i) {
    const placeholder = document.createElement('div');
    placeholder.className = 'book-cover no-cover';
    placeholder.textContent = 'No cover';
    return placeholder;
  }

  const img = document.createElement('img');
  img.className = 'book-cover';
  img.src = `${COVER_URL}/${book.cover_i}.jpg`;
  img.alt = `Cover of ${book.title}`;
  img.loading = 'lazy';
  return img;
}

// Builds one book card. onToggle runs when the favorites button is clicked
export function createBookCard(book, isFavorite, onToggle) {
  const card = document.createElement('article');
  card.className = 'book-card';

  const info = document.createElement('div');
  info.className = 'book-info';

  const title = document.createElement('h3');
  title.textContent = book.title;

  const author = document.createElement('p');
  author.textContent = book.author_name?.join(', ') ?? 'Unknown author';

  const year = document.createElement('p');
  year.textContent = book.first_publish_year ?? 'Unknown year';

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
  button.addEventListener('click', () => onToggle(book));

  info.append(title, author, year, button);
  card.append(createCover(book), info);
  return card;
}