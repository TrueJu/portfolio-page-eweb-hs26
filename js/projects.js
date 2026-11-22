import { el } from './dom.js';
import { formatMonth } from './format.js';

const PROFILE = 'https://github.com/TrueJu';

export async function initProjects(root, reposPromise) {
  let projects;
  try {
    const response = await fetch('data/projects.json');
    if (!response.ok) throw new Error(`projects.json: ${response.status}`);
    projects = await response.json();
  } catch (error) {
    console.error(error);
    root.replaceChildren(
      el('p', { class: 'status' }, 'Die Projekte konnten nicht geladen werden. Sie sind auch auf ',
        el('a', { href: PROFILE }, 'GitHub'), '.'),
    );
    return;
  }

  root.replaceChildren(...projects.map(renderProject));

  // The texts are ours and show right away, the date follows from GitHub.
  const { repos } = await reposPromise;
  for (const repo of repos) {
    const slot = root.querySelector(`[data-updated="${CSS.escape(repo.name)}"]`);
    if (slot) slot.textContent = `Zuletzt geändert: ${formatMonth(repo.pushedAt)}`;
  }
}

function renderProject(project) {
  const titleId = `projekt-${project.repo}`;

  return el('article', { class: 'project', 'aria-labelledby': titleId },
    el('header', { class: 'project__header' },
      el('h3', { id: titleId }, project.title),
      el('p', { class: 'project__context' }, project.context),
      project.image ? renderImage(project) : null,
    ),
    el('div', { class: 'project__body' },
      el('p', {}, project.text),
      project.better
        ? el('p', { class: 'project__better' }, el('b', {}, 'Heute anders: '), project.better)
        : null,
    ),
    el('footer', { class: 'project__footer' },
      el('ul', { class: 'tags', 'aria-label': 'Technologien' }, ...project.tech.map((name) => el('li', {}, name))),
      el('p', { class: 'project__links' },
        project.demo
          ? el('a', { href: project.demo, 'aria-label': `${project.title} ausprobieren` }, 'Ausprobieren')
          : null,
        project.private
          ? null
          : el('a', { href: `${PROFILE}/${project.repo}`, 'aria-label': `Code von ${project.title}` }, 'Code'),
      ),
      el('p', { class: 'project__updated', 'data-updated': project.repo }, project.private ? 'Code nicht öffentlich' : ''),
    ),
  );
}

function renderImage({ repo, image }) {
  return el('img', {
    class: 'project__image',
    src: `img/projects/${repo}.webp`,
    alt: image.alt,
    width: image.width,
    height: image.height,
    loading: 'lazy',
    decoding: 'async',
  });
}
