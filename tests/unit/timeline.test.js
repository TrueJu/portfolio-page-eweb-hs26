import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { describeItem, timelineItems, toPrivateProject } from '../../js/timeline.js';

const repo = { name: 'net', mainLanguage: 'JavaScript', languages: { JavaScript: 9 }, createdAt: '2019-12-30', pushedAt: '2025-10-15' };
const app = toPrivateProject({ name: 'App', language: 'Dart', createdAt: '2018-03-01', pushedAt: '2018-03-20' });

test('an earlier start moves the repo forward but keeps the dates from GitHub', () => {
  const [first, second] = timelineItems([app, repo], { net: { date: '2017-01-01', label: 'um 2017' } });
  assert.equal(first.name, 'net');
  assert.equal(first.begin, '2017-01-01');
  assert.equal(first.createdAt, '2019-12-30');
  assert.equal(second.begin, '2018-03-01');
});

test('the description names the start, the time on GitHub and private projects', () => {
  const [net] = timelineItems([repo], { net: { date: '2017-01-01', label: 'um 2017' } });
  assert.match(describeItem(net), /^net, JavaScript: begonnen um 2017, auf GitHub Dez\.? 2019 bis Okt\.? 2025$/);
  const [item] = timelineItems([app], {});
  assert.match(describeItem(item), /^App, Dart: März 2018 \(nicht öffentlich\)$/);
});

test('the dates in timeline.json are in order', async () => {
  const { notPublic } = JSON.parse(await readFile(new URL('../../data/timeline.json', import.meta.url)));
  for (const { name, startedAt, createdAt, pushedAt } of notPublic) {
    assert.ok((startedAt ?? createdAt) <= createdAt && createdAt <= pushedAt, name);
    assert.ok(!Number.isNaN(Date.parse(createdAt)) && !Number.isNaN(Date.parse(pushedAt)), name);
  }
});
