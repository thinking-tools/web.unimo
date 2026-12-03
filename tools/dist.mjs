/**
 * Builds the site: writes what a web server has to serve, and nothing else, into `dist/`.
 *
 *   bun run build      (which builds the policies' page, then runs: node tools/dist.mjs)
 *
 * It starts at the page and follows the names: every file the page names is published, and every file those
 * name. So a file nothing leads to (the page before the rebuild has some) stays behind. The policies' three
 * files are published besides (POLICIES below).
 *
 * On the way each file is made small: scripts and styles by esbuild, the language files by writing them without
 * their spaces, and the page by taking out its comments and making its own styles and script small. The
 * whitespace between the page's tags stays: parts of the page draw with it (`white-space: pre`), and compressed
 * it weighs next to nothing.
 *
 * A file under `assets/` is published under a name that carries a hash of what is in it (`bar.1a2b3c4d.js`), and
 * every mention of it is rewritten to that name. A server can then tell browsers to keep those files for good: a
 * file that changes gets a new name. The names a file mentions are part of what is in it, so a change in one
 * file renames every file that leads to it. A folder whose files are named only while the page runs (the
 * languages, by their code) carries the hash itself, over all its files (`lang.1a2b3c4d/cs.json`). What stands
 * at the site's root keeps its name: the page, and the icons, which are asked for by those names.
 *
 * The build fails, and leaves `dist/` as it was, if a file is named that is not there, if hashed files name each
 * other in a circle, if esbuild warns about a script or a sheet, or if what would be published still names a file
 * in a way the build does not read, from the site's root for one. README, "Publishing".
 */
import { formatMessagesSync, transformSync } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../', import.meta.url));
const out = join(site, 'dist');
const PAGE = 'index.html';
/**
 * The policies: their page, which the build of the `policies/` submodule writes, and the two addresses the apps
 * open, each of which sends its reader on to that page. Published whether or not the page names them.
 */
const POLICIES = ['policies/index.html', 'privacy/index.html', 'terms/index.html'];
/** What is published under here carries a hash in its name. */
const HASHED = 'assets/';

/* ── making a file small ──────────────────────────────── */

/**
 * A text made small by esbuild. What esbuild warns about fails the build too: a sheet it cannot read it mends in
 * its own way, which need not be a browser's, and a warning that scrolls past is one nobody reads.
 */
function minified(text, path, options) {
  const { code, warnings } = transformSync(text, { ...options, minify: true, sourcefile: path });
  if (warnings.length) throw new Error(formatMessagesSync(warnings, { kind: 'warning' }).join(''));
  return code;
}

/** `format` says a script is a module, whose own names may be shortened; without it they are a page's to see. */
const script = (text, path, format) => minified(text, path, { loader: 'js', format, charset: 'utf8' });
const sheet = (text, path) => minified(text, path, { loader: 'css' });
const data = text => JSON.stringify(JSON.parse(text));

/**
 * The page: its comments go, and the sheet and the script written into it are made small like any other. One
 * pass, so that what looks like a comment inside a script, or like a script inside a comment, is neither. A
 * sheet or a script that says more about itself (`media`, `type`) and a text field are stepped over as they are.
 */
const BLOCK = /<(style|script|textarea)\b([^>]*)>([\s\S]*?)<\/\1>|<!--[\s\S]*?-->/g;
const page = (text, path) =>
  text.replace(BLOCK, (whole, tag, said, inner, at) => {
    if (!tag) return '';
    if (said.trim() || tag === 'textarea') return whole;
    const above = '\n'.repeat(text.slice(0, at).split('\n').length - 1); // esbuild then counts lines as the page does
    const small = tag === 'style' ? sheet : script;
    return `<${tag}>${small(above + inner, path)}</${tag}>`;
  });

/**
 * By the kind of file: how its text is made small. A file of any other kind is published as it is. Every script
 * file of the site is a module; the one script that is not is written into the page.
 */
const SMALL = {
  '.html': page,
  '.css': sheet,
  '.js': (text, path) => script(text, path, 'esm'),
  '.json': data,
  '.webmanifest': data,
};

/* ── the names files call each other by ───────────────── */

// A name stands in quotes or in a sheet's `url(…)`, and starts beside the file that names it ("./…"): the site
// then runs from a folder as well as from the root of a domain, and GitHub's pages serve it from a folder. Only
// a name that has to be whole stands behind the site's own address: the picture a shared link shows, in the
// page's head. One that ends in a slash, or runs on into a part the script fills in while the page runs, is a
// folder's.
// shortcut: a name with nothing in front of it ("x.png" in a sheet's url, new URL('x.json', import.meta.url)) is
// read only by the last check below, which refuses it; teach NAME that form when a file is first named so.
const NAME = /(?<=["'`(])(https:\/\/unimo\.app\/|\.\/)([\w./-]+?)(\.\w+(?=["'`)])|\/(?=["'`]|\$\{))/g;

/** A file's or a folder's path in the site → the path it is published at; undefined while it is in the making. */
const published = new Map();
/** A published path → what is in the file. */
const written = new Map();

const hash = (...parts) =>
  parts
    .reduce((sum, part) => sum.update(part), createHash('sha256'))
    .digest('hex')
    .slice(0, 8);

/** What is published of the file at `path`: made small, and naming other files by their published names. */
function made(path) {
  const content = readFileSync(join(site, path));
  const small = SMALL[extname(path)];
  if (!small) return content;
  const here = posix.dirname(path);
  return small(content.toString(), path).replace(NAME, (whole, root, rest, end) => {
    const named = root === './' ? posix.join(here, rest + end) : rest + end;
    if (!existsSync(join(site, named))) throw new Error(`${path} names ${named}, which is not there`);
    const now = publish(named);
    return root === './' ? `./${posix.relative(here, now)}${end === '/' ? '/' : ''}` : root + now;
  });
}

function publishFile(path) {
  const content = made(path);
  const name = path.startsWith(HASHED) ? path.replace(/(?=\.\w+$)/, `.${hash(content)}`) : path;
  written.set(name, content);
  return name;
}

function publishFolder(path) {
  const files = readdirSync(join(site, path))
    .filter(name => !name.startsWith('.')) // what a Mac leaves behind
    .sort()
    .map(name => [name, made(path + name)]);
  const folder = `${path.slice(0, -1)}.${hash(...files.flat())}/`;
  for (const [name, content] of files) written.set(folder + name, content);
  return folder;
}

function publish(path) {
  if (!published.has(path)) {
    // a name that carries no hash is known before the file is made, so files may name each other through it
    published.set(path, path.startsWith(HASHED) ? undefined : path);
    published.set(path, path.endsWith('/') ? publishFolder(path) : publishFile(path));
  }
  const name = published.get(path);
  // its name would have to carry a hash of itself
  if (!name) throw new Error(`${path} is named by a file that it names itself, directly or by way of others`);
  return name;
}

for (const path of [PAGE, ...POLICIES]) publish(path);

// What is published may name only what is published. NAME reads a name by how it is written. One written another
// way (two addresses in one `srcset`, no quotes, a name put together from parts while the page runs) was neither
// followed nor rewritten, and would send a browser for a file that is not there. So in the text of what is
// published, a published name has to begin wherever it says "assets/" and wherever a string starts with "./";
// no string may start at the site's root ("/x…"), which is somewhere else once the site is served from a
// folder; and no file under `assets/` may be there by the plain name it has in the site, unless in an address
// elsewhere ("//host/…/").
const names = [...new Set([...published.values(), ...written.keys()])];
const plain = readdirSync(join(site, HASHED), { recursive: true })
  .map(path => basename(path))
  // not a folder, not what a Mac leaves behind, and not a name a file at the root has too
  .filter(name => /^[^.].*\.\w+$/.test(name) && !written.has(name))
  .map(name => [
    name,
    new RegExp(`(?<![\\w.-])(?<!//[^\\s"'\`()<>]*)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.-])`),
  ]);
const lost = [];
for (const [file, content] of written) {
  if (!(extname(file) in SMALL)) continue;
  const here = posix.dirname(file);
  const beside = names.map(name => `./${posix.relative(here, name)}${name.endsWith('/') ? '/' : ''}`);
  const mayBegin = { './': beside, '/': [] }; // by how a name starts: what may begin there
  // a name begins after a quote or a sheet's `url(`: after a bare bracket a script has its patterns (`(/x/`)
  const starts = [...content.matchAll(/assets\/|(?<=["'`]|url\()\.?\/(?=\w)/g)];
  // in the page, the root alone is a name too, where a link leads to it ("/", "/#install")
  if (extname(file) === '.html') starts.push(...content.matchAll(/(?<=\b(?:href|src)=["'])\/(?=["'#?])/g));
  for (const { 0: start, index } of starts)
    if (!(mayBegin[start] ?? names).some(name => content.startsWith(name, index)))
      lost.push(`${file}: ${content.slice(index, index + 48)}`);
  for (const [name, onItsOwn] of plain) if (onItsOwn.test(content)) lost.push(`${file}: ${name}`);
}
if (lost.length) throw new Error(`named in a way the build does not read:\n  ${lost.join('\n  ')}`);

rmSync(out, { recursive: true, force: true });
let size = 0;
for (const [name, content] of written) {
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), content);
  size += Buffer.byteLength(content);
}
console.log(`dist/: ${written.size} files, ${(size / 1024).toFixed(0)} kB`);
