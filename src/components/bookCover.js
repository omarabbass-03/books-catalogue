const COVER_URL = 'https://covers.openlibrary.org/b/id';
const CLOTH_COUNT = 5; // matches the .cloth-0 to .cloth-4 classes in main.css

// A plain cloth cover with the title on it, for books without an image
function createPlaceholder(book) {
  const workNumber = Number(book.key.replace(/\D/g, ''));

  const placeholder = document.createElement('div');
  placeholder.className = `book-cover no-cover cloth-${workNumber % CLOTH_COUNT}`;

  const title = document.createElement('span');
  title.className = 'no-cover-title';
  title.textContent = book.title;
  title.setAttribute('aria-hidden', 'true'); // the card already has the title

  const label = document.createElement('span');
  label.className = 'no-cover-label';
  label.textContent = 'No cover';

  placeholder.append(title, label);
  return placeholder;
}

// Returns the cover image, or a placeholder if it's missing or fails to load
export function createBookCover(book) {
  if (!book.cover_i) return createPlaceholder(book);

  const img = document.createElement('img');
  img.className = 'book-cover';
  img.alt = `Cover of ${book.title}`;
  img.loading = 'lazy';
  img.addEventListener('error', () => img.replaceWith(createPlaceholder(book)));
  // Without default=false, a missing cover is a blank image instead of an error
  i  // The original images can be several megabytes, so use the medium size (180px wide),
  // or the large one on high-resolution screens.
  // Without default=false, a missing cover is a blank image instead of an error
  const url = `${COVER_URL}/${book.cover_i}`;
  img.srcset = `${url}-M.jpg?default=false 1x, ${url}-L.jpg?default=false 2x`;
  img.src = `${url}-M.jpg?default=false`;
  return img;
}