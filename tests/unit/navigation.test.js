import assert from 'node:assert/strict';
import test from 'node:test';
import { currentSection } from '../../js/navigation.js';

const at = (...tops) => tops.map((top, i) => ({ id: ['projekte', 'github', 'kontakt'][i], top }));

test('no section is current while the intro is on screen', () => {
  assert.equal(currentSection(at(800, 3000, 5000), 300, false), null);
});

test('the last section above the line is current', () => {
  assert.equal(currentSection(at(300, 2500, 4500), 300, false), 'projekte');
  assert.equal(currentSection(at(-2000, 80, 2000), 300, false), 'github');
});

test('at the end of the page the last section is current, even if it is short', () => {
  assert.equal(currentSection(at(-4000, -1500, 500), 300, true), 'kontakt');
});
