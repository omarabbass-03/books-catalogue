import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderFavorites } from '../../src/components/favorites.js';
import { bareBook, dune, goodOmens } from '../books.js';

let container;
beforeEach(() => {
  container = document.createElement('div');
});

describe('renderFavorites', () => {
  it('shows a message when there are no favorites', () => {
    renderFavorites(container, [], vi.fn());
    expect(container.textContent).toContain('No favorites yet');
    expect(container.querySelector('ul')).toBeNull();
  });

  it('lists the books in order, with fallbacks for missing data', () => {
    renderFavorites(container, [goodOmens, bareBook], vi.fn());
    const rows = [...container.querySelectorAll('.favorite-info')].map((info) =>
      [...info.children].map((child) => child.textContent)
    );
    expect(rows).toEqual([
      ['Good Omens', 'Terry Pratchett, Neil Gaiman', '1990'],
      ['Lost Manuscript', 'Unknown author', 'Unknown year'],
    ]);
  });

  it('uses the author fallback for an empty author list', () => {
    renderFavorites(container, [{ ...dune, author_name: [] }], vi.fn());
    expect(container.querySelector('.book-author').textContent).toBe('Unknown author');
  });

  it('replaces the old list instead of adding to it', () => {
    renderFavorites(container, [dune, goodOmens], vi.fn());
    renderFavorites(container, [dune], vi.fn());
    expect(container.querySelectorAll('li')).toHaveLength(1);
    renderFavorites(container, [], vi.fn());
    expect(container.querySelectorAll('li')).toHaveLength(0);
  });

  it('passes the right book to onRemove', () => {
    const onRemove = vi.fn();
    renderFavorites(container, [dune, goodOmens], onRemove);
    container.querySelector('[aria-label="Remove Good Omens from favorites"]').click();
    expect(onRemove.mock.calls).toEqual([[goodOmens]]);
  });
});
