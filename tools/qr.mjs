/**
 * Draws the QR codes of the install part into the page:
 *
 *   node tools/qr.mjs
 *
 * A code in the page is an `<svg class="qr" data-qr="…">`, and `data-qr` is the address it stands for. This
 * writes each one's drawing from its address: to change a code, change that address and run this.
 * `tools/check-install.mjs` draws them again and compares, so a code can never say anything but its address.
 *
 * The drawing is the page's own, and still a code any reader takes: the three corner marks are rings with
 * round corners, and every other module is a square with its corners taken off, a little smaller than its
 * place. That square is drawn once, as a marker, and the modules are the corners of a path that has neither
 * line nor filling: a module then costs its two numbers. Which modules are dark is the library's to say
 * (`qrcode-generator`: the error correction and the masking are not worth owning).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import qrcode from 'qrcode-generator';

/** How much of a code may be lost and still be read: M is a seventh, plenty for a code on a screen. */
const CORRECTION = 'M';
/** The clear ground a reader wants round a code, in modules. */
const QUIET = 4;
/** A corner mark is this many modules across. */
const MARK = 7;
/** A module's square inside its place: how far in from the place's edge, and how round its corners. */
const INSET = 0.04;
const ROUND = 0.25;

const CODE = /<svg class="qr" data-qr="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g;

/** A number as a path wants it: no more digits than are seen. */
const n = value => +value.toFixed(2);

/** A square with round corners, as a path: from (`x`, `y`), `side` across, the corners of radius `r`. */
function rounded(x, y, side, r) {
  const run = n(side - 2 * r);
  const turn = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${n(x + r)} ${y}h${run}${turn(r, r)}v${run}${turn(-r, r)}h${-run}${turn(-r, -r)}v${-run}${turn(r, -r)}z`;
}

/** A corner mark at (`x`, `y`): a ring, and a block in its middle. The path is filled by the even-odd rule. */
const mark = (x, y) => rounded(x, y, MARK, 2.2) + rounded(x + 1, y + 1, MARK - 2, 1.3) + rounded(x + 2, y + 2, MARK - 4, 0.9);

/** The code for `address`, as the element the page holds. */
export function code(address) {
  // the address is written into an attribute as it is, so it may hold nothing that ends one
  if (!/^https:\/\/[\w./#-]+$/.test(address)) throw new Error(`not an address a code is drawn for: ${address}`);
  const qr = qrcode(0, CORRECTION); // 0: the smallest code that holds the address
  qr.addData(address);
  qr.make();
  const size = qr.getModuleCount();
  const far = size - MARK;
  const inMark = (row, column) => (row < MARK && (column < MARK || column >= far)) || (row >= far && column < MARK);

  const modules = [];
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++)
      if (qr.isDark(row, column) && !inMark(row, column)) modules.push(`${column} ${row}`);

  // a marker is found by its name, which has to be the only one of its kind in the page
  const name = `qr-${address.replace(/^https:\/\//, '').replace(/\W+/g, '-').replace(/-$/, '')}`;
  const square = n(1 - 2 * INSET);
  const across = size + 2 * QUIET;
  return (
    `<svg class="qr" data-qr="${address}" viewBox="${-QUIET} ${-QUIET} ${across} ${across}" fill="currentColor" aria-hidden="true">` +
    `<marker id="${name}" markerWidth="1" markerHeight="1" markerUnits="userSpaceOnUse">` +
    `<rect x="${INSET}" y="${INSET}" width="${square}" height="${square}" rx="${ROUND}"/></marker>` +
    `<path fill-rule="evenodd" d="${mark(0, 0)}${mark(far, 0)}${mark(0, far)}"/>` +
    `<path fill="none" marker-start="url(#${name})" marker-mid="url(#${name})" marker-end="url(#${name})" d="M${modules.join(' ')}"/>` +
    `</svg>`
  );
}

/** `page` with every code in it drawn from its address. */
export const drawn = page => page.replace(CODE, (whole, address) => code(address));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = new URL('../index.html', import.meta.url);
  const page = readFileSync(path, 'utf8');
  writeFileSync(path, drawn(page));
  console.log(`codes drawn: ${(page.match(CODE) ?? []).length}`);
}
