/**
 * Install: the two things the page's markup cannot do for its downloads.
 *
 * The links are the files of the releases the page was last pointed at, and hold without this file. Once the
 * visitor has ticked the box, this asks the release mirror which desktop release is the newest and points the
 * links at its files. Nothing is asked for before the tick. If the mirror cannot be asked, the links stay as
 * they are.
 *
 * And it receives a phone that scanned the second code off a computer's screen, which leads here as
 * `#obtainium`. The box was ticked on that computer, so here it is ticked for the visitor, and on Android
 * Obtainium is handed unimo at once. Where Obtainium is not on the phone, nothing happens, and the two steps
 * stand open on the screen.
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

const arrival = document.getElementById('obtainium');
if (location.hash === `#${arrival.id}`) {
  box.checked = true;
  arrival.scrollIntoView(); // again, now that the styles which lay this part out are in
  // only where Obtainium can be: elsewhere a browser answers an address it cannot open with an error of its own
  if (document.documentElement.dataset.os === 'android') location.href = section.querySelector('a.on-android').href;
}

box.addEventListener('change', onTick);
onTick(); // the box may have been ticked before this script arrived
