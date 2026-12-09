# PLAN — Chennai Airport (MAA) Operations Digital Twin

**Status:** STAGE 10 complete (Windows MSI built; APK needs Android SDK; iOS project ready for Mac)  
**Last updated:** 2026-12-09  
**Source of truth:** `docs/MASTER_PROMPT.md`  
**Model reference:** `model/MODEL_INFO.md`  

---

## 0. Audit summary

| Expected path | Actual | Action |
|---|---|---|
| `docs/MASTER_PROMPT.md` | Was at repo root as `MASTER_PROMPT_Chennai_Airport_Ops.md` | Copied to `docs/MASTER_PROMPT.md` |
| `public/models/*.glb` | `model/Chennai_Airport.glb` (~4.8 MB, Draco) | Stage 1: copy/symlink into `public/models/` — **never delete originals** |
| `data/seed/*` | **Missing** (removed 8 Dec 2026 per MODEL_INFO) | Stage 1: generate synthetic seed via `scripts/generate-seed.ts` from model metadata + MAA defaults |
| Blender naming (`RWY_*`, `GATE_*`, …) | Different real names (`Runway_07_25`, `Stand_T1_Bay_19`, zone/POI IDs) | **Adapt app to model names** (see DATA_SPEC § naming map). Optional Blender rename script only if you prefer prompt names |

### Assets found

- `model/Chennai_Airport.blend` (+ `.blend1`) — Blender 5.3 master  
- `model/Chennai_Airport.glb` — web target (glTF 2.0 + Draco, extras/userData intact)  
- Also: `.fbx`, `.obj` + `.mtl` (not used by the web app)  
- Rich hierarchy: 3 terminals (T1, T2, T4), 2 runways, 37 stands, taxi graph (254 nodes / 289 edges) embedded as `Taxi_Routes` with `edge_id` / `edge_type` / `length_m`, 1,348 zones, 305 POIs, 935 assets

### Risks (high → lower)

1. **No seed JSON** — must generate all operational fake data; must key IDs to real object names in the GLB.
2. **~545k triangles** — needs LOD (already have `*_LOD_Far`), hide furniture/baggage/roof by default, performance modes from Stage 2.
3. **Naming mismatch** with master prompt — resolve via adapter layer, not a forced model rename.
4. **Taxi path graph** lives in GLB extras, not a separate JSON — Stage 2/3 must extract graph from the loaded scene (or export once via `inspect-glb`).
5. **Estimated remote stands** (`Stand_Est_`*) — mark clearly in UI; do not treat as verified AAI data.
6. **Cross-platform packaging** (Tauri / Capacitor) deferred to Stage 10 — keep Vite web as primary until then.

---

## Stage checklist

### STAGE 0 — Plan & audit ✅

- [x] Read master prompt  
- [x] Inspect model folder / note missing `data/seed` and `public/models`  
- [x] Write `docs/PLAN.md`  
- [x] Write `docs/DATA_SPEC.md`  
- [x] Write `docs/BLENDER_EXPORT.md`  
- [x] Copy master prompt → `docs/MASTER_PROMPT.md`  
- [x] Start `CHANGELOG.md`  
- [x] Approved → Stage 1  

### STAGE 1 — Project skeleton ✅

- [x] Vite + React 18 + TS strict + Tailwind + Zustand + Zod + ESLint/Prettier + Vitest  
- [x] Folder layout per §5 of master prompt  
- [x] Desktop + mobile layout shells, dark theme tokens, empty module pages  
- [x] `DataSource` interface + `SimDataSource` stub + seed loader with clear Zod errors  
- [x] Zod schemas for all entities  
- [x] `scripts/generate-seed.ts` → `data/seed/` (+ mirror `public/data/seed/`)  
- [x] Copy GLB → `public/models/Chennai_Airport.glb` + Draco decoder → `public/draco/`  
- [x] Charts library choice: **Recharts** (installed; charts wired in later stages)  
- [x] `three` installed early for Draco runtime assets (R3F wiring in Stage 2)  
- [x] typecheck / lint / tests / production build pass  
- [x] Approved → Stage 2  

### STAGE 2 — 3D airport view ✅

- [x] Load GLB with Draco, progress bar  
- [x] Orbit/pan/zoom; presets: Tower, RWY 07/25, RWY 12/30, Terminals, Apron, Cargo  
- [x] Pick by walking up to `userData.type`; hover highlight; Html labels  
- [x] Hide `_Furniture_Fixtures`, `_Baggage_System`, `_Roof`; LOD far/near  
- [x] Performance modes Low/Med/High (DPR, lights, LOD distance)  
- [x] `scripts/inspect-glb.ts` (3,318 nodes; type counts match MODEL_INFO)  
- [x] Lazy-loaded 3D chunk; single WebGL context  
- [x] typecheck / tests / build pass  
- [x] Approved → Stage 3  

### STAGE 3 — Simulation engine ✅

- [x] Web Worker sim; clock play/pause/speed/seek; fixed seed  
- [x] Flight lifecycle FSM; procedural stand↔runway paths; one-aircraft-per-runway; gate assign  
- [x] Unit tests for FSM + runway rule + determinism (19 tests)  
- [x] Aircraft instancing in 3D; UI throttle ≤10 Hz  
- [x] typecheck / build pass  
- [x] Approved → Stage 4  

### STAGE 4 — Flight operations ✅

- [x] FIDS boards, flight strips, runway/gate Gantt, turnaround, OTP KPIs  
- [x] Bidirectional flight ↔ 3D highlight (boards/strips/Gantt ↔ aircraft/stand)  
- [x] Flight details panel with aircraft + turnaround bars  
- [x] Tests for OTP, gate conflicts, stand→flight selection (24 total)  
- [x] Approved → Stage 5  

### STAGE 5 — Terminal crowd & queues ✅

- [x] Zone headcounts from schedule; 3D + 2D heatmaps; forecasts; queue model  
- [x] Thresholds green/amber/red; +15/+60 min forecast; day history chart  
- [x] Queue wait model + “open another lane” suggestions  
- [x] Tests: crowd peak/clear, queue recommendation (27 total)  
- [x] Approved → Stage 6  

### STAGE 6 — Baggage ✅

- [x] Bag lifecycle sim (dep + arr) with history; mishandled/rush/hold  
- [x] Arrival belt allocation + live belt panel (flight, first/last bag, remaining)  
- [x] BHS flow diagram + throughput; bag tag/flight search  
- [x] KPIs: first/last bag avg, mishandled per 1000 pax, on-belt count  
- [x] Tests: history search, belt↔arrival match, determinism (32 total)  
- [x] Approved → Stage 7  

### STAGE 7 — Resources, weather, alerts ✅

- [x] Staff groups, equipment status, ground vehicles on the 3D map  
- [x] METAR panel; active runway from wind; 3D rain/fog  
- [x] Alert rules (equipment, crowd, queue, bags, delay, gate, runway, weather)  
- [x] Alert centre: filter, ack/resolve + session log, critical beep, fly-to camera  
- [x] Tests: forced Down fault → alert + terminals preset (38 total)  
- [x] Approved → Stage 8  

### STAGE 8 — Executive overview & replay ✅

- [x] KPI tiles with sparklines: flights, movements/hour, OTP, pax, security wait, bags, open alerts  
- [x] Totals share the same helpers as Flights, Terminal, Queues, and Baggage  
- [x] Day scrubber (05:00–23:00 IST) seeks the sim clock  
- [x] Hotspots jump to red/amber zones and open alerts in 3D  
- [x] Daily summary export (CSV + one-page PDF)  
- [x] Tests: module totals match overview; export contains those totals (42 total)  
- [x] Approved → Stage 9  

### STAGE 9 — Performance & polish

- [x] Aircraft and ground vehicles follow the GLB taxi graph and runway centerlines (no paths through terminal slabs or off the airfield)
- [x] Instanced aircraft/vehicles kept; LOD uses real terminal centres; modules lazy-loaded; sim UI still ≤ 10 Hz
- [x] Phone defaults to Low graphics; nav, clock, and settings in English + Tamil; focus rings and aria labels on those controls
- [x] Route cache and arc-length sampling so taxi motion stays smooth
- [x] Intelligent rendering: detail tiers (heavy/medium cull), adaptive FPS→graphics/DPR, no log-depth, cheaper pick/labels/materials
- [ ] Phone-size Chrome ≥ 30 fps and Lighthouse ≥ 80 — confirm on your machine (fps HUD shows `auto Low/Med` when adapted)  

### Before STAGE 10 — terminal crowd interaction

- [x] Click T1, T2, or T4 (building or its ring) to open one crowd card on that terminal
- [x] Occupancy colour pulses on the real floor zones of the selected terminal
- [x] The old floating check-in / security labels are gone

### STAGE 10 — Packaging

- [x] Tauri 2 (`src-tauri/`, `npm run tauri:dev` / `tauri:build`) — MSI + NSIS targets  
- [x] Capacitor 6 Android + iOS projects; splash/status bar; branded icons from `resources/icon.svg`  
- [x] `docs/BUILD.md` with web / Windows / Android / iOS commands  
- [x] Windows MSI + NSIS built (`src-tauri/target/release/bundle/…`)  
- [ ] Android debug APK — needs JDK 17 + Android SDK on this machine (`npm run android:apk`)  
- [x] iOS Xcode project at `ios/` (build on a Mac)  


### STAGE 11 (optional) — Live data stub

- [ ] `LiveDataSource` WebSocket + mock Node server  

---

## Dependency notes (initial)

| Package | Licence | Why |
|---|---|---|
| react, react-dom, vite | MIT | UI + build |
| typescript | Apache-2.0 | Strict TS |
| three, @react-three/fiber, @react-three/drei | MIT | 3D |
| zustand | MIT | Domain stores |
| zod | MIT | Seed/API validation |
| tailwindcss | MIT | Styling |
| recharts | MIT | Charts (default pick) |
| vitest | MIT | Unit tests |
| @gltf-transform/core, @gltf-transform/extensions | MIT | Dev-only: read Draco GLB to export taxi centerlines |
| draco3dgltf | Apache-2.0 | Dev-only Draco decoder for that export |
| playwright | Apache-2.0 | Smoke UI (later stages) |
| @tauri-apps/api, @tauri-apps/cli | Apache-2.0 / MIT | Stage 10 Windows |
| @capacitor/core, cli, android, ios | MIT | Stage 10 mobile |
| @capacitor/splash-screen, status-bar | MIT | Native splash / status bar |

---

## Questions for you (non-blocking unless marked)

See end of Stage 0 report in chat. Prefer **approve Stage 0** and answer in the next message; Stage 1 will proceed with documented defaults if unanswered.
