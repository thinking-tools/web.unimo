/**
 * Install: keeps the page's downloads at the newest desktop release.
 *
 * The links are the files of the releases the page was last pointed at, and hold without this file. Once the
 * visitor has ticked the box, this asks the release mirror which desktop release is the newest and points the
 * links at its files. Nothing is asked for before the tick. If the mirror cannot be asked, the links stay as
 * they are.
 */
import { MANIFEST, releaseFrom } from './release.js';

const section = document.getElementById('install');
const box = document.getElementById('install-beta');

async function aimLinks() {
  const response = await fetch(MANIFEST);
  if (!response.ok) throw new Error(`latest.json: ${response.status}`);
  const { files } = releaseFrom(await response.json());
  for (const [file, url] of Object.entries(files)) {
    for (const link of section.querySelectorAll(`a[data-file="${file}"]`)) link.href = url;
  }
}

let asking; // the mirror is asked once; a question that failed may be put again at the next tick

function onTick() {
  if (!box.checked || asking) return;
  asking = aimLinks().catch(error => {
    asking = undefined;
    console.warn('[unimo] the mirror did not say: the links keep the release they had.', error);
  });
}

box.addEventListener('change', onTick);
onTick(); // the box may have been ticked before this script arrived
