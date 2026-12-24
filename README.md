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

## Build

```bash
npm run build
npm run preview
```

## Notes

- Team, member, and task data is mock data in `src/data/mockData.ts`. Replace it with a real data source.
- The map uses a custom equal-width, three-column treemap layout. Padding and borders are tuned in `src/lib/layout.ts`.
- Theme: dark, three-color (obsidian base, pewter surfaces, burnished gold accent).
