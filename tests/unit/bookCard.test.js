import { describe, expect, it, vi } from 'vitest';
import {
  createBookCard,
  createSkeletonCard,
  setFavoriteState,
} from '../../src/components/bookCard.js';
import { bareBook, dune, goodOmens } from '../books.js';

const text = (card, selector) => card.querySelector(selector).textContent;

describe('createBookCard', () => {
  it('shows the title, authors, year and rounded rating', () => {
    const card = createBookCard(dune, false, vi.fn());
    expect(text(card, '.book-title')).toBe('Dune');
    expect(text(card, '.book-author')).toBe('Frank Herbert');
    expect(text(card, '.book-details')).toContain('1965');
    expect(card.querySelector('[role="img"]').getAttribute('aria-label')).toBe('Rated 4.3 out of 5');
  });

  it('joins several authors and leaves out a missing rating', () => {
    const card = createBookCard(goodOmens, false, vi.fn());
    expect(text(card, '.book-author')).toBe('Terry Pratchett, Neil Gaiman');
    expect(card.querySelector('[role="img"]')).toBeNull();
  });

  it('uses fallback text when the author and year are missing', () => {
    const card = createBookCard(bareBook, false, vi.fn());
    expect(text(card, '.book-author')).toBe('Unknown author');
    expect(text(card, '.book-details')).toBe('Unknown year');
  });

  it('shows HTML in a title as plain text', () => {
    const title = '<img src=x onerror=alert(1)>';
    const card = createBookCard({ ...bareBook, title }, false, vi.fn());
    expect(text(card, '.book-title')).toBe(title);
    expect(card.querySelector('.book-title').children).toHaveLength(0);
  });

  it('passes the book to onToggle when the heart is clicked', () => {
    const onToggle = vi.fn();
    createBookCard(dune, false, onToggle).querySelector('.heart-button').click();
    expect(onToggle.mock.calls).toEqual([[dune]]);
  });

  it('uses the author fallback for an empty author list', () => {
    const card = createBookCard({ ...dune, author_name: [] }, false, vi.fn());
    expect(text(card, '.book-author')).toBe('Unknown author');
  });
});

describe('setFavoriteState', () => {
  it('updates the label, tooltip and icon in both directions', () => {
    const card = createBookCard(dune, false, vi.fn());
    const button = card.querySelector('.heart-button');
    const icon = button.querySelector('img');
    const emptyHeart = icon.src;
    expect(button.getAttribute('aria-label')).toBe('Add to Favorites: Dune');

    setFavoriteState(card, true);
    expect(button.getAttribute('aria-label')).toBe('Remove from Favorites: Dune');
    expect(button.title).toBe('Remove from Favorites');
    expect(icon.src).not.toBe(emptyHeart);

    setFavoriteState(card, false);
    expect(button.getAttribute('aria-label')).toBe('Add to Favorites: Dune');
    expect(icon.src).toBe(emptyHeart);
  });
});

describe('createSkeletonCard', () => {
  it('is hidden from screen readers and has no buttons', () => {
    const card = createSkeletonCard();
    expect(card.getAttribute('aria-hidden')).toBe('true');
    expect(card.querySelector('button')).toBeNull();
  });
});
