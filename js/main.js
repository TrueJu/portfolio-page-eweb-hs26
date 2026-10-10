import { initProjects } from './projects.js';
import { initSorter } from './sorter.js';

initSorter(document.querySelector('.hero'));
initProjects(document.querySelector('[data-projects]'));
