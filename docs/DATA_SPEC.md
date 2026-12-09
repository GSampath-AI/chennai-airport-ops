# DATA_SPEC — Chennai Airport (MAA) Operations Digital Twin

**Last updated:** 2026-12-09  
**Seed folder:** `data/seed/` — **not present at Stage 0** (removed 8 Dec 2026). All operational datasets will be **generated** in Stage 1 from model metadata + realistic MAA defaults. Original Blender/GLB files are never modified.

---

## 1. What was found on disk

| Location | Contents |
|---|---|
| `data/seed/` | **Empty / missing** |
| `model/Chennai_Airport.glb` | Geometry + hierarchy + `userData` (glTF extras) for terminals, floors, zones, POIs, assets, stands, runways, taxi routes |
| `model/MODEL_INFO.md` | Authoritative inventory, coordinates, naming, React usage notes |

Former separate layers (`taxi_graph.json`, GeoJSON/CSV, React viewer) were deleted by design. **Taxi network and entity metadata remain inside the GLB.**

---

## 2. Model-derived entities (source of truth for IDs)

IDs used in seed JSON **must match** object names / `userData` fields in the GLB so picking and overlays work.

| Entity | Model source | Example IDs |
|---|---|---|
| Terminal | `userData.type === 'terminal'` | `Terminal_1`, `Terminal_2`, `Terminal_4` (app labels: T1, T2, T4) |
| Floor | `type: floor` | `T2_L2_Departure` |
| Zone | `type: zone` + `id` / name | `T2_L2_Departure_Z001` |
| POI | `type: poi` | `…_POI_Security_01`, check-in, baggage claim, boarding gates |
| Asset / Equipment | `type: asset` | `T2-L2-AHU-003`, lifts `T2-LFT-L13`, escalators `T2-ESC-ESC24` |
| Runway | `type: runway` | `Runway_07_25`, `Runway_12_30` |
| Taxiway surface | `type: taxiway` | `Taxiway_01` … |
| Taxi graph edge | `type: taxi_route` | strips with `edge_id`, `edge_type`, `length_m` |
| Stand | `type: stand` | `Stand_T1_Bay_19`, `Stand_T2_Bay_UNNUMBERED_FLB`, `Stand_Est_Cargo_East_01`, `Stand_Est_North_*` (exact GLB names via `npm run inspect:glb`) |
| Aerobridge | `type: aerobridge` | `Aerobridge_T1_Bay_19` |
| Apron | `type: apron` | `Apron_Terminals`, `Apron_Cargo_East`, … |

### Functional zones for crowd/queues (from POI / zone `function`)

Map POI categories → app modules:

| App concept | Model cues |
|---|---|
| Security checkpoint | POI category Security / zone function Security |
| Immigration / emigration | Immigration |
| Check-in / bag drop | Check_In |
| Baggage claim belt | Baggage claim POIs (11) → synthetic `BELT_*` IDs linked to POI |
| Boarding gate | Boarding_Gate / Bus_Gate / Entry_Gate names |
| Food court / retail | Shops / Retail / F&B |
| Customs | Customs |

---

## 3. Naming map (master prompt ↔ actual model)

The app **adapts to the model**. Prompt names are aliases only.

| Master prompt | Actual model | Adapter |
|---|---|---|
| `RWY_07_25` | `Runway_07_25` | alias map in `core/data/modelIds.ts` |
| `RWY_12_30` | `Runway_12_30` | same |
| `TWY_<name>` | `Taxiway_##` + `Taxi_Routes` edges | prefer edge graph for movement |
| `GATE_<id>` | Boarding/Entry/Bus gate POI names + bay | resolve via stand/bay + POI |
| `STAND_<id>` | `Stand_T1_Bay_19`, `Stand_Est_*` | use exact stand object name |
| `TERM_T1` | `Terminal_1` / floors `T1_*` | normalize display code T1/T2/T4 |
| `ZONE_<term>_<zone>` | `{floor}_Z###` | use zone `id` |
| `BELT_<id>` | No `BELT_*` meshes | generate seed belts bound to baggage-claim POI positions |
| `CHK_<id>` | Security POIs | generate from POI list |
| `CI_<id>` | Check-in POIs | generate from POI list |
| `TOWER` | May be absent as named object | camera preset uses fixed world position near airside |
| `CARGO_<id>` | `Apron_Cargo_East` (+ site) | cargo camera → apron centroid |
| `PATH_<from>_<to>` | `Taxi_Routes` + `edge_id` | extract graph in Stage 2/3; optional `data/seed/taxi_graph.json` export |

Optional Blender Python rename script will live at `scripts/blender_rename_to_prompt.py` **only if you request prompt-style names**; default is **no rename**.

---

## 4. Seed files to generate (Stage 1)

All under `data/seed/`. Originals in `model/` untouched.

| File | Purpose |
|---|---|
| `meta.json` | Airport code MAA, timezone `Asia/Kolkata`, sim day date, random seed |
| `runways.json` | 07/25, 12/30 lengths/headings from model userData |
| `stands.json` | 37 stands from model; flags `contact`, `verified`, `estimated` |
| `gates.json` | Logical gates linked to stands / boarding POIs |
| `terminals.json` | T1, T2, T4 |
| `zones.json` | Subset of zones used for crowd sim (function-tagged + major halls); full 1,348 available from GLB for picking |
| `queue_points.json` | Check-in, security, immigration, belts, cab stand — positions from POI centroids |
| `flights.json` | One busy IST day: domestic + international carriers (synthetic callsigns, no real PII) |
| `aircraft.json` | Fleet types (A320, B738, ATR, widebody subset) linked to flights |
| `bags.json` | Bags per flight with lifecycle states |
| `belts.json` | Arrival belts mapped to baggage-claim POIs |
| `staff.json` | On-duty counts by area/role |
| `vehicles.json` | Tugs, buses, fuel trucks, belt loaders (positions on apron) |
| `equipment.json` | Subset of assets (jet bridges, lifts, escalators, X-ray, belts) with Up/Down/Maintenance |
| `weather.json` | Hourly METAR-like obs for the sim day |
| `paths.json` / `taxi_graph.json` | Optional export of taxi nodes/edges if not only read from GLB |
| `alerts.seed.json` | Optional forced faults for Stage 7 demos |

### Realistic MAA defaults (generator)

- Timezone: IST (`Asia/Kolkata`)  
- Runways: **07/25** (3,661 m), **12/30** (2,890 m)  
- Airlines: synthetic codes inspired by common Indian metro mix (e.g. AI, 6E, SG, UK, IX, international partners) — **no logos**  
- Pax/bags: busy-day ranges for a large Indian metro airport; peaks morning/evening  
- Deterministic: single `seed` integer in `meta.json`

---

## 5. Zod entity schemas (to implement Stage 1)

Target TypeScript types (fields may grow; all external JSON validated):

- `Flight` — flightNo, airline, origin, destination, STA/STD, ETA/ETD, gateId, standId, status, terminal, aircraftId  
- `Aircraft` — id, type, registration (synthetic), position path state  
- `Gate`, `Stand`, `Runway`, `Terminal`, `Zone`  
- `QueuePoint` — id, kind, locationRef, openLanes, serviceRatePerMin, targetWaitMin  
- `Bag` — tag, flightId, status, beltId?, history[]  
- `Belt` — id, poiRef, terminal, currentFlightId?  
- `Staff`, `Vehicle`, `Equipment`  
- `WeatherObs` — time, windDir, windKt, visibilityM, tempC, precip, activeRunwayHint  
- `Alert` — id, severity, area, type, message, locationRef, ack?  

`DataSource` topics: `flights` | `aircraft` | `zones` | `queues` | `bags` | `resources` | `alerts` | `weather`.

---

## 6. Coordinate / movement notes

- Units: metres; Y-up (glTF).  
- Lat/lon ↔ scene: formulas in `model/MODEL_INFO.md` §5 (metro station anchor).  
- Aircraft heading: true track + 20.5° scene north offset.  
- Movement: Dijkstra on taxi graph edges (`edge_id`); snap to nearest strip; stand lead-ins named after stand objects.
- `npm run extract:taxi` writes `data/seed/taxi_graph.json` (and the public mirror) from the GLB: taxi centerlines, stand points, runway centerlines, terminal footprints. Ground aircraft and vehicles stay on that pavement and stop short of terminal floor slabs. Seed ids `Stand_Est_01`–`24` map onto the model `Stand_Est_*` stands; `Stand_T2_Unnumbered` maps to `Stand_T2_Bay_UNNUMBERED_FLB`.

---

## 7. Gaps and how we fill them

| Gap | Resolution |
|---|---|
| No seed JSON | `scripts/generate-seed.ts` |
| No `BELT_*` / `CHK_*` / `CI_*` mesh names | Synthetic IDs bound to POI centroids |
| No named `TOWER` | Fixed camera preset |
| Taxi graph only in GLB | Extract at load and/or export JSON once via inspect script |
| Remote stands estimated | `estimated: true` in seed + UI badge |
| Gate number ambiguities (AAI open questions) | Document in UI as unverified where model says so |

---

## 8. Confidentiality

Model derived from AAI as-built drawings. Seed data is **synthetic**. Do not publish the model publicly; share only through authorised channels.
