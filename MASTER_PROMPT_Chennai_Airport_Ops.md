# MASTER PROMPT — Chennai Airport (MAA) Operations Digital Twin

> **How to use this file in Cursor**
> 1. Put this file in your project at `docs/MASTER_PROMPT.md`.
> 2. Put your Blender export at `public/models/` and your fake data at `data/seed/` (see Section 6).
> 3. Open Cursor Agent and send: **"Read docs/MASTER_PROMPT.md fully. Write the plan to docs/PLAN.md, then do STAGE 0 only. Stop and wait for me."**
> 4. After each stage passes its checks, send: **"Stage N passed. Do STAGE N+1 only."**
> Never ask Cursor to build everything at once. One stage per run.

---

## 1. ROLE AND GOAL

You are a senior full-stack engineer and 3D/real-time UI specialist. Build a **cross-platform airport operations dashboard ("digital twin") for Chennai International Airport (IATA: MAA)**.

The look and feel is inspired by browser tower simulators such as TWR CTRL: a live 3D airport view in the centre, dark control-room theme, side panels with flight strips and lists, fast and smooth, runs in a browser with nothing to install. **Do not copy any code, art, sounds or branding from any existing game.** Everything is original.

Unlike a game, this app is an **operations monitoring tool**: it shows the whole airport live — aircraft, gates, runways, terminal crowds, queue times, baggage, staff, alerts — all driven by a simulation engine that reads my fake data.

### Target platforms (one codebase)
| Platform | Delivery |
|---|---|
| Web | Static site (Vite build) |
| Windows | Desktop app via **Tauri 2** (`.msi` / `.exe`) |
| Android | **Capacitor** (`.apk` / `.aab`) |
| iOS / iPad | **Capacitor** (Xcode project; needs a Mac to build) |

---

## 2. TECH STACK (use exactly this unless you explain why in PLAN.md)

- **Language:** TypeScript (strict mode)
- **UI:** React 18 + Vite
- **3D:** three.js via `@react-three/fiber` + `@react-three/drei` (GLTF loading, camera controls, instancing, `Html` labels)
- **State:** Zustand (one store per domain: flights, terminal, baggage, alerts, sim clock, UI)
- **Styling:** Tailwind CSS + CSS variables for theme tokens
- **Charts:** Apache ECharts (`echarts-for-react`) or Recharts — pick one and use it everywhere
- **Heatmaps on 3D floors:** custom shader or `DataTexture` on a floor plane
- **Simulation:** runs in a **Web Worker** so the UI never freezes
- **Data validation:** Zod schemas for every data file
- **Testing:** Vitest (logic), Playwright (smoke test of UI)
- **Packaging:** Tauri 2 (Windows), Capacitor 6+ (Android/iOS)
- **Lint/format:** ESLint + Prettier

Rules:
- No backend in v1. All data is local fake data + simulation. But design a `DataSource` interface so a real API/WebSocket can replace the simulator later without touching UI code.
- Must run offline.
- Must hit **60 fps on a mid-range laptop** and **30 fps on a mid-range Android phone**.

---

## 3. FEATURE MODULES

Build these as separate modules (folder per module). Each one reads from the store; none talk to each other directly.

### 3.1 Live 3D Airport View (the centre of the app)
- Load my Blender model of Chennai airport (`.glb`).
- Orbit / pan / zoom camera; preset camera buttons: **Tower view, Runway 07/25, Runway 12/30, Terminals, Apron, Cargo**. Smooth camera fly-to animations.
- Aircraft as instanced meshes (or simple low-poly GLBs) moving along taxiway/runway paths from the data. Labels above each aircraft: callsign, type, status. Click an aircraft → details panel.
- Colour-coded overlays you can switch on/off: runway occupancy, gate status, crowd heatmap, baggage belt status, alerts.
- Day/night lighting driven by the simulation clock.
- Click any named object (gate, belt, checkpoint, terminal) → opens its details panel. This works by **object names in the Blender file** (see Section 6).

### 3.2 Flight Operations
- Arrivals and departures boards (FIDS-style): flight no., airline, origin/destination, STA/STD, ETA/ETD, gate, stand, status (Scheduled, Boarding, Delayed, Departed, Landed, Cancelled, Diverted).
- **Flight strips panel** (tower style) grouped by phase: Inbound → Landing → Taxi-in → At gate → Pushback → Taxi-out → Take-off.
- Runway usage timeline (Gantt) for both runways.
- Gate & stand allocation Gantt chart with conflict highlighting.
- Turnaround tracker per aircraft: deboarding, cleaning, catering, fuelling, baggage, boarding — each a progress bar with on-time/late colour.
- On-time performance %, average delay, delay causes chart.

### 3.3 Terminal Crowd Monitoring
- Per terminal and per zone (kerb, check-in, security, immigration, gates, food court, arrivals hall): live headcount, capacity, % full.
- **Heatmap** of crowd density drawn on terminal floors in 3D, plus a 2D floor-plan mode.
- Thresholds: green < 60%, amber 60–85%, red > 85%. Red zones raise an alert.
- 15-minute and 60-minute **crowd forecast** based on upcoming flight schedule (simple model: passengers per flight × arrival-time curve).
- Historical chart for the day (headcount over time per zone).

### 3.4 Queue & Wait Times
- Live wait time and queue length for: check-in counters, bag drop, security lanes, emigration/immigration, boarding gates, taxi/cab stand.
- Number of open counters/lanes vs recommended (simple rule: recommended = ceil(arrival rate / service rate)).
- "Open another lane" suggestion when wait > target (target configurable, default 15 min).

### 3.5 Baggage Monitoring
- Every bag has an ID, flight, status: Checked-in → Screening → Sorting → Loaded → In-flight → Unloaded → On belt → Collected, plus Mishandled / Rush / Hold.
- Arrival belts: which flight on which belt, first bag / last bag time, bags remaining.
- Baggage handling system (BHS) flow diagram (Sankey or node graph) with throughput per minute and jam/fault alerts.
- Search a bag by tag number or flight.
- KPIs: first-bag delivery time, last-bag time, mishandled rate per 1000 passengers.

### 3.6 Resources & Ground Handling
- Staff on duty by area and role; ground vehicles (tugs, buses, fuel trucks, belt loaders) shown on the 3D map with status.
- Equipment status: jet bridges, escalators, lifts, X-ray machines, belts — Up / Down / Maintenance.

### 3.7 Alerts & Incident Centre
- Single alert feed, filter by severity (Info / Warning / Critical) and area.
- Alert types: gate conflict, runway incursion risk (two aircraft on runway), overcrowding, long queue, baggage jam, equipment down, weather, flight delay > threshold.
- Click alert → camera flies to the location in 3D, related panel opens.
- Acknowledge / resolve with a note; incident log kept in session.
- Optional sound for critical alerts (original sounds only).

### 3.8 Weather & Environment
- Fake METAR-style panel: wind direction/speed, visibility, temperature, rain, active runway. Wind drives which runway direction is "active".
- Visual rain/fog effect in 3D when weather data says so.

### 3.9 Executive Overview (home screen)
- KPI tiles: flights today, movements/hour, on-time %, passengers in terminals now, avg security wait, bags processed, open alerts.
- Small sparkline trends on each tile.
- Mini 3D view or map with hotspots.

### 3.10 Time Control & Replay
- Simulation clock with Play / Pause / speed (1×, 2×, 5×, 10×, 60×) and a scrubber over the day.
- Jump to any time; all panels update consistently (deterministic simulation with a fixed random seed).

### 3.11 Settings
- Theme (dark control-room default, light), units, thresholds, language (English + Tamil labels ready via i18n file), performance mode (Low / Medium / High graphics).

---

## 4. LAYOUT AND DESIGN

- **Desktop / Windows / tablet landscape:** top bar (airport name, sim clock, weather, alert counter) · left rail (module navigation icons) · centre 3D view · right panel (context details, lists) · bottom drawer (timelines/flight strips, collapsible).
- **Phone:** bottom tab bar (Overview, 3D, Flights, Terminal, Baggage, Alerts). 3D view full-screen with a swipe-up sheet for details. Default to Low graphics on phones.
- Dark theme: near-black navy background, muted panels, one accent colour, status colours green/amber/red used **only** for status. Monospace font for times and callsigns.
- Every panel must have empty, loading and error states.
- Touch-friendly: minimum 44 px tap targets.
- Accessible: keyboard navigation on desktop, colour is never the only signal (add icons/text).

---

## 5. ARCHITECTURE

```
/src
  /app            routing, layout shells (desktop + mobile)
  /core
    /sim          simulation engine (runs in Web Worker)
    /data         DataSource interface, SimDataSource, (future) LiveDataSource
    /schemas      Zod schemas + TS types
    /store        Zustand stores
    /utils
  /three          scene, model loader, camera presets, overlays, aircraft instancing
  /modules
    /overview /flights /terminal /queues /baggage /resources /alerts /weather /settings
  /components     shared UI (Panel, KpiTile, StatusBadge, DataTable, Gantt...)
  /i18n
/public/models    airport.glb (+ textures)
/data/seed        my fake data (JSON/CSV)
/src-tauri        Windows app
/android /ios     Capacitor projects
/docs             MASTER_PROMPT.md, PLAN.md, DATA_SPEC.md, BLENDER_EXPORT.md
```

**Data flow:** seed files → Zod validation → simulation worker (ticks every sim-second, emits diffs) → stores → UI + 3D. The UI never computes simulation logic.

**DataSource interface** (must exist from Stage 1):
```ts
interface DataSource {
  start(): void; stop(): void;
  setSpeed(x: number): void; seek(time: Date): void;
  subscribe(topic: 'flights'|'aircraft'|'zones'|'queues'|'bags'|'resources'|'alerts'|'weather', cb: (payload: unknown) => void): () => void;
}
```

---

## 6. MY ASSETS (read and adapt to them)

### 6.1 Blender model
- I will export from Blender as **glTF Binary (.glb)**, Y-up, apply transforms, meters as units.
- Create `docs/BLENDER_EXPORT.md` telling me exactly how to export (Draco compression, texture size limits ≤ 2048 px, separate low-detail version for mobile).
- **Object naming convention** the app relies on — tell me if my model's names don't match and give me a rename script (Blender Python) to fix them:
  - `RWY_07_25`, `RWY_12_30`
  - `TWY_<name>` (taxiways)
  - `GATE_<id>`, `STAND_<id>`
  - `TERM_<id>` (e.g. `TERM_T1`), `ZONE_<terminal>_<zone>` (floor area planes for heatmaps)
  - `BELT_<id>` (arrival belts), `CHK_<id>` (security checkpoints), `CI_<id>` (check-in islands)
  - `TOWER`, `CARGO_<id>`
  - Paths: `PATH_<from>_<to>` as curves/empties, or provide a JSON path file instead.
- Write a small script `scripts/inspect-glb.ts` that lists all node names in my GLB so we can map them.

### 6.2 Fake data
- First, **inspect whatever is in `/data/seed`** and write `docs/DATA_SPEC.md` describing what you found.
- Map my files to these entities (create Zod schemas): `Flight`, `Aircraft`, `Gate`, `Stand`, `Runway`, `Terminal`, `Zone`, `QueuePoint`, `Bag`, `Belt`, `Staff`, `Vehicle`, `Equipment`, `WeatherObs`, `Alert`.
- If any field the app needs is missing, **generate it** with a seeded generator (`scripts/generate-seed.ts`) — don't ask me to hand-write it. Keep my original files untouched.
- Use realistic MAA context: two runways **07/25** and **12/30**, Indian domestic + international airlines, IST timezone, passenger and bag numbers in a realistic range for a busy Indian metro airport. Use terminal names from my data.

---

## 7. BUILD STAGES

Do **one stage per run**. At the end of every stage: run lint, type-check and tests; update `docs/PLAN.md` with a checklist; tell me what to look at and how to run it. Do not start the next stage until I say so.

**STAGE 0 — Plan & audit (no feature code)**
- Read this whole prompt. Inspect `/public/models` and `/data/seed`.
- Write `docs/PLAN.md` (stages, tasks, risks), `docs/DATA_SPEC.md`, `docs/BLENDER_EXPORT.md`.
- List any questions you have about my data or model. ✅ Done when the docs exist and I approve.

**STAGE 1 — Project skeleton**
- Vite + React + TS + Tailwind + Zustand + ESLint/Prettier + Vitest.
- Desktop and mobile layout shells, navigation, dark theme tokens, empty module pages.
- Zod schemas + DataSource interface + seed loader with validation errors shown clearly.
- ✅ `npm run dev` shows the app shell on desktop and phone-sized window; tests pass.

**STAGE 2 — 3D airport view**
- Load the GLB, camera controls, camera presets with fly-to, object picking by name, hover highlight, labels, performance modes, loading progress bar.
- `scripts/inspect-glb.ts`.
- ✅ Model loads, I can click a gate and see its name; ≥ 50 fps on desktop.

**STAGE 3 — Simulation engine**
- Web Worker, sim clock, speed/pause/seek, seeded randomness, flight lifecycle state machine (Inbound → … → Departed), aircraft movement along paths, runway occupancy rule (one aircraft per runway), gate assignment.
- Unit tests for the state machine and runway rule.
- ✅ Aircraft move in 3D according to schedule; time controls work; replaying the same time gives the same result.

**STAGE 4 — Flight operations module**
- Arrivals/departures boards, flight strips, runway & gate Gantt charts, turnaround tracker, OTP KPIs, aircraft details panel.
- ✅ Clicking a flight anywhere highlights it in 3D and vice versa.

**STAGE 5 — Terminal crowd & queues**
- Passenger flow model from schedule, zone headcounts, 3D + 2D heatmaps, thresholds, forecasts, queue/wait-time model, lane recommendations.
- ✅ Crowd builds up before departure peaks and clears after; heatmap colours match numbers.

**STAGE 6 — Baggage**
- Bag lifecycle simulation, belts allocation, BHS flow diagram, bag search, mishandled bags, KPIs.
- ✅ Searching a bag tag shows its full history; belt panel matches arriving flights.

**STAGE 7 — Resources, weather, alerts**
- Staff/vehicles/equipment, weather panel + 3D rain/fog, active runway from wind, alert rules engine, alert centre with fly-to, acknowledge/resolve, sounds.
- ✅ Forcing a fault in seed data produces the right alert and camera jump.

**STAGE 8 — Executive overview & replay**
- KPI tiles with sparklines, hotspots, day scrubber, daily summary export (CSV + PDF).
- ✅ Overview numbers equal the totals shown in each module.

**STAGE 9 — Performance & polish**
- Instancing, LOD, texture compression, lazy-load modules, memoised selectors, throttle store updates (UI at ≤ 10 Hz, 3D at frame rate), mobile Low mode, accessibility pass, i18n (English + Tamil labels).
- ✅ Phone-size Chrome emulation ≥ 30 fps in Low mode; Lighthouse performance ≥ 80.

**STAGE 10 — Packaging**
- Tauri 2 Windows build (`.msi`), Capacitor Android (`.apk` debug + `.aab` release instructions), Capacitor iOS project with Mac build steps.
- App icons and splash screen (original design), offline support.
- `docs/BUILD.md` with exact commands for each platform.
- ✅ Windows installer runs; APK installs on an Android phone; iOS project opens in Xcode.

**STAGE 11 (optional) — Live data ready**
- `LiveDataSource` stub using WebSocket with the same topics, and a tiny Node mock server, so real feeds can be plugged in later.

---

## 8. RULES FOR YOU (CURSOR)

1. Follow the stages in order. **One stage per run. Stop and report.**
2. Before writing code in a stage, list the files you will create/change.
3. Never delete or rewrite my Blender files or my seed data.
4. Keep components small (< 250 lines). Put logic in `/core`, not in components.
5. No `any` types. Validate all external data with Zod.
6. Write tests for every simulation rule.
7. If something in my data/model doesn't match this prompt, **adapt the code and document it** in DATA_SPEC.md — don't stop to ask unless it blocks the stage.
8. Keep a `CHANGELOG.md` updated each stage.
9. Use only open-source libraries with permissive licences (MIT/Apache/BSD). Note each new dependency and why.
10. Don't use real airline logos or real passenger data. All passenger/bag data is synthetic.
11. If a stage is too big for one run, split it into 3a/3b and tell me.

---

## 9. DEFINITION OF DONE (whole project)

- One codebase runs as web, Windows app, Android app and iOS app.
- Live 3D Chennai airport with moving aircraft driven by the simulation.
- All modules in Section 3 working with my data and linked to each other (click in one place → highlight everywhere).
- Time controls and replay are deterministic.
- Smooth on desktop and mid-range phones.
- Docs: PLAN, DATA_SPEC, BLENDER_EXPORT, BUILD, CHANGELOG.
