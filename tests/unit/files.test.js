import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const files = new Set(await readdir(root, { recursive: true }));
const SITE = 'https://trueju.github.io/portfolio-page-eweb-hs26/';

// GitHub Pages tells upper and lower case apart. It serves the page below the name of the
// repository, so all paths are relative.
test('every local file that the pages use exists', async () => {
  for (const page of ['index.html', '404.html']) {
    const html = await readFile(new URL(page, root), 'utf8');
    const paths = [...html.replace(/<base [^>]+>/, '').matchAll(/(?:src|href)="([^"#]+)"/g)].map(([, path]) => path)
      .filter((path) => !/^(https?|mailto):/.test(path) && path !== './');
    assert.ok(paths.length > 0, page);
    for (const path of paths) {
      assert.ok(files.has(path), `${page}: ${path}`);
    }
  }
});

test('the 404 page finds its files at any depth', async () => {
  const html = await readFile(new URL('404.html', root), 'utf8');
  const base = html.match(/<base href="([^"]+)">/)?.[1];
  assert.equal(base, new URL(SITE).pathname);
  assert.ok(html.indexOf('<base ') < html.indexOf('<link '), 'base has to come before the first link');
});

test('the preview image for shared links has a full address and exists', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image?.startsWith(SITE), image);
  assert.ok(files.has(image.slice(SITE.length)), image);
});

test('every project with an image has the file for it', async () => {
  const projects = JSON.parse(await readFile(new URL('data/projects.json', root)));
  for (const { repo, image } of projects) {
    if (image) assert.ok(files.has(`img/projects/${repo}.webp`), repo);
  }
});
