# Agent & Developer Guide

Static homepage for [unimo.app](https://unimo.app). Vanilla HTML/CSS/ESM with zero bundler and zero third-party runtime requests (see `foot.clean` in `index.html`).

## Architecture rules

- **Active site:** `index.html`, `assets/`, and `policies/` (git submodule).
- **Legacy leftovers (ignore):** `index2.html`, `assets/i18n.js`, `assets/main.js`, and `i18n/*.json` are unused and excluded from `dist/` by `tools/dist.mjs`.
- **No third-party runtime SDKs or trackers:** Never add `@tolgee/web` (or other external calls) to the live page. Translations stay committed in `assets/lang/*.json` and are loaded locally by `assets/lang.js`.
- **No secrets in git:** `TOLGEE_API_KEY` lives only in `.env.local` (gitignored; see `.env.example`) and GitHub Actions secret `TOLGEE_API_KEY`. Never commit or print API keys.
- **Keep `tools/en.json` outside `assets/lang/`:** `tools/dist.mjs` publishes everything inside `assets/lang/`, while English stays inline in `index.html` for instant rendering.

## Editing website copy (standard workflow)

1. Edit English directly in `index.html`:
   - Text content: `data-i18n="section.name"` (flat dot-separated keys; no nested `data-i18n` elements).
   - Attributes: `data-i18n-attr="aria-label:section.label; placeholder:section.ph"`.
   - Reuse keys only when the English text is byte-for-byte identical (`extract-i18n.mjs` fails on conflicting duplicates).
   - Keep inline HTML minimal (`<b>`, `<span>`); never put scripts, event handlers, or complex SVG inside new translatable keys (`assets/lang.js` assigns `innerHTML`).
2. Extract English source strings:
   ```bash
   bun run i18n:extract
   ```
3. Sync with Tolgee (requires `.env.local` with `TOLGEE_API_KEY`; otherwise CI pushes `tools/en.json` on push to `dev`/`main`):
   - **Edited/added English only (default — safe, never overwrites human translations):**
     ```bash
     bun run i18n:push
     ```
     Updating an existing English string automatically marks its translations as outdated in Tolgee.
   - **Drafted local translations in `assets/lang/*.json` too (fills only missing keys by default):**
     ```bash
     bun run i18n:push -- --lang cs,sk      # or --all
     bun run i18n:push -- --lang cs --force # overwrite differing remote strings
     ```
   - **Removed keys from `index.html` (clean up orphans in Tolgee):**
     ```bash
     bun run i18n:push -- --prune
     ```
   - **Pull latest translations from Tolgee:**
     ```bash
     bun run i18n:pull
     ```
4. Verify before finishing:
   ```bash
   bun run i18n:check          # strict (or pass --allow-missing while WIP on dev)
   bun tools/check-install.mjs
   bun run build
   ```

## Enabling a new language (e.g. `it`, `pt`, `sk`)

Language tag mappings live in `tools/tolgee.json` (e.g. `it` ↔ `it-IT`, `pt` ↔ `pt-PT`, `sk` ↔ `sk-SK`).

1. Check progress: `bun run i18n:status`
2. Once ready, pull the file: `bun run i18n:pull -- --lang sk`
3. Register it in `index.html`:
   - Add `'sk'` to `var translated = [...]` in `<head>`.
   - Add `<option value="sk">Slovenčina</option>` to `<select id="lang">`.
4. Run `bun run i18n:check && bun run build`.

## Branch & CI rules

- **`dev` (preview → GitHub Pages):** `site.yml` runs `check-i18n.mjs --allow-missing` and logs `tolgee.mjs status` (non-blocking) so WIP copy can preview while translators catch up.
- **`main` (production → statichost.eu):** `site.yml` runs strict `check-i18n.mjs` and strict `tolgee.mjs status --strict` (when `TOLGEE_API_KEY` is set). `statichost.yml` builds completely offline from committed files.
- **Automated sync (`i18n.yml`):** pushes `tools/en.json` when `index.html`/`tools/en.json` change, and opens/updates a daily (or manually dispatched) PR into `dev` when Tolgee translations change. Always review HTML-containing keys before merging translation PRs.
