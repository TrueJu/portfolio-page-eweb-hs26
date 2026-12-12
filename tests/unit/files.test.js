import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const files = new Set(await readdir(root, { recursive: true }));

// GitHub Pages tells upper and lower case apart. It serves the page below the name of the
// repository, so all paths are relative.
test('every local file that the pages use exists', async () => {
  for (const page of ['index.html', '404.html']) {
    const html = await readFile(new URL(page, root), 'utf8');
    const paths = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(([, path]) => path)
      .filter((path) => !/^(https?|mailto):/.test(path) && path !== './');
    assert.ok(paths.length > 0, page);
    for (const path of paths) {
      assert.ok(files.has(path), `${page}: ${path}`);
    }
  }
});

test('every project with an image has the file for it', async () => {
  const projects = JSON.parse(await readFile(new URL('data/projects.json', root)));
  for (const { repo, image } of projects) {
    if (image) assert.ok(files.has(`img/projects/${repo}.webp`), repo);
  }
});
