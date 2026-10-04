import { algorithms, shuffle } from './sorting.js';

const COUNT = 24;
const STEPS_PER_SECOND = 22;

// Runs the algorithm step by step.
export function initSorter(root) {
  const find = (name) => root.querySelector(`[data-sorter-${name}]`);
  const stage = find('stage');
  const select = find('algorithm');
  const toggle = find('toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let view = null;
  let values;
  let steps;
  let counts;
  let current;
  let timer = null;
  let pausedByScroll = false;

  function reset() {
    stop();
    values = shuffle(Array.from({ length: COUNT }, (_, i) => i + 1));
    steps = algorithms[select.value](values);
    counts = { compare: 0, swap: 0 };
    show();
  }

  function show(step = null, done = false) {
    current = [step, done];
    view?.show(values, step, done);
    find('comparisons').textContent = counts.compare;
    find('swaps').textContent = counts.swap;
  }

  function advance() {
    const { value: step, done } = steps.next();
    if (done) {
      stop();
      steps = null;
      show(null, true);
      return;
    }
    counts[step.type]++;
    show(step);
  }

  function start() {
    if (!steps) reset();
    timer = setInterval(advance, 1000 / STEPS_PER_SECOND);
    toggle.textContent = 'Pause';
    view?.setRunning(true);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    pausedByScroll = false;
    toggle.textContent = 'Start';
    view?.setRunning(false);
  }

  function useView(next) {
    view = next;
    view.show(values, ...current);
    view.setRunning(timer !== null);
  }

  toggle.addEventListener('click', () => (timer ? stop() : start()));

  for (const [element, event] of [[find('shuffle'), 'click'], [select, 'change']]) {
    element.addEventListener(event, () => {
      reset();
      if (!reducedMotion) start();
    });
  }

  // No need to keep sorting while nobody can see it.
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && timer) {
      stop();
      pausedByScroll = true;
    } else if (entry.isIntersecting && pausedByScroll) {
      start();
    }
  }).observe(stage);

  reset();
  useView(createFlatView(stage));
  if (!reducedMotion) start();
}

function createFlatView(stage) {
  const size = { width: 560, height: 300, gap: 4 };
  const slot = size.width / COUNT;
  const create = (name) => document.createElementNS('http://www.w3.org/2000/svg', name);

  const svg = create('svg');
  svg.setAttribute('class', 'sorter__plot');
  svg.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const bars = Array.from({ length: COUNT }, (_, i) => {
    const bar = create('rect');
    bar.setAttribute('class', 'sorter__bar');
    bar.setAttribute('x', i * slot + size.gap / 2);
    bar.setAttribute('width', slot - size.gap);
    svg.append(bar);
    return bar;
  });
  stage.append(svg);

  return {
    show(values, step, done) {
      bars.forEach((bar, i) => {
        const height = (values[i] / COUNT) * size.height;
        bar.setAttribute('y', size.height - height);
        bar.setAttribute('height', height);
        bar.classList.toggle('sorter__bar--active', Boolean(step) && (i === step.a || i === step.b));
        bar.classList.toggle('sorter__bar--done', done);
      });
    },
    setRunning() {},
  };
}
