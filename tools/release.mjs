/**
 * Points the page's downloads at the newest releases:
 *
 *   node tools/release.mjs
 *
 * A download in `index.html` is a link marked with the file it leads to (`data-file`). This rewrites where each
 * leads, and touches nothing else. The desktop files are those of the release the mirror names as the newest:
 * its manifest is read as the page itself reads it once a visitor has ticked the box (`assets/release.js`). The
 * Android link is left alone: it leads to the forge's `releases/latest`, which is the newest release's page
 * whenever it is followed.
 *
 * Run it before the site is published, and `node tools/check-install.mjs` after it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { MANIFEST, releaseFrom } from '../assets/release.js';

async function asked(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

const { version, files } = releaseFrom(await asked(MANIFEST));

const path = new URL('../index.html', import.meta.url);
let page = readFileSync(path, 'utf8');
for (const [file, url] of Object.entries(files)) {
  const links = new RegExp(`(<a\\b[^>]*\\bdata-file="${file}"[^>]*\\bhref=")[^"]*`, 'g');
  if (!page.match(links)) throw new Error(`the page has no link marked data-file="${file}"`);
  page = page.replace(links, (whole, before) => before + url);
}
writeFileSync(path, page);
console.log(`downloads: desktop ${version}`);
