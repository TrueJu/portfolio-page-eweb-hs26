import { el } from './dom.js';
import { formatBytes, plural } from './format.js';
import { languageTotals } from './repo-filter.js';
import { describeItem } from './timeline.js';

const { d3 } = window;

const COLORS = {
  JavaScript: 'var(--lang-javascript)',
  TypeScript: 'var(--lang-typescript)',
  Python: 'var(--lang-python)',
  Dart: 'var(--lang-dart)',
};
const OTHER = 'var(--lang-other)';
const ROW = 42;
const BAR = 12;
const MIN_BAR = 8;
const AXIS = 28;

const colorOf = (language) => COLORS[language] ?? OTHER;

export function drawLegend(list) {
  const entries = [...Object.entries(COLORS), ['Andere', OTHER]];
  list.replaceChildren(...entries.map(([name, color]) => {
    const swatch = el('span', { class: 'legend__swatch' });
    swatch.style.background = color;
    return el('li', {}, swatch, name);
  }), el('li', {}, el('span', { class: 'legend__swatch legend__swatch--early' }), 'vor dem Hochladen'));
}

// One bar per project, from the first to the last commit. A pale part in front
// stands for the time before the project was uploaded.
export function createTimeline(container, tooltip) {
  const svg = d3.select(container).append('svg').attr('role', 'list').attr('aria-label', 'Zeitachse der Projekte');
  const axis = svg.append('g').attr('class', 'axis').attr('aria-hidden', 'true');
  const rows = svg.append('g');
  let items = [];

  function render() {
    const width = container.clientWidth;
    if (!width) return;
    const plotHeight = items.length * ROW;
    svg.attr('width', width).attr('height', items.length ? plotHeight + AXIS : 0);

    const end = new Date();
    const start = d3.min(items, (item) => new Date(item.begin)) ?? end;
    const x = d3.scaleTime().domain([d3.timeYear.floor(start), end]).range([0, width - 1]);

    axis
      .attr('transform', `translate(0, ${plotHeight})`)
      .call(d3.axisBottom(x)
        .ticks(d3.timeYear.every(width < 480 ? 2 : 1))
        .tickFormat(d3.timeFormat('%Y'))
        .tickSize(-plotHeight)
        .tickPadding(8))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('.tick text').attr('text-anchor', (date) => {
        if (x(date) < 18) return 'start';
        return x(date) > width - 18 ? 'end' : 'middle';
      }));

    const position = (date) => Math.min(x(new Date(date)), width - MIN_BAR);
    const left = (item) => position(item.begin);
    const uploaded = (item) => position(item.createdAt);
    const barWidth = (item) => Math.max(MIN_BAR, x(new Date(item.pushedAt)) - uploaded(item));

    const row = rows.selectAll('g.row')
      .data(items, (item) => item.name)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'row').attr('role', 'listitem').attr('tabindex', 0);
        g.append('rect').attr('class', 'row__hit').attr('height', ROW);
        g.append('text').attr('class', 'row__label').attr('y', 16);
        g.append('rect').attr('class', 'row__early').attr('y', 23).attr('height', BAR).attr('rx', 4);
        g.append('rect').attr('class', 'row__bar').attr('y', 23).attr('height', BAR).attr('rx', 4);
        return g;
      })
      .order()
      .attr('transform', (_, i) => `translate(0, ${i * ROW})`)
      .attr('aria-label', describeItem);

    row.select('.row__hit').attr('width', width);
    row.select('.row__bar')
      .attr('x', uploaded)
      .attr('width', barWidth)
      .style('fill', (item) => colorOf(item.mainLanguage));
    row.select('.row__early')
      .attr('x', left)
      .attr('width', (item) => Math.max(0, uploaded(item) - left(item) - 2))
      .style('fill', (item) => colorOf(item.mainLanguage));

    // A long name that starts near the right edge is aligned to the edge instead.
    row.select('.row__label')
      .text((item) => item.name)
      .each(function (item) {
        const fits = left(item) + this.getComputedTextLength() * 1.08 < width;
        d3.select(this)
          .attr('text-anchor', fits ? 'start' : 'end')
          .attr('x', fits ? left(item) : width - 1);
      });

    tooltip.attach(row, describeItem);
  }

  new ResizeObserver(render).observe(container);

  return (next) => {
    items = next;
    render();
  };
}

export function createLanguageBars(container, tooltip) {
  const list = d3.select(container).append('ul').attr('class', 'bars');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const format = {
    bytes: formatBytes,
    repos: (count) => plural(count, 'Repo', 'Repos'),
  };

  return (repos, metric) => {
    const data = languageTotals(repos, metric);
    const max = d3.max(data, (d) => d.value) ?? 1;

    const items = list.selectAll('li')
      .data(data, (d) => d.language)
      .join((enter) => {
        const li = enter.append('li');
        li.append('span').attr('class', 'bars__name');
        li.append('span').attr('class', 'bars__value');
        li.append('span').attr('class', 'bars__track')
          .append('span').attr('class', 'bars__bar').style('width', '0%');
        return li;
      })
      .order();

    items.select('.bars__name').text((d) => d.language);
    items.select('.bars__value').text((d) => format[metric](d.value));
    items.select('.bars__bar')
      .style('background', (d) => colorOf(d.language))
      .transition()
      .duration(reducedMotion ? 0 : 350)
      .style('width', (d) => `${(d.value / max) * 100}%`);

    tooltip.attach(items, ({ language }) => {
      const names = repos.filter((repo) => language in repo.languages).map((repo) => repo.name);
      return `${language} in ${names.join(', ')}`;
    });
  };
}

export function createTooltip() {
  const box = d3.select(document.body).append('div').attr('class', 'tooltip').attr('hidden', true);

  function show(text, x, y) {
    box.text(text).attr('hidden', null);
    const { width, height } = box.node().getBoundingClientRect();
    const maxX = document.documentElement.clientWidth - width - 8;
    const above = y - height - 12;
    box
      .style('left', `${Math.max(8, Math.min(x + 12, maxX))}px`)
      .style('top', `${above < 8 ? y + 16 : above}px`);
  }

  const hide = () => box.attr('hidden', true);
  window.addEventListener('scroll', hide, { passive: true });

  return {
    attach(selection, text) {
      selection
        .on('pointerenter pointermove', (event, d) => show(text(d), event.clientX, event.clientY))
        .on('pointerleave blur', hide)
        .on('focus', (event, d) => {
          const { left, top } = event.currentTarget.getBoundingClientRect();
          show(text(d), left, top);
        });
    },
  };
}
