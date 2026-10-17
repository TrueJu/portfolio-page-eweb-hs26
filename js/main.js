import { mountContactForm } from './contact.js';
import { loadRepos } from './github.js';
import { initProjects } from './projects.js';
import { initSorter } from './sorter.js';

const reposPromise = loadRepos();

initSorter(document.querySelector('.hero'));
initProjects(document.querySelector('[data-projects]'), reposPromise);
mountContactForm(document.querySelector('[data-inquiry-form]'));
