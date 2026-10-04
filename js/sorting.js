// Each algorithm is a generator over indexes. It yields one step at a time,
// so the animation decides about the speed and the algorithm stays testable.

function* bubble(values) {
  for (let end = values.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      yield { type: 'compare', a: i, b: i + 1 };
      if (values[i] > values[i + 1]) {
        swap(values, i, i + 1);
        swapped = true;
        yield { type: 'swap', a: i, b: i + 1 };
      }
    }
    if (!swapped) return;
  }
}

function* insertion(values) {
  for (let i = 1; i < values.length; i++) {
    for (let j = i; j > 0; j--) {
      yield { type: 'compare', a: j - 1, b: j };
      if (values[j - 1] <= values[j]) break;
      swap(values, j - 1, j);
      yield { type: 'swap', a: j - 1, b: j };
    }
  }
}

function* quick(values, low = 0, high = values.length - 1) {
  if (low >= high) return;

  const pivot = values[high];
  let border = low;
  for (let i = low; i < high; i++) {
    yield { type: 'compare', a: i, b: high };
    if (values[i] < pivot) {
      if (i !== border) {
        swap(values, i, border);
        yield { type: 'swap', a: i, b: border };
      }
      border++;
    }
  }
  if (border !== high) {
    swap(values, border, high);
    yield { type: 'swap', a: border, b: high };
  }

  yield* quick(values, low, border - 1);
  yield* quick(values, border + 1, high);
}

function swap(values, a, b) {
  [values[a], values[b]] = [values[b], values[a]];
}

export function shuffle(values, random = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    swap(result, i, Math.floor(random() * (i + 1)));
  }
  return result;
}

export const algorithms = { bubble, insertion, quick };
