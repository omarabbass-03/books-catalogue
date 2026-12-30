const KEY = 'favorites';

// The page can't show a book without a key, or with authors that aren't a list
function isValidBook(book) {
  return typeof book?.key === 'string' && Array.isArray(book.author_name ?? []);
}

// Returns the saved books, or an empty array if nothing valid is saved
export function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter(isValidBook) : [];
  } catch {
    return [];
  }
}

export function saveFavorites(favorites) {
  localStorage.setItem(KEY, JSON.stringify(favorites));
}