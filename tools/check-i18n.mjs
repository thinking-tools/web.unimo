#!/usr/bin/env bun
/**
 * Checks that `tools/en.json` matches `index.html`, every language file in `assets/lang/` has the expected keys,
 * non-empty values, and safe HTML matching English, and that the language picker, the list in the page's head,
 * and `assets/lang/` all name the same languages.
 *
 *   bun tools/check-i18n.mjs                  # strict (used on main and statichost.eu)
 *   bun tools/check-i18n.mjs --allow-missing  # warn on missing keys (used on dev previews while translating)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { SOURCE_FILE, extractEnglish, formatDict } from './extract-i18n.mjs';

const LANG_DIR = 'assets/lang';
const VOID_TAGS = new Set(['br', 'wbr', 'img', 'hr']);
const TAG_RE = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTR_RE = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const SAFE_HREF = /^(https:\/\/|#|\.\/|\/(?!\/))/;

const allowMissing = process.argv.includes('--allow-missing');
const html = readFileSync('index.html', 'utf8');
const english = extractEnglish(html);
const wanted = Object.keys(english);
const wantedSet = new Set(wanted);

function parseMarkup(value) {
  const counts = new Map();
  const attrsByTag = new Map();
  const hrefs = [];
  const useHrefs = [];
  const stack = [];
  const errors = [];

  if (value.replace(TAG_RE, '').includes('<')) {
    errors.push('unescaped or unclosed "<"');
  }

  for (const m of value.matchAll(TAG_RE)) {
    const full = m[0];
    const isClose = full.startsWith('</');
    const tag = m[1].toLowerCase();
    const selfClose = m[3] === '/' || VOID_TAGS.has(tag);

    if (!isClose) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      if (!attrsByTag.has(tag)) attrsByTag.set(tag, new Set());
      const tagAttrs = attrsByTag.get(tag);
      for (const am of m[2].matchAll(ATTR_RE)) {
        const name = am[1].toLowerCase();
        const val = am[2] ?? am[3] ?? am[4] ?? '';
        if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
          errors.push(`forbidden attribute "${name}" on <${tag}>`);
        }
        tagAttrs.add(name);
        if (name === 'href' || name === 'xlink:href') {
          hrefs.push(val);
          if (tag === 'use') useHrefs.push(val);
        }
      }
      if (!selfClose) stack.push(tag);
    } else {
      if (stack.at(-1) !== tag) {
        errors.push(`unbalanced </${tag}>`);
      } else {
        stack.pop();
      }
    }
  }
  if (stack.length) errors.push(`unclosed <${stack.join('>, <')}>`);
  return { counts, attrsByTag, hrefs, useHrefs, errors };
}

function checkHtmlParity(key, enValue, trValue) {
  const en = parseMarkup(enValue);
  const tr = parseMarkup(trValue);
  const issues = [...tr.errors];

  const allTags = new Set([...en.counts.keys(), ...tr.counts.keys()]);
  for (const tag of allTags) {
    const expected = en.counts.get(tag) ?? 0;
    const actual = tr.counts.get(tag) ?? 0;
    if (actual !== expected) issues.push(`<${tag}> count ${actual} != ${expected}`);
  }
  for (const [tag, trAttrs] of tr.attrsByTag) {
    const allowed = en.attrsByTag.get(tag) ?? new Set();
    for (const attr of trAttrs) {
      if (!allowed.has(attr)) issues.push(`unexpected attribute "${attr}" on <${tag}>`);
    }
  }
  for (const href of tr.hrefs) {
    if (!SAFE_HREF.test(href.trim())) issues.push(`unsafe href "${href}"`);
  }
  if ([...tr.useHrefs].sort().join('\0') !== [...en.useHrefs].sort().join('\0')) {
    issues.push(`<use> href differs from English`);
  }
  return issues.length ? `${key} (${issues.join('; ')})` : null;
}

let problems = 0;

if (!existsSync(SOURCE_FILE)) {
  problems++;
  console.log(`${SOURCE_FILE}: missing — run: bun run i18n:extract`);
} else if (readFileSync(SOURCE_FILE, 'utf8') !== formatDict(english)) {
  problems++;
  console.log(`${SOURCE_FILE}: out of date with index.html — run: bun run i18n:extract`);
} else {
  console.log(`${SOURCE_FILE}: ${wanted.length} keys (matches index.html)`);
}

// English is the page itself, so the picker offers one language more than there are files
const picker = html.match(/<select id="lang"[\s\S]*?<\/select>/)[0];
const offered = [...picker.matchAll(/<option value="([^"]+)"/g)].map(([, code]) => code).filter(code => code !== 'en');
const files = readdirSync(LANG_DIR)
  .filter(name => name.endsWith('.json'))
  .map(name => name.slice(0, -'.json'.length))
  .sort();

// the script in the page's head sends for a visitor's language before the picker exists, from a list of its own
const [, listed] = html.match(/var translated = \[([^\]]*)\]/) ?? [];
const sentFor = [...(listed ?? '').matchAll(/'([^']+)'/g)].map(([, code]) => code);

for (const code of offered.filter(code => !files.includes(code))) {
  problems++;
  console.log(`${code}: offered in the picker, but ${LANG_DIR}/${code}.json does not exist`);
}
if ([...sentFor].sort().join() !== files.join()) {
  problems++;
  console.log(`the head of index.html lists [${sentFor}] as translated, but ${LANG_DIR}/ holds [${files}]`);
}

for (const code of files) {
  const dict = JSON.parse(readFileSync(`${LANG_DIR}/${code}.json`, 'utf8'));
  const have = Object.keys(dict);
  const haveSet = new Set(have);
  const missing = wanted.filter(key => !haveSet.has(key));
  const unused = have.filter(key => !wantedSet.has(key));
  const empty = have.filter(key => wantedSet.has(key) && (typeof dict[key] !== 'string' || !dict[key].trim()));
  const badHtml = have
    .filter(key => wantedSet.has(key) && typeof dict[key] === 'string' && dict[key].trim())
    .map(key => checkHtmlParity(key, english[key], dict[key]))
    .filter(Boolean);
  const isUnlisted = !offered.includes(code);

  problems += unused.length + empty.length + badHtml.length + (isUnlisted ? 1 : 0);
  if (!allowMissing) problems += missing.length;

  console.log(
    `${code}.json: ${have.length} keys` +
      (missing.length ? `, missing${allowMissing ? ' (warning)' : ''}: ${missing.join(', ')}` : '') +
      (unused.length ? `, unused: ${unused.join(', ')}` : '') +
      (empty.length ? `, empty: ${empty.join(', ')}` : '') +
      (badHtml.length ? `, html: ${badHtml.join(', ')}` : '') +
      (isUnlisted ? ', not offered in the picker' : ''),
  );
}

process.exit(problems ? 1 : 0);
