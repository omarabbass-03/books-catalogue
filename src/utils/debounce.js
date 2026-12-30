// Returns a version of callback that runs only after calls stop for `delay` ms
export function debounce(callback, delay) {
  let timer;

  function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  }

  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}