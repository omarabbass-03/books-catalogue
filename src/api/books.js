const API_URL = 'https://openlibrary.org/search.json';
const FIELDS = 'key,title,author_name,first_publish_year,cover_i,ratings_average';
const TIMEOUT = 15000;

// Returns an array of books that match the query.
// Use the controller to cancel the search: it then throws an AbortError. After 15 seconds
// it's cancelled automatically, with a TimeoutError
export async function searchBooks(query, controller = new AbortController()) {
  const { signal } = controller;
  const params = new URLSearchParams({ q: query, fields: FIELDS, limit: '20' });
  const timer = setTimeout(() => {
    controller.abort(new DOMException('The search took too long', 'TimeoutError'));
  }, TIMEOUT);

  try {
    const response = await fetch(`${API_URL}?${params}`, { signal });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    const data = await response.json();
    signal.throwIfAborted(); // cancelled just as the response arrived
    if (!Array.isArray(data.docs)) {
      throw new Error('Unexpected response: no list of books');
    }

    return data.docs;
  } catch (error) {
    signal.throwIfAborted(); // browsers can report a timeout as an AbortError, so use the real reason

    // Not cancelled by the app, so the browser stopped the request. Firefox does this when the user
    // follows a link while the response is being read. Report it like any other lost connection
    if (error.name === 'AbortError') throw new TypeError('The browser stopped the request');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}