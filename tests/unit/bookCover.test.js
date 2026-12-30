import { describe, expect, it } from 'vitest';
import { createBookCover } from '../../src/components/bookCover.js';
import { bareBook, dune } from '../books.js';

describe('createBookCover', () => {
  it('creates a lazy image with alt text', () => {
    const cover = createBookCover(dune);
    expect(cover.tagName).toBe('IMG');
    expect(cover.src).toBe('https://covers.openlibrary.org/b/id/101-M.jpg?default=false');
    expect(cover.srcset).toContain('/101-L.jpg?default=false 2x');
    expect(cover.alt).toBe('Cover of Dune');
    expect(cover.getAttribute('loading') ?? cover.loading).toBe('lazy');
  });

  it('creates a placeholder when the book has no cover', () => {
    const cover = createBookCover(bareBook);
    expect(cover.querySelector('.no-cover-title').textContent).toBe('Lost Manuscript');
    expect(cover.querySelector('.no-cover-label').textContent).toBe('No cover');
  });

  it('always gives the same book the same cloth color', () => {
    const cover = createBookCover({ key: '/works/OL13W', title: 'Any' });
    expect(cover.classList.contains('cloth-3')).toBe(true); // 13 % 5
  });

  it('swaps the image for a placeholder when it fails to load', () => {
    const parent = document.createElement('div');
    parent.append(createBookCover(dune));
    parent.querySelector('img').dispatchEvent(new Event('error'));

    expect(parent.querySelector('img')).toBeNull();
    expect(parent.querySelector('.no-cover-title').textContent).toBe('Dune');
  });
});
