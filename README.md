# unimo.app

Static homepage for [unimo](https://unimo.app).

## Setup

```bash
git submodule update --init   # policies/
bun install --frozen-lockfile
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

## Checks

```bash
bun tools/check-i18n.mjs            # verify translation keys
bun tools/check-install.mjs         # verify download links and QR codes
bun tools/release.mjs               # bump download links to latest releases
```

## Deploy

- **`dev`** → GitHub Pages (`.github/workflows/site.yml`)
- **`main`** → statichost.eu (`statichost.yml`, `_headers`), triggered by `.github/workflows/site.yml`
