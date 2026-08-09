# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

「洛克王国 · 远行商人今日资源生成器」— a React/Next.js tool that renders a stylized "merchant resource card" image for the game 洛克王国 (Roco Kingdom). Users edit card content (title, date, resource list) in a left editor panel and see a live preview on the right; they export the card as a high-resolution PNG (880x1320 @ 2x) for sharing on community boards. The card uses a retro-magical night-sky theme (stars, gold dust, orbs, parchment panel) with 4 selectable color themes.

The core app is a **pure client-side editor**. The only server pieces are a Playwright-powered export API and a proxy that fetches live merchant data from an external source. Database (Prisma/SQLite) is scaffolded but unused by the UI — do not add a data dependency on it for editor features.

## Commands

Package manager is **Bun** (never npm/yarn). `next.config.ts` sets `output: "standalone"`.

```bash
bun install                          # install dependencies
bun run dev                          # dev server on :3000 (stdout tee'd into dev.log)
bun run lint                         # ESLint (eslint .)
bun run build                        # production build -> .next/standalone
bun run start                        # run standalone server.js as production
bun run db:push                      # push Prisma schema to SQLite (editor does not use DB)
bunx playwright install chromium     # required for server-side export; needs CJK/emoji fonts
```

- **No test suite or test runner is configured.**
- `bun run build` appends `cp -r .next/static ...` and `cp -r public ...` to `next build`, producing a self-contained `.next/standalone`. `tsconfig` `ignoreBuildErrors: false` — type errors fail the build on purpose. Run `bunx tsc --noEmit` to verify types before committing.
- ESLint is deliberately loose (`no-console`/`no-debugger`/`no-explicit-any` all off, most rules at `warn`). Focus on logic correctness, not lint warnings.
- Server-side export needs Chromium + CJK/emoji fonts installed; without it the client auto-falls-back to html2canvas-pro. The `build.sh` script bundles Chromium into the deployment artifact.

## Architecture

### Data flow

- `src/lib/merchant-data.ts` is the single source of truth: defines `MerchantData` (brand, title, date, time range, resource items), `ResourceItem` (category, name, quantity, unit, icon), `Theme`, `Star`, `Orb`, and `ScaleOption` types. Also contains all default data, presets, localStorage persistence, and deterministic decorative element generators (`buildStars`, `buildDust`, `buildOrbs` using a seeded PRNG).
- State lives in `src/app/page.tsx` (the `Home` component) — not in a global store. Data flows down via props to `EditorPanel` and `MerchantCard`. `handleChange` callback lifts edits up from EditorPanel.
- **Hydration guard**: localStorage is read only in `useEffect` (client-side), setting `hydrated=true`. Before that, the component renders `DEFAULT_DATA` to keep SSR/CSR identical. The debounced auto-save only fires after hydration to avoid overwriting saved data with defaults.
- Deterministic decorative elements (stars, dust, orbs) are generated with `useMemo` and `seededRand` so SSR and CSR produce identical positions — all position values are `.toFixed(2)` strings to avoid floating-point serialization mismatch.

### Server-side export system

- `POST /api/export` (src/app/api/export/route.ts) — takes `MerchantData` JSON, navigates Playwright to `/export/render`, injects data via `window.__setCardData()`, waits for `window.__CARD_READY`, then screenshots `.merchant-card` at 440x660 x `scale` (default 2x).
- **SSRF protection**: Host header is validated against a whitelist (`localhost`, `127.0.0.1`, `*.cnb.cool`); `EXPORT_BASE_URL` env var can override. Falls back to `127.0.0.1:PORT` if neither matches.
- **Singleton browser**: one Chromium instance shared across requests, with a 5-minute idle timeout (auto-closes). Recreated on crash.
- **Data injection integrity**: double-checks `__CARD_DATA_SNAPSHOT` after injection to prevent exporting the default card due to a race condition.
- `src/app/export/render/page.tsx` — a minimal "use client" page that renders just the `.merchant-card` element (no header/footer/editor). Disables all CSS animations/transitions and exposes `window.__setCardData` / `window.__CARD_READY` for Playwright to interact with.

### Online data sync

- `GET /api/merchant` (src/app/api/merchant/route.ts) — fetches from Roco Toolkit data source (OSS JSON), parses `itemKeys` (name|timestamp format), maps to `MerchantData.resources`. 10-minute memory cache.
- `handleSyncOnline` in `page.tsx` calls this API, then **merges**: only replaces `resources` in the existing data, preserving all other user-customized fields (brand, title, date, theme, etc.).
- On first visit (no localStorage), auto-triggers once after hydration.

### Key components

- `MerchantCard` (`src/components/merchant/merchant-card.tsx`) — pure presentational component, memoized. Renders the full card with sky gradient, nebula, stars, moon, gold dust, orbs, ribbon, corner ornaments, parchment panel, resource list, merchant character image, and footer. Accepts `data`, `stars`, `dust`, `orbs` as props.
- `EditorPanel` (`src/components/merchant/editor-panel.tsx`) — the editor form. Handles resource item CRUD, template presets, icon upload, theme switching, scale controls.
- shadcn/ui components live in `src/components/ui/`. The project uses a large set of Radix UI primitives (accordion, dialog, dropdown, select, tabs, tooltip, etc.) — many are available but not all are used by the merchant UI. Only import what you need.

### Export fallback chain

1. Server-side via Playwright (`POST /api/export`) — highest quality, renders in real Chromium
2. Client-side via html2canvas-pro — fallback when server is down (uses `tailwindcss-animate`-compatible color parsing)

### Deployment

- **CI/CD**: `.cnb.yml` — CNB cloud-native pipeline. On main branch push: builds Next.js, installs Playwright Chromium, packages into a tarball. On PR: lint + build check.
- **Build script**: `.zscripts/build.sh` — handles standalone artifact packaging, self-heals missing `output: "standalone"` in next.config, bundles Chromium, copies Caddyfile and start.sh into the final artifact.
- **Runtime**: Caddy reverse proxy (port 81 -> 3000) via `Caddyfile`. The `start.sh` script in `.zscripts/` drives production startup.
- **Deployment doc**: `DEPLOYMENT.md` covers local dev, Docker, server, and CNB FC deployment in detail.

### Title conventions

- Card uses class names with `mc-` prefix (e.g., `mc-sky`, `mc-panel`, `mc-res-item`) defined in `src/app/globals.css`.
- App-level layout uses `mc-app-bg` and `mc-save-badge` classes.
- The editor uses generic shadcn/ui components with manual gold/amber color overrides.

## Important design rules

- **Deterministic visuals**: all decorative positions (stars, dust, orbs) use a seeded PRNG (`seededRand`). Never add `Math.random()` or `Date.now()` to visual element positions — it would break SSR/CSR consistency and make exports differ between renders.
- **Hydration safety**: any feature that reads from `localStorage` or `window` must be guarded by a `hydrated` state flag, and must not affect the initial SSR render.
- **Export integrity**: the `/export/render` page must remain a minimal, self-contained card renderer. Any new UI element (loading spinner, error banner, etc.) added to the main page must NOT appear on the render page. The `window.__setCardData` / `__CARD_READY` protocol is the contract between the export API and the render page — do not change it without updating both sides.
- **No hardcoded file paths**: build scripts use dynamic path derivation (`$SCRIPT_DIR/..`), not hardcoded paths like `/home/z/my-project`.
- **SSRF protection**: any new API endpoint that makes outbound requests to a URL derived from user input or request headers must validate against a whitelist — see `getBaseUrl()` in the export route for the pattern.
- **PRNG seed constants**: `buildStars(seed=7)`, `buildDust(seed=31)`, `buildOrbs(seed=53)`. Changing these changes the visual layout of every card — only do so intentionally.