# Changelog

## [Stage 10] — 2026-12-09

### Added
- Tauri 2 Windows shell (`src-tauri/`) with MSI + NSIS bundle targets (`npm run tauri:build`)
- Capacitor 6 Android and iOS projects; splash screen + status bar plugins
- Original app icon / splash art under `resources/`; `npm run icons` regenerates platform sizes
- `docs/BUILD.md` with exact commands for web, Windows, Android APK/AAB, and iOS/Xcode

## [Unreleased] — intelligent 3D rendering

### Changed
- 3D view drops zones, POIs, assets, railings, stairs, columns, doors, and glazing until the camera is close (or a terminal is focused), so the default airfield view draws far fewer meshes
- Adaptive quality watches FPS and temporarily lowers effective graphics / DPR when frames drop below ~28, then climbs back toward the Settings choice
- Disabled logarithmic depth buffer; tighter DPR caps; High-only antialias; basic materials for aircraft/vehicles
- Hover picking is throttled and skipped on Low; aircraft Html labels limited; rain particle count cut
- Static GLB matrices frozen after load

## [Unreleased] — terminal crowd interaction

### Changed
- Crowd figures no longer float as separate labels over the airfield. Click a terminal building (or the ring on T1, T2, or T4) to open one card with check-in, security, arrivals, and the other zone levels.
- The selected terminal’s floor zones take on the green / amber / red occupancy colour and pulse. Choosing a row in the card emphasises that part of the building.

## [Stage 9] — 2026-12-09

### Fixed
- Aircraft and ground vehicles were using approximate coordinates, so they cut through the terminals and sat in the water. Taxi, pushback, parking, landing and take-off now follow the model’s taxiway graph and runway centerlines. Parking stops short of the terminal walls. Vehicles sit on taxiway and taxilane points.

### Added
- `data/seed/taxi_graph.json` from `npm run extract:taxi` (Draco GLB → centerlines, stand points, runway centerlines, terminal footprints)
- English / Tamil language switch in Settings (navigation, clock, settings labels)
- Lazy-loaded module pages
- Low graphics as the default on phone-width screens
- Keyboard focus rings and labels on the module rail, clock, and settings

## [Stage 8] — 2026-12-09

### Added
- Executive overview KPIs with sparklines (flights, movements/hour, on-time %, passengers, security wait, bags processed, open alerts)
- Shared metric helpers so those totals match Flights, Terminal, Queues, and Baggage
- Day scrubber under the clock (05:00–23:00 IST) that seeks the simulation
- Hotspot list for busy zones and open alerts, with the existing camera jump
- Daily summary download as CSV and a one-page PDF (no extra library)

## [Stage 7] — 2026-12-09

### Added
- Resource panels: staff on duty by area/role, equipment Up/Down/Maintenance, ground vehicles
- Vehicles drawn on the 3D apron (instanced), coloured by status
- Weather observation follows the sim clock; active runway chosen into the wind
- 3D rain streaks and fog when the observation says rain or low visibility
- Alert rules engine in the sim snapshot (equipment faults, overcrowding, long queues, baggage jam, delays, gate conflicts, runway incursion, weather)
- Alert centre with severity/area filters, acknowledge/resolve notes, session incident log, original critical beep
- Fly-to: alert opens the 3D view and jumps the camera (forced X-ray Down fault → terminals preset)

## [Stage 6] — 2026-12-09

### Added
- Bag lifecycle simulation (departure: check-in → loaded → in-flight; arrival: unload → belt → collected)
- Deterministic mishandled / rush / hold exceptions
- Arrival belt allocation by terminal; live belt panel with first/last bag times
- BHS stage flow + throughput bars; bag search by tag / flight with full history
- Baggage KPIs (first/last bag averages, mishandled per 1000 pax)
- Live `bags` topic from sim worker; unit tests for search history + belt matching

## [Stage 5] — 2026-12-09

### Added
- Passenger flow model from flight schedule → zone headcounts / occupancy %
- 15- and 60-minute crowd forecasts; hourly history chart (Recharts)
- 2D floor-plan heatmap (Terminal module) with green/amber/red thresholds
- 3D crowd heatmap panels + mesh tint when zone names resolve
- Queue/wait model with recommended lanes and “open another lane” suggestions
- Live zone/queue topics from the sim worker snapshot

## [Stage 4] — 2026-12-09

### Added
- Flight ops module tabs: FIDS boards, runway timeline, gate/stand Gantt, OTP & delays
- Turnaround tracker (deboarding → boarding) in flight details
- Enhanced flight strips with selection highlight
- Bidirectional sync: select flight → amber aircraft + camera fly-to + stand highlight; click stand/aircraft → flight details
- Recharts delay-cause bar chart; OTP KPI tiles
- Unit tests for OTP, Gantt conflicts, stand→flight selection

## [Stage 3] — 2026-12-09

### Added
- Simulation engine in `src/core/sim/` (lifecycle FSM, runway slot allocator, path sampling)
- Web Worker (`simWorker.ts`) driven by `SimDataSource` — play/pause/speed/seek
- Deterministic snapshots: same seek time → identical state
- Instanced aircraft layer in 3D with callsign labels; click selects flight
- Top bar **09:00** seek shortcut; auto-play on boot
- Tests: lifecycle, runway non-overlap, engine determinism

### Notes
- Paths are procedural stand↔runway polylines (GLB taxi-graph snap can refine later)
- Parked aircraft shown sparsely so the GPU stays healthy

## [Stage 2] — 2026-12-09

### Added
- Live 3D view (`src/three/*`) with Draco GLB load, progress overlay, FPS HUD
- Orbit controls + fly-to camera presets (Tower, RWY 07/25, RWY 12/30, Terminals, Apron, Cargo)
- Object picking via `userData.type` walk-up; hover emissive highlight; Html name label
- Right panel shows picked object name + extras
- LOD far/near terminal switching; hide furniture / baggage / roof by default
- Graphics mode affects DPR, AA, lights, LOD distance
- `npm run inspect:glb` lists 3,318 nodes / type counts from GLB JSON (no mesh decode)

### Dependencies
| Package | Why |
|---|---|
| `@react-three/fiber` | React Three renderer |
| `@react-three/drei` | GLTF/Draco helpers, OrbitControls, Html, useProgress |

## [Stage 1] — 2026-12-09

### Added
- Vite + React 18 + TypeScript (strict) + Tailwind + Zustand + Zod + Vitest + ESLint/Prettier
- App shells: desktop (top bar / left rail / centre / right panel / bottom strips) and mobile tab bar
- Dark control-room theme tokens (+ light theme toggle in Settings)
- Empty/stub module pages: overview, 3D placeholder, flights, terminal, queues, baggage, resources, alerts, weather, settings
- Zod schemas for all seed entities + `SeedBundleSchema`
- `DataSource` interface + `SimDataSource` stub + validated `loadSeedBundle()`
- `scripts/generate-seed.ts` — synthetic MAA day (420 flights, stands/gates/zones/queues/bags/weather/alerts)
- Seed written to `data/seed/` and mirrored to `public/data/seed/`
- `public/models/Chennai_Airport.glb` + `public/draco/` (originals in `model/` untouched)
- EN + TA i18n label files (switch UI later)
- Unit tests for seeded RNG, schemas, and generated seed validation

### Dependencies (new)
| Package | Why |
|---|---|
| react, react-dom, vite | App shell |
| zustand | Domain stores |
| zod | Seed validation |
| tailwindcss | Styling |
| recharts | Charts (later stages) |
| three | Draco assets now; R3F in Stage 2 |
| vitest, eslint, prettier, tsx | Tooling |

## [Stage 0] — 2026-12-09

### Added
- `docs/MASTER_PROMPT.md`, `docs/PLAN.md`, `docs/DATA_SPEC.md`, `docs/BLENDER_EXPORT.md`
- Initial changelog

### Notes
- Model under `model/`; naming adapted in app (no Blender rename).
