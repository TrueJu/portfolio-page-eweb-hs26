// The last section whose top has passed the line is the current one. At the very end
// of the page it is always the last section, even if it is too short to get there.
export function currentSection(sections, line, atEnd) {
  if (atEnd) return sections.at(-1)?.id ?? null;
  return sections.findLast(({ top }) => top <= line)?.id ?? null;
}

export function initNavigation(nav) {
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map((link) => document.querySelector(link.hash));

  function update() {
    const sections = targets.map((target) => ({ id: target.id, top: target.getBoundingClientRect().top }));
    const atEnd = window.scrollY > 0
      && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const current = currentSection(sections, window.innerHeight * 0.4, atEnd);
    for (const link of links) {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  // Projects and charts arrive later and move everything below them.
  new ResizeObserver(update).observe(document.body);
}
