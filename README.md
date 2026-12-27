# org-fractal

A multi-team operations map. A fractal treemap that shows teams, the people and AI agents inside each team, and what they are working on, with daily progress.

## Stack

- React + TypeScript
- Vite
- Tailwind CSS
- d3-hierarchy (treemap layout)

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Data source

The map fetches live data from the org-fractal backend and polls every 5 seconds. The base URL comes from `VITE_API_BASE` at build time:

- unset or `http://localhost:8080` — local development default
- set to your backend URL, e.g. `https://fractal.130.210.100.165.sslip.io`

When the backend is unreachable, the map falls back to the bundled demo data and shows a small "demo data" chip.

## Deploy to Vercel

The build is a static bundle (248 KB). `vercel.json` in this repo sets the Vite preset and the single-page rewrite.

1. Import `Jayesh1512/org-fractal` at [vercel.com/new](https://vercel.com/new), or run `npx vercel --prod`.
2. Set the environment variable `VITE_API_BASE` to your backend URL. It is baked into the bundle at build time; changing it means a redeploy.
3. On the backend, allow the Vercel origin:

```yaml
# docker-compose.yml on the VM running the API
environment:
  - CORS_ORIGIN=https://your-project.vercel.app
```

The backend must be reachable over HTTPS. After deploying, confirm the handshake:

```sh
curl -s -i -X OPTIONS https://<backend>/api/org \
  -H "Origin: https://your-project.vercel.app" \
  -H "Access-Control-Request-Method: GET" | grep access-control-allow-origin
```

It must echo your Vercel origin back.


## Build

```bash
npm run build
npm run preview
```

## Notes

- Team, member, and task data is mock data in `src/data/mockData.ts`. Replace it with a real data source.
- The map uses a custom equal-width, three-column treemap layout. Padding and borders are tuned in `src/lib/layout.ts`.
- Theme: dark, three-color (obsidian base, pewter surfaces, burnished gold accent).
