#!/usr/bin/env bun
/**
 * Extracts English strings from `index.html` (`data-i18n` and `data-i18n-attr`) into `tools/en.json`.
 *
 *   bun tools/extract-i18n.mjs           # write tools/en.json
 *   bun tools/extract-i18n.mjs --check   # fail if tools/en.json is missing or stale
 *
 * `tools/en.json` intentionally lives outside `assets/lang/` so `tools/dist.mjs` never ships it: English stays
 * inline in `index.html` for instant, zero-flash rendering, while `tools/en.json` serves as the base file for
 * Tolgee and `tools/check-i18n.mjs`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SOURCE_FILE = 'tools/en.json';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const STRIP_NON_MARKUP = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const TAG_RE = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTR_RE = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const decodeNumeric = s =>
  s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));

const decodeAttr = s =>
  decodeNumeric(s)
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Matches browser `el.innerHTML` for numeric entities and `&nbsp;` while keeping `&amp;`, `&lt;`, `&gt;`. */
const decodeInnerHtml = s => decodeNumeric(s).replace(/&nbsp;/g, '\u00a0');

function parseAttrs(raw) {
  const out = Object.create(null);
  for (const m of raw.matchAll(ATTR_RE)) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return out;
}

/**
 * Parses `html` and returns a lexicographically sorted `{ [key]: value }` map of English strings.
 * Throws if duplicate keys disagree, `data-i18n` elements are nested or unclosed, or an attribute is empty.
 */
export function extractEnglish(html) {
  const stripped = html.replace(STRIP_NON_MARKUP, '');
  const found = new Map();
  const errors = [];
  const stack = [];

  function record(key, value) {
    if (!key) {
      errors.push('found empty data-i18n key');
      return;
    }
    if (!value.trim()) {
      errors.push(`${key}: extracted empty English string`);
      return;
    }
    if (found.has(key) && found.get(key) !== value) {
      errors.push(`${key}: conflicting English values in index.html:\n  1) ${JSON.stringify(found.get(key))}\n  2) ${JSON.stringify(value)}`);
      return;
    }
    found.set(key, value);
  }

  for (const m of stripped.matchAll(TAG_RE)) {
    const full = m[0];
    const isClose = full.startsWith('</');
    const tag = m[1].toLowerCase();
    const selfClose = m[3] === '/' || VOID_TAGS.has(tag);

    if (!isClose) {
      const attrs = parseAttrs(m[2]);
      if ('data-i18n-attr' in attrs) {
        for (const rawPair of attrs['data-i18n-attr'].split(';')) {
          const trimmed = rawPair.trim();
          if (!trimmed) continue;
          const [attr, key] = trimmed.split(':').map(part => part?.trim());
          if (!attr || !key) {
            errors.push(`invalid data-i18n-attr entry: ${JSON.stringify(trimmed)}`);
            continue;
          }
          if (!(attr.toLowerCase() in attrs)) {
            errors.push(`${key}: attribute "${attr}" missing on <${tag}>`);
            continue;
          }
          record(key, decodeAttr(attrs[attr.toLowerCase()]));
        }
      }
      if ('data-i18n' in attrs) {
        if (selfClose) {
          errors.push(`${attrs['data-i18n']}: data-i18n used on void/self-closing <${tag}>`);
        } else {
          const parent = stack.find(entry => entry.i18nKey);
          if (parent) {
            errors.push(`${attrs['data-i18n']}: nested inside data-i18n="${parent.i18nKey}"`);
          }
          stack.push({ tag, i18nKey: attrs['data-i18n'], start: m.index + full.length });
        }
      } else if (!selfClose) {
        stack.push({ tag, i18nKey: null });
      }
    } else {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const popped = stack.splice(i);
          for (const unclosed of popped.slice(1)) {
            if (unclosed.i18nKey) errors.push(`${unclosed.i18nKey}: unclosed <${unclosed.tag}>`);
          }
          const entry = popped[0];
          if (entry.i18nKey) {
            record(entry.i18nKey, decodeInnerHtml(stripped.slice(entry.start, m.index)));
          }
          break;
        }
      }
    }
  }

  for (const unclosed of stack) {
    if (unclosed.i18nKey) errors.push(`${unclosed.i18nKey}: unclosed <${unclosed.tag}>`);
  }

  if (errors.length) {
    throw new Error(`extract-i18n failed:\n- ${errors.join('\n- ')}`);
  }

  const sorted = {};
  for (const key of [...found.keys()].sort()) sorted[key] = found.get(key);
  return sorted;
}

export const formatDict = dict => {
  const sorted = {};
  for (const key of Object.keys(dict).sort()) sorted[key] = dict[key];
  return `${JSON.stringify(sorted, null, 2)}\n`;
};

function summarizeDiff(prev, next) {
  const added = Object.keys(next).filter(k => !(k in prev));
  const removed = Object.keys(prev).filter(k => !(k in next));
  const changed = Object.keys(next).filter(k => k in prev && prev[k] !== next[k]);
  const parts = [];
  if (added.length) parts.push(`+${added.length} added (${added.slice(0, 5).join(', ')}${added.length > 5 ? ', …' : ''})`);
  if (removed.length) parts.push(`-${removed.length} removed (${removed.slice(0, 5).join(', ')}${removed.length > 5 ? ', …' : ''})`);
  if (changed.length) parts.push(`~${changed.length} changed (${changed.slice(0, 5).join(', ')}${changed.length > 5 ? ', …' : ''})`);
  return parts.join(', ');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const checkOnly = process.argv.includes('--check');
  const html = readFileSync('index.html', 'utf8');
  const extracted = extractEnglish(html);
  const formatted = formatDict(extracted);
  const count = Object.keys(extracted).length;

  if (checkOnly) {
    if (!existsSync(SOURCE_FILE)) {
      console.error(`${SOURCE_FILE} is missing. Run: bun run i18n:extract`);
      process.exit(1);
    }
    const currentRaw = readFileSync(SOURCE_FILE, 'utf8');
    if (currentRaw !== formatted) {
      let summary = 'formatting differs';
      try {
        const diff = summarizeDiff(JSON.parse(currentRaw), extracted);
        if (diff) summary = diff;
      } catch {
        summary = 'invalid JSON';
      }
      console.error(`${SOURCE_FILE} is out of date with index.html (${summary}). Run: bun run i18n:extract`);
      process.exit(1);
    }
    console.log(`${SOURCE_FILE}: ${count} keys (up to date)`);
  } else {
    const prev = existsSync(SOURCE_FILE) ? JSON.parse(readFileSync(SOURCE_FILE, 'utf8')) : null;
    const prevRaw = existsSync(SOURCE_FILE) ? readFileSync(SOURCE_FILE, 'utf8') : null;
    if (prevRaw === formatted) {
      console.log(`${SOURCE_FILE}: ${count} keys (unchanged)`);
    } else {
      writeFileSync(SOURCE_FILE, formatted);
      const summary = prev ? summarizeDiff(prev, extracted) : 'created';
      console.log(`${SOURCE_FILE}: ${count} keys (${summary || 'reformatted'})`);
    }
  }
}
