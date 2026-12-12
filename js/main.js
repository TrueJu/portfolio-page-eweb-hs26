import { mountContactForm } from './contact.js';
import { loadRepos } from './github.js';
import { initNavigation } from './navigation.js';
import { initProjects } from './projects.js';
import { initRepos } from './repos.js';
import { initSorter } from './sorter.js';

const reposPromise = loadRepos();

initNavigation(document.querySelector('.site-nav'));
initSorter(document.querySelector('.hero'));
initProjects(document.querySelector('[data-projects]'), reposPromise);
initRepos(document.querySelector('#github'), reposPromise);
mountContactForm(document.querySelector('[data-inquiry-form]'));
