# Crochet Tracker

A phone-first app for following crochet charts. Add a chart photo, line up a grid, and track the current row or round. Everything stays in your browser: no account and no uploads.

The build plan and current scope are in [PLAN.md](PLAN.md).

## Run it

Needs Node 22.22 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the local dev server |
| `npm test` | Run the tests |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Type-check and build into `dist/` |
| `npm run preview` | Serve the built app locally |

## Deploy

Import the repo in Vercel. `vercel.json` sets the Vite preset and the `dist` output folder, and sends every path to `index.html`, so refreshing a project page works.
