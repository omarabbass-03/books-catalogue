const KEY = 'theme';

// Uses the saved theme, or the system setting if nothing valid is saved
export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // The browser blocks localStorage
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is blocked or full: the theme still changes, but only until the page is closed
  }
}