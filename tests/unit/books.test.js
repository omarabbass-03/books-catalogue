import { describe, expect, it, vi } from 'vitest';
import { searchBooks } from '../../src/api/books.js';
import { dune } from '../books.js';

function mockFetch(response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('searchBooks', () => {
  it('returns the books from the response', async () => {
    mockFetch(Response.json({ docs: [dune] }));
    expect(await searchBooks('dune')).toEqual([dune]);
  });

  it('encodes the query and asks for 20 books with the needed fields', async () => {
    const fetchMock = mockFetch(Response.json({ docs: [] }));
    await searchBooks('C++ & C#');

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://openlibrary.org/search.json');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: 'C++ & C#',
      fields: 'key,title,author_name,first_publish_year,cover_i,ratings_average',
      limit: '20',
    });
  });

  it('passes the abort signal to fetch', async () => {
    const fetchMock = mockFetch(Response.json({ docs: [] }));
    const { signal } = new AbortController();
    await searchBooks('dune', signal);
    expect(fetchMock.mock.calls[0][1].signal).toBe(signal);
  });

  it.each([404, 429, 500])('throws on HTTP %i', async (status) => {
    mockFetch(new Response('', { status }));
    await expect(searchBooks('dune')).rejects.toThrow(`Request failed: ${status}`);
  });

  it('passes on network errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(searchBooks('dune')).rejects.toThrow('Failed to fetch');
  });

  it.each([{}, { docs: null }, { error: 'Something broke' }])(
    'throws when the response has no list of books: %j',
    async (body) => {
      mockFetch(Response.json(body));
      await expect(searchBooks('dune')).rejects.toThrow('Unexpected response');
    }
  );

  it('throws when the response is not JSON', async () => {
    mockFetch(new Response('<html>'));
    await expect(searchBooks('dune')).rejects.toThrow(SyntaxError);
  });
});
