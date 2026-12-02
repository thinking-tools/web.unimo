/**
 * Points the page's downloads at the newest releases:
 *
 *   node tools/release.mjs
 *
 * A download in `index.html` is a link marked with the file it leads to (`data-file`). This rewrites where each
 * leads, and touches nothing else. The desktop files are those of the release the mirror names as the newest:
 * its manifest is read as the page itself reads it once a visitor has ticked the box (`assets/release.js`). The
 * Android file is the newest release's on the forge, which has to be asked itself: the mirror keeps no Android
 * releases, so the page cannot find that one out and has it from here alone.
 *
 * Run it before the site is published, and `node tools/check-install.mjs` after it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { MANIFEST, releaseFrom } from '../assets/release.js';

const ANDROID = 'https://code.nolog.cz/api/v1/repos/thinking.tools/android-unimo-app/releases/latest';
/** The Android release's one file, as its release workflow names it. */
const APK = /^https:\/\/code\.nolog\.cz\/thinking\.tools\/android-unimo-app\/releases\/download\/(v\d+\.\d+\.\d+)\/unimo-\1\.apk$/;

async function asked(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

const { version, files } = releaseFrom(await asked(MANIFEST));
const android = await asked(ANDROID);
const apk = android.assets?.map(asset => asset.browser_download_url).find(url => APK.test(url));
if (!apk) throw new Error(`the newest Android release (${android.tag_name}) has no file named as the page expects`);

const path = new URL('../index.html', import.meta.url);
let page = readFileSync(path, 'utf8');
for (const [file, url] of Object.entries({ ...files, apk })) {
  const links = new RegExp(`(<a\\b[^>]*\\bdata-file="${file}"[^>]*\\bhref=")[^"]*`, 'g');
  if (!page.match(links)) throw new Error(`the page has no link marked data-file="${file}"`);
  page = page.replace(links, (whole, before) => before + url);
}
writeFileSync(path, page);
console.log(`downloads: desktop ${version}, Android ${android.tag_name.slice(1)}`);
