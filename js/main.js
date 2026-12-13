import { mountContactForm } from './contact.js';
import { loadRepos } from './github.js';
import { initNavigation } from './navigation.js';
import { initProjects } from './projects.js';
import { initRepos } from './repos.js';
import { initSorter } from './sorter.js';

function bootstrap() {
  const reposPromise = loadRepos();
  const sections = [
    ['.hero', initSorter],
    ['[data-projects]', (node) => initProjects(node, reposPromise)],
    ['#github', (node) => initRepos(node, reposPromise)],
    ['[data-inquiry-form]', mountContactForm],
  ];

  for (const [selector, mount] of sections) {
    const node = document.querySelector(selector);
    if (node) mount(node);
  }
}

bootstrap();

const nav = document.querySelector('.site-nav');
if (nav) initNavigation(nav);
