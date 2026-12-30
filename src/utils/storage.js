const KEY = 'favorites';

// Returns the saved books, or an empty array if nothing valid is saved
export function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function saveFavorites(favorites) {
  localStorage.setItem(KEY, JSON.stringify(favorites));
}