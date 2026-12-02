// Checks the install part.
// - What reads the mirror's manifest (assets/release.js): against a manifest as the mirror writes it, and against
//   manifests it must refuse.
// - The page's links: each file is linked as often as the page shows it, every link to a file leads to the same
//   place, and the desktop files are all of one release (tools/release.mjs writes them).
// - The codes: each is the drawing of its address (tools/qr.mjs), and that address is where its step leads.
// node tools/check-install.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseFrom } from '../assets/release.js';
import { drawn } from './qr.mjs';

/* ── the manifest ─────────────────────────────────────── */

const mirrored = name => ({ signature: 'x', url: `https://signed-release.unimo.app/v0.0.21/${name}` });
const manifest = {
  version: '0.0.21',
  pub_date: '2026-11-26T14:14:45Z',
  platforms: {
    'linux-x86_64-appimage': mirrored('unimo_0.0.21_amd64.AppImage'),
    'windows-x86_64': mirrored('unimo_0.0.21_x64-setup.exe'),
    'darwin-aarch64': mirrored('unimo.app.tar.gz'),
    'darwin-x86_64': mirrored('unimo.app.tar.gz'),
  },
};

const forge = 'https://code.nolog.cz/thinking.tools/unimo-desktop-app/releases/download/v0.0.21';
assert.deepEqual(releaseFrom(manifest), {
  version: '0.0.21',
  files: {
    dmg: `${forge}/unimo_0.0.21_universal.dmg`,
    exe: 'https://signed-release.unimo.app/v0.0.21/unimo_0.0.21_x64-setup.exe',
    appimage: 'https://signed-release.unimo.app/v0.0.21/unimo_0.0.21_amd64.AppImage',
    deb: `${forge}/unimo_0.0.21_amd64.deb`,
    rpm: `${forge}/unimo-0.0.21-1.x86_64.rpm`,
  },
});

const refused = {
  'nothing at all': undefined,
  'no version': { ...manifest, version: undefined },
  'a version that is a path': { ...manifest, version: '0.0.21/../../x' },
  'a file kept elsewhere': {
    ...manifest,
    platforms: { ...manifest.platforms, 'windows-x86_64': { url: 'https://example.com/unimo-setup.exe' } },
  },
  'a host that only begins like the mirror': {
    ...manifest,
    platforms: { ...manifest.platforms, 'windows-x86_64': { url: 'https://signed-release.unimo.app.example.com/x.exe' } },
  },
  'a system left out': { ...manifest, platforms: { 'windows-x86_64': manifest.platforms['windows-x86_64'] } },
  'a script for an address': {
    ...manifest,
    platforms: { ...manifest.platforms, 'linux-x86_64-appimage': { url: 'javascript:alert(1)' } },
  },
};
for (const [what, bad] of Object.entries(refused)) assert.throws(() => releaseFrom(bad), Error, what);

/* ── the page's links ─────────────────────────────────── */

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const install = page.slice(page.indexOf('<section class="install"'), page.indexOf('<section class="made"'));
const links = [...install.matchAll(/<a\b[^>]*\bdata-file="(\w+)"[^>]*\bhref="([^"]*)"/g)];
const linksTo = file => links.filter(([, marked]) => marked === file).map(([, , href]) => href);

// A file: how often the page links it (a system's own file is its button and a row of the list), and how its
// name ends. install.js and tools/release.mjs find a link by this mark, so each has to be there.
const FILES = {
  dmg: [2, '.dmg'],
  exe: [2, '.exe'],
  appimage: [2, '.AppImage'],
  deb: [1, '.deb'],
  rpm: [1, '.rpm'],
  apk: [1, '.apk'],
};
const KEPT_AT = /^https:\/\/(signed-release\.unimo\.app|code\.nolog\.cz\/thinking\.tools)\//;
assert.equal(links.length, Object.values(FILES).reduce((sum, [count]) => sum + count, 0), 'no link is marked with a file unknown here');
for (const [file, [count, ending]] of Object.entries(FILES)) {
  const hrefs = linksTo(file);
  assert.equal(hrefs.length, count, `${file}: linked ${hrefs.length} times, not ${count}`);
  assert.equal(new Set(hrefs).size, 1, `${file}: its links lead to different places`);
  assert.match(hrefs[0], KEPT_AT, `${file}: kept on the mirror or on the forge`);
  assert.ok(hrefs[0].endsWith(ending), `${file}: a file that ends in ${ending}, not a page`);
}
const releases = new Set(Object.keys(releaseFrom(manifest).files).map(file => linksTo(file)[0].match(/\/v(\d+\.\d+\.\d+)\//)?.[1]));
assert.equal(releases.size, 1, `the desktop files are of one release, not of ${[...releases]}`);

/* ── the codes ────────────────────────────────────────── */

assert.equal(drawn(page), page, 'a code is not the drawing of its address: run node tools/qr.mjs');

// The first code is where the first step's link leads. The second leads to this page, under the name by which
// install.js receives a phone: an element of that name has to be there for a phone without scripts to land on.
const site = page.match(/<link rel="canonical" href="([^"]*)">/)[1];
const getObtainium = install.match(/<a href="([^"]*)"[^>]*data-i18n="install\.get\.k"/)[1];
const codes = [...install.matchAll(/<svg class="qr" data-qr="([^"]*)"/g)].map(([, address]) => address);
assert.deepEqual(codes, [getObtainium, `${site}#obtainium`]);
assert.ok(install.includes('<div id="obtainium"></div>'), 'the place the second code leads to');
// under a code stands its address, as a visitor would type it
for (const address of codes) {
  const typed = address.replace(/^https:\/\//, '').replace(/\/$/, '');
  assert.ok(install.includes(`>${typed}</code>`), `under its code: ${typed}`);
}

// what the second step hands Obtainium: the app as Obtainium keeps one (README, "Install")
const handed = install.match(/href="obtainium:\/\/app\/([^"]*)"/)[1];
assert.deepEqual(JSON.parse(decodeURIComponent(handed)), {
  id: 'app.unimo.android',
  url: 'https://code.nolog.cz/thinking.tools/android-unimo-app',
  author: 'thinking.tools',
  name: 'unimo',
  additionalSettings: '{}',
  overrideSource: 'Codeberg',
});

console.log('install: ok');
