import css from './styles/main.css?inline';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

console.log('App started');