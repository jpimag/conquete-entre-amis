// Petits outils pour manipuler la page

export function $(i) {
  return document.getElementById(i);
}
export function el(t, c, x) {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (x !== undefined) {
    e.textContent = x;
  }
  return e;
}
export function set(e, t) {
  if (e.textContent !== t) {
    e.textContent = t;
  }
}
