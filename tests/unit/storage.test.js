import { beforeEach, describe, expect, it } from 'vitest';
import { loadFavorites, saveFavorites } from '../../src/utils/storage.js';
import { bareBook, dune, goodOmens } from '../books.js';

beforeEach(() => localStorage.clear());

describe('favorites storage', () => {
  it('returns an empty array on the first visit', () => {
    expect(loadFavorites()).toEqual([]);
  });

  it('loads what was saved, in the same order', () => {
    saveFavorites([goodOmens, dune]);
    expect(loadFavorites()).toEqual([goodOmens, dune]);
  });

  it.each(['{broken', '{"key":"x"}', '"text"', 'null', '42'])(
    'ignores a saved value that is not a list: %s',
    (saved) => {
      localStorage.setItem('favorites', saved);
      expect(loadFavorites()).toEqual([]);
    }
  );

  it.each([null, 'text', 42, {}, { key: 7 }, { key: 'x', author_name: 'Text' }])(
    'skips an invalid item and keeps the valid ones: %j',
    (invalid) => {
      saveFavorites([dune, invalid, goodOmens]);
      expect(loadFavorites()).toEqual([dune, goodOmens]);
    }
  );

  it('keeps books that have no author, year or cover', () => {
    saveFavorites([bareBook]);
    expect(loadFavorites()).toEqual([bareBook]);
  });
});
