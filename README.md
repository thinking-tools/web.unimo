# unimo.app

Static homepage for [unimo](https://unimo.app).

## Setup

```bash
git submodule update --init   # policies/
bun install --frozen-lockfile
cp .env.example .env.local    # optional: TOLGEE_API_KEY, only to run the Tolgee commands yourself (CI syncs without it)
```

## Run

```bash
python3 tools/serve.py              # http://localhost:5173
python3 tools/serve.py 5175 dist    # serve built dist/
```

## Build

```bash
bun run build                       # requires bun; outputs dist/
```

## Translations (Tolgee)

English stays inline in `index.html` and is extracted to `tools/en.json`. Active translations live in `assets/lang/*.json` (zero third-party requests at runtime). Language mappings (`cs` ↔ `cs-CZ`, plus upcoming `it`, `pt`, `sk`) are in `tools/tolgee.json`.

```bash
bun run i18n:extract                # update tools/en.json from index.html
bun run i18n:check                  # verify en.json, keys, picker, and HTML safety
bun run i18n:status                 # compare local files with Tolgee (--strict in CI)
bun run i18n:push                   # extract + push English keys to Tolgee
bun run i18n:pull                   # pull active assets/lang/*.json from Tolgee
```

Pass extra flags after `--` (e.g. `bun run i18n:pull -- --lang sk`, `bun run i18n:push -- --all`, `--prune`, `--dry-run`). See [AGENTS.md](./AGENTS.md) for the full editing and AI-agent workflow.

## Other checks

```bash
bun tools/check-install.mjs         # verify download links and QR codes
bun tools/release.mjs               # bump download links to latest releases
```

## Deploy & GitHub secrets

- **`dev`** → GitHub Pages (`.github/workflows/site.yml`)
- **`main`** → statichost.eu (`statichost.yml`, `_headers`), triggered by `.github/workflows/site.yml`
- **Translations sync** → `.github/workflows/i18n.yml` pushes `tools/en.json` and the translations Tolgee lacks on every push that changes copy, and opens a daily (or manual) PR into `dev` for updated translations.
- **Repository secrets:** `STATICHOST_API_TOKEN` (optional deploy auth), `TOLGEE_API_KEY` (required for CI Tolgee checks and sync). Enable **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** for automated translation PRs.
