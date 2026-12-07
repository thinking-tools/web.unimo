#!/usr/bin/env bun
/**
 * Syncs `tools/en.json` and `assets/lang/*.json` with Tolgee via its REST API v2 (zero extra dependencies).
 *
 * Requires `TOLGEE_API_KEY` in the environment (Bun auto-loads `.env.local`). Never commit API keys.
 *
 *   bun tools/tolgee.mjs status [--strict]
 *   bun tools/tolgee.mjs push   [--lang cs,sk | --all] [--force] [--prune] [--dry-run]
 *   bun tools/tolgee.mjs pull   [--lang it,pt,sk | --all] [--reviewed-only] [--dry-run]
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { SOURCE_FILE, extractEnglish, formatDict } from './extract-i18n.mjs';

const CONFIG_FILE = 'tools/tolgee.json';
const LANG_DIR = 'assets/lang';
const IMPORT_BATCH = 100;
const UPDATE_CONCURRENCY = 8;

const HELP = `Usage: bun tools/tolgee.mjs <command> [options]

Commands:
  status                  Compare index.html / local JSON files against Tolgee
    --strict              Exit 1 if en drifted or any active language is incomplete,
                          outdated in Tolgee, or differs from assets/lang/<code>.json

  push                    Upload source keys (tools/en.json) to Tolgee
    --lang cs,sk          Also push selected local assets/lang/<code>.json files
    --all                 Also push all existing assets/lang/*.json files
    --force               Overwrite differing non-English translations in Tolgee
                          (default: only fill missing/untranslated target strings;
                           English source edits always update and flag translations outdated)
    --prune               Delete keys from Tolgee that no longer exist in tools/en.json
    --dry-run             Show what would change without modifying Tolgee

  pull                    Download active languages from Tolgee into assets/lang/*.json
    --lang it,pt,sk       Pull specific language code(s) instead of only active files
    --all                 Pull all configured languages that have at least 1 translation
    --reviewed-only       Only write strings whose Tolgee state is REVIEWED
    --dry-run             Show what would change without writing local files
`;

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = new Set();
  const values = new Map();
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq !== -1) {
        values.set(arg.slice(2, eq), arg.slice(eq + 1));
      } else if (arg === '--lang') {
        const next = rest[++i];
        if (!next || next.startsWith('--')) throw new Error('--lang requires a comma-separated list of codes');
        values.set('lang', next);
      } else {
        flags.add(arg.slice(2));
      }
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return { command, flags, values };
}

function loadConfig() {
  const config = JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
  const apiUrl = (process.env.TOLGEE_API_URL || config.apiUrl || 'https://app.tolgee.io').replace(/\/+$/, '');
  const apiKey = process.env.TOLGEE_API_KEY?.trim();
  if (!apiKey) {
    console.error('Missing TOLGEE_API_KEY. Copy .env.example to .env.local (gitignored) or set the CI secret.');
    process.exit(1);
  }
  return { ...config, apiUrl, apiKey };
}

async function api(cfg, method, path, body) {
  const response = await fetch(`${cfg.apiUrl}${path}`, {
    method,
    headers: {
      'X-API-Key': cfg.apiKey,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Tolgee ${method} ${path} failed (${response.status}): ${text.slice(0, 400)}`);
  }
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  return contentType.includes('json') ? response.json() : response.text();
}

function localLangCodes() {
  return readdirSync(LANG_DIR)
    .filter(name => name.endsWith('.json'))
    .map(name => name.slice(0, -'.json'.length))
    .sort();
}

function readLocalDict(code) {
  const path = `${LANG_DIR}/${code}.json`;
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

function loadSourceEnglish() {
  const html = readFileSync('index.html', 'utf8');
  const fromHtml = extractEnglish(html);
  const fromFile = existsSync(SOURCE_FILE) ? JSON.parse(readFileSync(SOURCE_FILE, 'utf8')) : null;
  const stale = !fromFile || readFileSync(SOURCE_FILE, 'utf8') !== formatDict(fromHtml);
  return { english: fromHtml, stale };
}

async function fetchRemoteLanguages(cfg) {
  const data = await api(cfg, 'GET', `/v2/projects/${cfg.projectId}/languages?size=100`);
  return data?._embedded?.languages ?? [];
}

/** Fetches every key and its translations for `tags` using cursor pagination. */
async function fetchRemoteKeys(cfg, tags) {
  const keys = new Map();
  let cursor = null;
  do {
    const params = new URLSearchParams({ size: '500' });
    for (const tag of tags) params.append('languages', tag);
    if (cursor) params.set('cursor', cursor);
    const data = await api(cfg, 'GET', `/v2/projects/${cfg.projectId}/translations?${params}`);
    for (const item of data?._embedded?.keys ?? []) {
      keys.set(item.keyName, { id: item.keyId, translations: item.translations ?? {} });
    }
    cursor = data?.nextCursor || null;
  } while (cursor);
  return keys;
}

function checkLanguageMapping(cfg, remoteLangs) {
  const remoteTags = new Set(remoteLangs.map(lang => lang.tag));
  const configuredTags = new Set([cfg.baseLanguage, ...Object.values(cfg.languages).map(l => l.tag)]);
  for (const [code, entry] of Object.entries(cfg.languages)) {
    if (!remoteTags.has(entry.tag)) {
      throw new Error(`${CONFIG_FILE} maps "${code}" -> "${entry.tag}", which does not exist in Tolgee project ${cfg.projectId}`);
    }
  }
  const unmapped = [...remoteTags].filter(tag => !configuredTags.has(tag));
  if (unmapped.length) {
    console.log(`note: Tolgee also has unmapped language tag(s): ${unmapped.join(', ')} (add to ${CONFIG_FILE} to sync)`);
  }
}

function resolveRequestedLangs(cfg, flags, values, defaultCodes) {
  if (flags.has('all')) return Object.keys(cfg.languages).sort();
  if (values.has('lang')) {
    const codes = values
      .get('lang')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    for (const code of codes) {
      if (!(code in cfg.languages)) {
        throw new Error(`unknown language "${code}" (configured in ${CONFIG_FILE}: ${Object.keys(cfg.languages).join(', ')})`);
      }
    }
    return [...new Set(codes)].sort();
  }
  return defaultCodes;
}

const isTranslated = entry =>
  Boolean(entry && typeof entry.text === 'string' && entry.text.trim() && entry.state !== 'UNTRANSLATED');

async function runWithConcurrency(items, limit, fn) {
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = items[index++];
      await fn(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

async function cmdStatus(cfg, flags) {
  const strict = flags.has('strict');
  const { english, stale } = loadSourceEnglish();
  const enKeys = Object.keys(english);
  const active = new Set(localLangCodes());
  const remoteLangs = await fetchRemoteLanguages(cfg);
  checkLanguageMapping(cfg, remoteLangs);

  const allTags = [cfg.baseLanguage, ...Object.values(cfg.languages).map(l => l.tag)];
  const remote = await fetchRemoteKeys(cfg, allTags);

  let problems = 0;
  if (stale) {
    problems++;
    console.log(`${SOURCE_FILE}: STALE (does not match index.html — run: bun run i18n:extract)`);
  }

  const unpushed = enKeys.filter(k => !remote.has(k));
  const enChanged = enKeys.filter(k => remote.has(k) && (remote.get(k).translations[cfg.baseLanguage]?.text ?? '') !== english[k]);
  const orphaned = [...remote.keys()].filter(k => !(k in english));

  if (unpushed.length || enChanged.length) problems++;
  console.log(
    `en (base): ${enKeys.length} local, ${remote.size} remote` +
      (unpushed.length ? `, +${unpushed.length} unpushed` : '') +
      (enChanged.length ? `, ~${enChanged.length} edited` : '') +
      (orphaned.length ? `, ${orphaned.length} orphaned in Tolgee` : ''),
  );
  if (unpushed.length || enChanged.length) {
    console.log('  run: bun run i18n:push');
  }

  for (const code of Object.keys(cfg.languages).sort()) {
    const { tag } = cfg.languages[code];
    const isActive = active.has(code);
    const local = readLocalDict(code) ?? {};
    let translated = 0;
    let reviewed = 0;
    let outdated = 0;
    let drift = 0;

    for (const key of enKeys) {
      const entry = remote.get(key)?.translations[tag];
      const hasRemote = isTranslated(entry);
      if (hasRemote) {
        translated++;
        if (entry.state === 'REVIEWED') reviewed++;
        if (entry.outdated) outdated++;
        if (isActive && local[key] !== entry.text) drift++;
      } else if (isActive && key in local) {
        drift++;
      }
    }

    const missing = enKeys.length - translated;
    const pct = Math.floor((translated / enKeys.length) * 100);
    const role = isActive ? 'active  ' : 'upcoming';
    const notes = [];
    if (reviewed) notes.push(`${reviewed} reviewed`);
    if (outdated) notes.push(`${outdated} outdated`);
    if (missing) notes.push(`${missing} missing`);
    if (isActive && drift) notes.push(`${drift} differ from local`);
    if (!isActive && missing === 0) notes.push(`ready — run: bun run i18n:pull -- --lang ${code}`);

    console.log(`${code} (${tag}, ${role}): ${translated}/${enKeys.length} (${pct}%)${notes.length ? ' — ' + notes.join(', ') : ''}`);

    if (isActive && (missing || outdated || drift)) problems++;
  }

  if (strict && problems) {
    console.error('\nStrict Tolgee check failed. Sync with `bun run i18n:push` / `bun run i18n:pull` (or run the i18n workflow).');
    process.exit(1);
  }
}

async function cmdPush(cfg, flags, values) {
  const dryRun = flags.has('dry-run');
  const force = flags.has('force');
  const prune = flags.has('prune');
  const { english, stale } = loadSourceEnglish();
  if (stale) {
    console.error(`${SOURCE_FILE} is out of date with index.html. Run: bun run i18n:extract`);
    process.exit(1);
  }

  const extraCodes = flags.has('all')
    ? localLangCodes().filter(code => code in cfg.languages)
    : values.has('lang')
      ? resolveRequestedLangs(cfg, flags, values, [])
      : [];

  const localDicts = {};
  for (const code of extraCodes) {
    const dict = readLocalDict(code);
    if (!dict) throw new Error(`${LANG_DIR}/${code}.json does not exist`);
    localDicts[code] = dict;
  }

  const remoteLangs = await fetchRemoteLanguages(cfg);
  checkLanguageMapping(cfg, remoteLangs);

  const tagsToFetch = [cfg.baseLanguage, ...extraCodes.map(c => cfg.languages[c].tag)];
  const remote = await fetchRemoteKeys(cfg, tagsToFetch);

  const toCreate = [];
  const toUpdate = [];

  for (const [key, enText] of Object.entries(english)) {
    const existing = remote.get(key);
    if (!existing) {
      const translations = { [cfg.baseLanguage]: enText };
      for (const code of extraCodes) {
        const val = localDicts[code][key];
        if (typeof val === 'string' && val.trim()) translations[cfg.languages[code].tag] = val;
      }
      toCreate.push({ name: key, translations });
      continue;
    }

    const patch = {};
    const remoteEn = existing.translations[cfg.baseLanguage]?.text ?? '';
    if (remoteEn !== enText) patch[cfg.baseLanguage] = enText;

    for (const code of extraCodes) {
      const tag = cfg.languages[code].tag;
      const val = localDicts[code][key];
      if (typeof val !== 'string' || !val.trim()) continue;
      const remoteEntry = existing.translations[tag];
      const hasRemote = isTranslated(remoteEntry);
      if (!hasRemote || (force && remoteEntry.text !== val)) {
        patch[tag] = val;
      }
    }

    if (Object.keys(patch).length) toUpdate.push({ key, translations: patch });
  }

  const orphaned = [...remote.entries()].filter(([name]) => !(name in english));

  console.log(
    `push${dryRun ? ' (dry-run)' : ''}: languages=[${['en', ...extraCodes].join(', ')}] — ` +
      `${toCreate.length} new keys, ${toUpdate.length} keys to update, ${orphaned.length} orphaned remote keys`,
  );

  if (orphaned.length && !prune) {
    const preview = orphaned.slice(0, 8).map(([name]) => name).join(', ');
    console.log(`  orphaned (kept; pass --prune to delete): ${preview}${orphaned.length > 8 ? ', …' : ''}`);
  }

  if (dryRun) {
    for (const item of toCreate.slice(0, 10)) console.log(`  + ${item.name}`);
    if (toCreate.length > 10) console.log(`  … +${toCreate.length - 10} more new keys`);
    for (const item of toUpdate.slice(0, 10)) console.log(`  ~ ${item.key} [${Object.keys(item.translations).join(', ')}]`);
    if (toUpdate.length > 10) console.log(`  … ~${toUpdate.length - 10} more updated keys`);
    return;
  }

  for (let i = 0; i < toCreate.length; i += IMPORT_BATCH) {
    const batch = toCreate.slice(i, i + IMPORT_BATCH);
    await api(cfg, 'POST', `/v2/projects/${cfg.projectId}/keys/import`, { keys: batch });
  }

  await runWithConcurrency(toUpdate, UPDATE_CONCURRENCY, async item => {
    await api(cfg, 'PUT', `/v2/projects/${cfg.projectId}/translations`, {
      key: item.key,
      translations: item.translations,
    });
  });

  if (prune && orphaned.length) {
    const ids = orphaned.map(([, entry]) => entry.id);
    for (let i = 0; i < ids.length; i += IMPORT_BATCH) {
      await api(cfg, 'DELETE', `/v2/projects/${cfg.projectId}/keys`, { ids: ids.slice(i, i + IMPORT_BATCH) });
    }
    console.log(`  pruned ${ids.length} orphaned key(s) from Tolgee`);
  }

  console.log('done.');
}

async function cmdPull(cfg, flags, values) {
  const dryRun = flags.has('dry-run');
  const reviewedOnly = flags.has('reviewed-only');
  const { english } = loadSourceEnglish();
  const enKeys = Object.keys(english);
  const active = localLangCodes();
  const targetCodes = resolveRequestedLangs(cfg, flags, values, active);

  const remoteLangs = await fetchRemoteLanguages(cfg);
  checkLanguageMapping(cfg, remoteLangs);

  const allTags = Object.values(cfg.languages).map(l => l.tag);
  const remote = await fetchRemoteKeys(cfg, allTags);

  const newlyAdded = [];
  let changedFiles = 0;

  for (const code of targetCodes) {
    const { tag, name } = cfg.languages[code];
    const dict = {};
    for (const key of enKeys) {
      const entry = remote.get(key)?.translations[tag];
      if (!isTranslated(entry)) continue;
      if (reviewedOnly && entry.state !== 'REVIEWED') continue;
      dict[key] = entry.text;
    }

    const count = Object.keys(dict).length;
    const path = `${LANG_DIR}/${code}.json`;
    const existed = existsSync(path);

    if (flags.has('all') && !existed && count === 0) {
      console.log(`${code} (${tag}): 0/${enKeys.length} — skipped (no translations yet)`);
      continue;
    }

    const formatted = formatDict(dict);
    const prevRaw = existed ? readFileSync(path, 'utf8') : null;

    if (prevRaw === formatted) {
      console.log(`${code}.json: ${count}/${enKeys.length} keys (unchanged)`);
      continue;
    }

    changedFiles++;
    if (!dryRun) writeFileSync(path, formatted);
    console.log(`${code}.json: ${count}/${enKeys.length} keys (${existed ? 'updated' : 'created'}${dryRun ? ', dry-run' : ''})`);
    if (!existed) newlyAdded.push({ code, name });
  }

  // Inform when an upcoming language not targeted by default hits 100%
  if (!flags.has('all') && !values.has('lang')) {
    for (const [code, { tag }] of Object.entries(cfg.languages)) {
      if (targetCodes.includes(code)) continue;
      const done = enKeys.filter(k => isTranslated(remote.get(k)?.translations[tag])).length;
      if (done === enKeys.length) {
        console.log(`ready: ${code} (${tag}) is 100% translated in Tolgee — pull with: bun run i18n:pull -- --lang ${code}`);
      }
    }
  }

  if (newlyAdded.length) {
    console.log('\nTo enable the new language(s) on the site, update index.html:');
    for (const { code, name } of newlyAdded) {
      console.log(`  1. Add '${code}' to \`var translated = [...]\` in <head>`);
      console.log(`  2. Add \`<option value="${code}">${name}</option>\` to \`<select id="lang">\``);
    }
  }

  if (!changedFiles) console.log('all local files already match Tolgee.');
}

const { command, flags, values } = parseArgs(process.argv.slice(2));
if (!command || command === 'help' || flags.has('help') || command === '--help' || command === '-h') {
  console.log(HELP);
  process.exit(0);
}

const cfg = loadConfig();
if (command === 'status') await cmdStatus(cfg, flags);
else if (command === 'push') await cmdPush(cfg, flags, values);
else if (command === 'pull') await cmdPull(cfg, flags, values);
else {
  console.error(`Unknown command: ${command}\n`);
  console.log(HELP);
  process.exit(1);
}
