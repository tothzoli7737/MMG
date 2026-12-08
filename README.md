# Modern Map Game

A desktop-first, browser-based geopolitical strategy and political-diplomatic simulation set on **11 March 1990** (*The Collapse*), featuring tailored campaigns for **Lithuania** and the **Soviet Union (USSR)** through **31 December 2005** (with an optional Endless Sandbox mode).

See [GAME_DESIGN_BRIEF.md](./GAME_DESIGN_BRIEF.md) for the full design and scope specification.

## Tech Stack
* **Frontend:** Vite, React 19, TypeScript, Tailwind CSS
* **Map Renderer:** MapLibre GL JS (v5.x) with compiled TopoJSON 1990 geography & 15 Soviet Republic sub-regions
* **Simulation Engine:** Pure TypeScript (`mmg-web/src/sim/`) decoupled from UI, tested with Vitest
* **Persistence:** Local-first IndexedDB save slots, rolling autosave, and JSON export/import

## Running Locally

```powershell
cd mmg-web
npm install
npm run dev
```

*(On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd`.)*

### Tests & Production Build

```powershell
cd mmg-web
npm test
npm run build
```

## Deploying to Cloudflare (Static, $0 Egress)

1. **Cloudflare Pages (GitHub integration):**
   * Root directory: `mmg-web`
   * Build command: `npm run build`
   * Build output directory: `dist`
2. **Or via Wrangler CLI:**
   ```powershell
   cd mmg-web
   npm run build
   npx wrangler deploy
   ```

## Licensing & Attribution (Non-Commercial)

This project is **free and non-commercial**:
* **Historical Political Boundaries:** [CShapes 2.0](https://icr.ethz.ch/data/cshapes/) — Schvitz et al. (2022), *Journal of Conflict Resolution*, licensed under **CC BY-NC-SA 4.0** (non-commercial, share-alike).
* **Physical Land, Lakes & Supplementary Outlines:** [Natural Earth](https://www.naturalearthdata.com/) (Public Domain).
* **Capital Coordinates:** GeoNames via Mapof (**CC BY 4.0**).
* **Audio:** Sound effects (`button.mp3`, `notification.mp3`) created by Zoltán Tóth; background soundtrack (`theme.mp3`) generated with Suno AI.
