// Builds DOM nodes safely by wrapping primitive children in text nodes so
// untrusted strings from external APIs are never parsed as HTML.
function applyProps(element, props) {
  for (const [name, raw] of Object.entries(props)) {
    if (raw === null || raw === undefined || raw === false) continue;
    if (name === 'class') {
      element.className = raw;
    } else if (raw === true) {
      element.toggleAttribute(name, true);
    } else {
      element.setAttribute(name, String(raw));
    }
  }
}

export function el(tagName, props = {}, ...children) {
  const element = document.createElement(tagName);
  applyProps(element, props);

  const fragment = document.createDocumentFragment();
  for (const child of children) {
    if (child === null || child === undefined) continue;
    fragment.appendChild(typeof child === 'string' || typeof child === 'number'
      ? document.createTextNode(String(child))
      : child);
  }
  element.appendChild(fragment);
  return element;
}
