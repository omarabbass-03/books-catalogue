import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
    const controller = new AbortController();
    await searchBooks('dune', controller);
    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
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

describe('searchBooks timeout and cancellation', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // Never settles by itself, only when the signal is aborted, like the real fetch
  const waitForAbort = (signal, getError = () => signal.reason) =>
    new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(getError()));
    });

  const stubFetch = (fetchMock) => vi.stubGlobal('fetch', vi.fn(fetchMock));

  // Starts a search and records how it ends
  function start(controller) {
    const result = { error: null, books: null };
    result.done = searchBooks('dune', controller).then(
      (books) => (result.books = books),
      (error) => (result.error = error)
    );
    return result;
  }

  it('gives up after 15 seconds with a TimeoutError', async () => {
    stubFetch((url, { signal }) => waitForAbort(signal));
    const search = start(new AbortController());

    await vi.advanceTimersByTimeAsync(14_999);
    expect(search.error).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(search.error.name).toBe('TimeoutError');
  });

  it('also covers a response whose body never finishes, even if the browser calls it an AbortError', async () => {
    stubFetch(async (url, { signal }) => ({
      ok: true,
      json: () => waitForAbort(signal, () => new DOMException('Body aborted', 'AbortError')),
    }));
    const search = start(new AbortController());
    await vi.advanceTimersByTimeAsync(15_000);
    expect(search.error.name).toBe('TimeoutError');
  });

  it('reports a cancelled search as an AbortError, not a timeout', async () => {
    stubFetch((url, { signal }) => waitForAbort(signal));
    const controller = new AbortController();
    const search = start(controller);
    controller.abort();
    await search.done;
    expect(search.error.name).toBe('AbortError');
  });

  it('reports a request stopped by the browser as a network error, not a cancelled search', async () => {
    // Firefox does this when the user follows a link while the response is being read
    stubFetch(async () => ({
      ok: true,
      json: () => Promise.reject(new DOMException('The operation was aborted', 'AbortError')),
    }));
    const search = start(new AbortController());
    await search.done;
    expect(search.error).toBeInstanceOf(TypeError);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not return books if the search was cancelled while they were being read', async () => {
    const controller = new AbortController();
    stubFetch(async () => ({
      ok: true,
      json: async () => {
        controller.abort();
        return { docs: [dune] };
      },
    }));
    const search = start(controller);
    await search.done;
    expect(search.books).toBeNull();
    expect(search.error.name).toBe('AbortError');
  });

  it('a timeout does not affect another search', async () => {
    stubFetch((url, { signal }) => waitForAbort(signal));
    const older = start(new AbortController());
    await vi.advanceTimersByTimeAsync(10_000);
    const newer = start(new AbortController());

    await vi.advanceTimersByTimeAsync(5_000);
    expect(older.error.name).toBe('TimeoutError');
    expect(newer.error).toBeNull();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(newer.error.name).toBe('TimeoutError');
  });

  it.each([
    ['succeeds', async () => Response.json({ docs: [dune] })],
    ['gets a server error', async () => new Response('', { status: 500 })],
    ['gets an unusable response', async () => Response.json({})],
    ['has no network', async () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('leaves no timer behind when the search %s', async (name, fetchMock) => {
    stubFetch(fetchMock);
    const controller = new AbortController();
    const search = start(controller);
    expect(vi.getTimerCount()).toBe(1);
    await search.done;
    expect(vi.getTimerCount()).toBe(0);
    expect(controller.signal.aborted).toBe(false);
  });

  it('leaves no timer behind when the search is cancelled', async () => {
    stubFetch((url, { signal }) => waitForAbort(signal));
    const controller = new AbortController();
    const search = start(controller);
    expect(vi.getTimerCount()).toBe(1);
    controller.abort();
    await search.done;
    expect(vi.getTimerCount()).toBe(0);
  });
});
