import assert from 'node:assert/strict';
import test from 'node:test';
import { algorithms, shuffle } from '../../js/sorting.js';

const inputs = {
  empty: [],
  single: [1],
  sorted: [1, 2, 3, 4, 5],
  reversed: [5, 4, 3, 2, 1],
  duplicates: [3, 1, 3, 2, 1, 3],
  random: shuffle(Array.from({ length: 60 }, (_, i) => i)),
};

for (const [name, run] of Object.entries(algorithms)) {
  for (const [label, input] of Object.entries(inputs)) {
    test(`${name} sorts: ${label}`, () => {
      const values = [...input];
      for (const step of run(values)) assert.ok(step.a < values.length && step.b < values.length);
      assert.deepEqual(values, [...input].sort((a, b) => a - b));
    });
  }
}

test('bubble sort stops after one pass if nothing was swapped', () => {
  assert.equal([...algorithms.bubble([1, 2, 3, 4, 5])].length, 4);
});

test('shuffle keeps all values and does not change the input', () => {
  const input = [1, 2, 3, 4];
  assert.deepEqual(shuffle(input).sort(), input);
  assert.deepEqual(input, [1, 2, 3, 4]);
});
