// Checks the install part.
// - What reads the mirror's manifest (assets/release.js): against a manifest as the mirror writes it, and against
//   manifests it must refuse.
// - The page's links: each file is linked as often as the page shows it, a system's button and its row lead to
//   that system's file, and the desktop files are those of one release (tools/release.mjs writes them).
// - The codes: each is the drawing of its address (tools/qr.mjs), and that address is where its step leads.
// bun tools/check-install.mjs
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
    exe: `${forge}/unimo_0.0.21_x64-setup.exe`,
    appimage: `${forge}/unimo_0.0.21_amd64.AppImage`,
    deb: `${forge}/unimo_0.0.21_amd64.deb`,
    rpm: `${forge}/unimo-0.0.21-1.x86_64.rpm`,
  },
});

// only a version that is one gets into an address
const refused = {
  'nothing at all': undefined,
  'no version': { ...manifest, version: undefined },
  'a version that is a path': { ...manifest, version: '0.0.21/../../x' },
  'a version that ends an attribute': { ...manifest, version: '0.0.21"><script>' },
};
for (const [what, bad] of Object.entries(refused)) assert.throws(() => releaseFrom(bad), Error, what);

/* ── the page's links ─────────────────────────────────── */

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const install = page.slice(page.indexOf('<section class="install"'), page.indexOf('<section class="made"'));
const links = [...install.matchAll(/<a\b[^>]*\bdata-file="(\w+)"[^>]*\bhref="([^"]*)"/g)];
const linksTo = file => links.filter(([, marked]) => marked === file).map(([, , href]) => href);

// How often the page links each file: a system's own file is its button and a row of the list. install.js and
// tools/release.mjs find a desktop link by this mark, so each has to be there.
const LINKED = { dmg: 2, exe: 2, appimage: 2, deb: 1, rpm: 1, apk: 1 };
assert.equal(links.length, Object.values(LINKED).reduce((sum, count) => sum + count), 'no link is marked with a file unknown here');
for (const [file, count] of Object.entries(LINKED)) assert.equal(linksTo(file).length, count, `${file}: linked ${count} times`);

// the desktop files are those of one release, which the disk image's address names
const version = linksTo('dmg')[0].match(/\/v(\d+\.\d+\.\d+)\//)?.[1];
for (const [file, url] of Object.entries(releaseFrom({ version }).files)) {
  assert.deepEqual([...new Set(linksTo(file))], [url], `${file}: the file of release ${version}`);
}
// the Android file is not named: the forge sends this address on to its newest release, so the link never ages
assert.deepEqual(linksTo('apk'), ['https://code.nolog.cz/thinking.tools/android-unimo-app/releases/latest']);

// a system's button leads to that system's file, and so does its row of the list, which is hidden where the
// button stands
for (const [system, file] of Object.entries({ mac: 'dmg', windows: 'exe', linux: 'appimage' })) {
  assert.ok(install.includes(`<a class="download" data-for="${system}" data-file="${file}"`), `the ${system} button is the ${file}`);
  assert.ok(install.includes(`<li data-for="${system}"><a data-file="${file}"`), `the ${system} row is the ${file}`);
}

/* ── the codes ────────────────────────────────────────── */

assert.equal(drawn(page), page, 'a code is not the drawing of its address: run bun tools/qr.mjs');

// The first code is where the first step's link leads. The second leads to this part of this page, at the
// address the page gives as its own.
const site = page.match(/<link rel="canonical" href="([^"]*)">/)[1];
const getObtainium = install.match(/<a href="([^"]*)"[^>]*data-i18n="install\.get\.k"/)[1];
const codes = [...install.matchAll(/<svg class="qr" data-qr="([^"]*)"/g)].map(([, address]) => address);
assert.deepEqual(codes, [getObtainium, `${site}#install`]);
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
