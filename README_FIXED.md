# inox-pro fixed

## Quickstart

```bash
# Node 20.x recommended
# macOS/Linux
nvm use 20 || true

# Windows (PowerShell with nvm-windows)
nvm use 20

# install deps
npm ci

# initialize DB (first run only)
npm run init:db

# run dev
npm run dev
```

If you see an error about `better-sqlite3.node` and `NODE_MODULE_VERSION`, it means `node_modules` were built with a different Node version. Run:

```bash
npm rebuild better-sqlite3
```

or simply remove `node_modules` and run `npm ci` again.
