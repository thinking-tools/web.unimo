/**
 * Install: the rows of the bar's list lead to the newest release's page, which is what the markup has and what
 * holds without this file. Once the visitor has ticked the box, this asks the release mirror which files are
 * the newest and points the rows of the desktop systems straight at them. Nothing is asked for before the
 * tick. If the mirror cannot be asked, the rows keep the pages they had.
 */
import { MANIFEST, linksFrom } from './release.js';

const section = document.getElementById('install');
const box = document.getElementById('install-beta');

async function aimRows() {
  const response = await fetch(MANIFEST);
  if (!response.ok) throw new Error(`latest.json: ${response.status}`);
  const files = linksFrom(await response.json());
  for (const [os, url] of Object.entries(files)) section.querySelector(`a[data-os="${os}"]`).href = url;
}

let asking; // the mirror is asked once; a question that failed may be put again at the next tick

function onTick() {
  if (!box.checked || asking) return;
  asking = aimRows().catch(error => {
    asking = undefined;
    console.warn('[unimo] the mirror did not say: the rows keep the release pages.', error);
  });
}

box.addEventListener('change', onTick);
onTick(); // the box may have been ticked before this script arrived
