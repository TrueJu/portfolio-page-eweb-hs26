import { createLanguageBars, createTimeline, createTooltip, drawLegend } from './charts.js';
import { el } from './dom.js';
import { formatBytes, formatDate, formatTime, plural } from './format.js';
import { filterRepos, languageTotals, paginate } from './repo-filter.js';
import { loadExtraWork, timelineItems, toPrivateProject } from './timeline.js';

const SOURCES = {
  live: (time) => `Stand: heute, ${formatTime(time)} Uhr, direkt von GitHub.`,
  cache: (time) => `Stand: ${formatDate(time)}, ${formatTime(time)} Uhr.`,
  stale: (time) => `GitHub antwortet gerade nicht. Stand: ${formatDate(time)}.`,
  snapshot: (time) => `GitHub antwortet gerade nicht. Gespeicherter Stand vom ${formatDate(time)}.`,
};

export async function initRepos(root, reposPromise) {
  const find = (selector) => root.querySelector(selector);
  const status = find('[data-github-status]');

  let data;
  let extraWork;
  try {
    [data, extraWork] = await Promise.all([reposPromise, loadExtraWork()]);
  } catch (error) {
    console.error(error);
    status.textContent = 'Laden der GitHub-Daten fehlgeschlagen.';
    return;
  }
  status.textContent = SOURCES[data.source](data.fetchedAt);

  const form = find('[data-repo-controls]');
  const pager = find('[data-pager]');
  const tooltip = createTooltip();
  const drawTimeline = createTimeline(find('[data-timeline]'), tooltip);
  const drawLanguages = createLanguageBars(find('[data-languages]'), tooltip);
  const metricButtons = [...root.querySelectorAll('[data-lang-unit]')];

  const privateProjects = extraWork.notPublic.map(toPrivateProject);
  let matches = [];
  let page = 1;
  let metric = 'bytes';

  drawLegend(find('[data-legend]'));
  form.elements.language.append(
    ...languageTotals(data.repos, 'repos').map(({ language }) => el('option', { value: language }, language)),
  );

  function applyFilters() {
    const filters = Object.fromEntries(new FormData(form));
    matches = filterRepos(data.repos, filters);
    page = 1;
    drawTimeline(timelineItems([...matches, ...filterRepos(privateProjects, { ...filters, sort: 'created' })], extraWork.startedEarlier));
    drawLanguages(matches, metric);
    renderPage();
  }

  function renderPage() {
    const result = paginate(matches, page);
    page = result.page;

    find('[data-repo-count]').textContent = matches.length
      ? `${plural(matches.length, 'Repository', 'Repositories')}, Seite ${page} von ${result.pages}`
      : 'Kein öffentliches Repository passt zu dieser Suche.';
    find('[data-repo-list]').replaceChildren(...result.items.map(renderRepo));

    pager.hidden = result.pages === 1;
    const [previous, next] = pager.children;
    previous.disabled = page === 1;
    next.disabled = page === result.pages;
  }

  function pageButton(label, step) {
    const button = el('button', { class: 'button button--small', type: 'button' }, label);
    button.addEventListener('click', () => {
      page += step;
      renderPage();
      // A disabled button loses the focus, so hand it to the other one.
      if (button.disabled) pager.querySelector('button:enabled')?.focus();
    });
    return button;
  }

  pager.append(pageButton('Zurück', -1), pageButton('Weiter', 1));

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', applyFilters);

  for (const button of metricButtons) {
    button.addEventListener('click', () => {
      metric = button.dataset.langUnit;
      metricButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      drawLanguages(matches, metric);
    });
  }

  applyFilters();
}

function renderRepo(repo) {
  return el('li', { class: 'repo' },
    el('a', { class: 'repo__name', href: repo.url }, repo.name),
    repo.description ? el('p', { class: 'repo__description' }, repo.description) : null,
    el('p', { class: 'repo__meta' },
      `${repo.mainLanguage}, ${formatBytes(repo.bytes)}, zuletzt geändert am ${formatDate(repo.pushedAt)}`),
  );
}
