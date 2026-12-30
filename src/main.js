import css from './styles/main.css?inline';
import { searchBooks } from './api/books.js';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);
