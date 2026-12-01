// Checks what the install rows are pointed at (assets/release.js) against a manifest as the mirror writes it,
// and against manifests it must refuse; and that the page has a row for each system it names.
// node tools/check-install.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linksFrom } from '../assets/release.js';

const file = name => ({ signature: 'x', url: `https://signed-release.unimo.app/v0.0.21/${name}` });
const manifest = {
  version: '0.0.21',
  pub_date: '2026-11-26T14:14:45Z',
  platforms: {
    'linux-x86_64-appimage': file('unimo_0.0.21_amd64.AppImage'),
    'windows-x86_64': file('unimo_0.0.21_x64-setup.exe'),
    'darwin-aarch64': file('unimo.app.tar.gz'),
    'darwin-x86_64': file('unimo.app.tar.gz'),
  },
};

const links = linksFrom(manifest);
assert.deepEqual(links, {
  mac: 'https://code.nolog.cz/thinking.tools/unimo-desktop-app/releases/download/v0.0.21/unimo_0.0.21_universal.dmg',
  windows: 'https://signed-release.unimo.app/v0.0.21/unimo_0.0.21_x64-setup.exe',
  linux: 'https://signed-release.unimo.app/v0.0.21/unimo_0.0.21_amd64.AppImage',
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
for (const [what, bad] of Object.entries(refused)) assert.throws(() => linksFrom(bad), Error, what);

// install.js looks a row up by the system's name: each must be in the page's list, once
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const list = page.slice(page.indexOf('<div class="install-rows">'), page.indexOf('class="launcher-pills install-stores"'));
for (const os of Object.keys(links)) {
  assert.equal(list.split(`<a class="result" data-os="${os}"`).length - 1, 1, `one row for ${os}`);
}

console.log('install rows: ok');
