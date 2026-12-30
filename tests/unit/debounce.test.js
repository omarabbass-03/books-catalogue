import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounce } from '../../src/utils/debounce.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('debounce', () => {
  it('waits for the full delay', () => {
    const callback = vi.fn();
    debounce(callback, 400)();

    vi.advanceTimersByTime(399);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('restarts the delay on each call and uses the last arguments', () => {
    const callback = vi.fn();
    const debounced = debounce(callback, 400);

    debounced('first');
    vi.advanceTimersByTime(300);
    debounced('second');
    vi.advanceTimersByTime(300);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(callback.mock.calls).toEqual([['second']]);
  });

  it('can be cancelled and used again', () => {
    const callback = vi.fn();
    const debounced = debounce(callback, 400);

    debounced('cancelled');
    debounced.cancel();
    vi.advanceTimersByTime(1000);
    expect(callback).not.toHaveBeenCalled();

    debounced('kept');
    vi.advanceTimersByTime(400);
    expect(callback.mock.calls).toEqual([['kept']]);
  });

  it('can be cancelled when nothing is waiting', () => {
    expect(() => debounce(vi.fn(), 400).cancel()).not.toThrow();
  });
});
