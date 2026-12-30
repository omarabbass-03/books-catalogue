import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getInitialTheme, saveTheme } from '../../src/utils/theme.js';

// jsdom has no matchMedia
function setSystemTheme(theme) {
  vi.stubGlobal('matchMedia', (query) => ({
    matches: query === `(prefers-color-scheme: ${theme})`,
  }));
}

beforeEach(() => localStorage.clear());

describe('getInitialTheme', () => {
  it.each(['light', 'dark'])('follows the system on the first visit: %s', (theme) => {
    setSystemTheme(theme);
    expect(getInitialTheme()).toBe(theme);
  });

  it.each([
    ['light', 'dark'],
    ['dark', 'light'],
  ])('prefers the saved %s theme over the %s system theme', (saved, system) => {
    setSystemTheme(system);
    saveTheme(saved);
    expect(getInitialTheme()).toBe(saved);
  });

  it('ignores an unknown saved theme', () => {
    setSystemTheme('dark');
    localStorage.setItem('theme', 'purple');
    expect(getInitialTheme()).toBe('dark');
  });
});
