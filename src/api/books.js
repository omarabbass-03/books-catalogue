const API_URL = 'https://openlibrary.org/search.json';
const FIELDS = 'key,title,author_name,first_publish_year,cover_i,ratings_average';

// Returns an array of books that match the query
export async function searchBooks(query, signal) {
  const params = new URLSearchParams({ q: query, fields: FIELDS, limit: '20' });
  const response = await fetch(`${API_URL}?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  const data = await response.json();
  return data.docs;
}