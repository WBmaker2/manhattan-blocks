# Manhattan Blocks

Manhattan Blocks is a browser based 3D exploration of Manhattan, built from a simplified building footprint snapshot and a set of hand modeled landmark studies. Use the mouse to orbit, choose a district or landmark destination, and switch between walk and flight modes. The app is designed as a lightweight visual geography and architecture reference.

## Run locally

```bash
npm ci
npm run dev
```

Open the local Vite URL. The production build is written to `dist/`:

```bash
npm run check
npm run preview
```

## Included experience

The map includes twelve named landmark studies: Empire State Building, Chrysler Building, One World Trade Center, Central Park, Statue of Liberty, Times Square, Rockefeller Center, Grand Central Terminal, High Line, Brooklyn Bridge, Manhattan Bridge, and DUMBO. District and landmark controls focus the camera; walk mode uses WASD or arrow keys, while flight mode supports the same movement with Shift boost. The update history button records the current release pass.

Building footprints are simplified for browser rendering and do not claim that every facade has been surveyed. Building heights and the Manhattan boundary are derived from the public NYC open-data snapshots recorded in [PROVENANCE.json](./PROVENANCE.json). The generated reference image is included as a visual material study only.

## Sources and attribution

- Building footprints and heights: [NYC Building Footprints](https://data.cityofnewyork.us/resource/5zhs-2jue.json), dataset metadata linked from `PROVENANCE.json`.
- Borough boundary: [NYC Borough Boundaries](https://data.cityofnewyork.us/resource/gthc-hcne.geojson), dataset metadata linked from `PROVENANCE.json`.
- Three.js, React, Vite, and Vitest are used under their respective package licenses.

## Deployment

GitHub Actions builds and publishes `dist/` to GitHub Pages on pushes to `main`. The Vite base path is configured for the repository URL at `/manhattan-blocks/`.
