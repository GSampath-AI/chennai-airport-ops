# Chennai International Airport – 3D Digital Twin Model

Complete reference for the model in this folder: what it contains, where every part came from, how accurate it is, how it is organised, and how to use it in a React web page.

---

## 1. Folder contents

```
model/
├─ MODEL_INFO.md            ← this document
├─ Chennai_Airport.blend    10.4 MB  editable Blender source (Blender 5.3) – the master file
├─ Chennai_Airport.glb       4.8 MB  web / React format (glTF 2.0, Draco-compressed) – keeps tree, colours, all userData
├─ Chennai_Airport.fbx      14.2 MB  for Unity, Unreal, 3ds Max, Maya, Revit/Navisworks – keeps tree and custom properties
├─ Chennai_Airport.obj      41.0 MB  universal mesh format (any 3D tool)
└─ Chennai_Airport.mtl               colours for the .obj – keep it next to the .obj
```

| Format | Object tree | Colours | userData / properties | Best for |
|---|---|---|---|---|
| BLEND | yes | yes | yes | editing the model |
| GLB | yes | yes | yes (glTF extras) | **the React web page** |
| FBX | yes | yes (some POI pins may show a default colour) | yes (custom properties) | game engines, Autodesk tools |
| OBJ + MTL | no – flat list of named objects | yes | no | any tool, last-resort backup |

All four were exported from the same saved model (3,320 objects). Hidden-by-default parts (roof, furniture, baggage, far-view shells) are included in every file.

**Removed on 8 Dec 2026 at the user's request:** the split web GLBs, the GeoJSON / CSV data layers, `taxi_graph.json`, the checklist report, React code, the viewer, renders and all stage backups. Everything they held can be regenerated from `Chennai_Airport.blend`: the taxi network is still in the model as `Airside › Taxi_Routes` (each strip carries `edge_id`, `edge_type`, `length_m`), and every zone, POI, asset and stand still carries its data on the object.

---

## 2. What is in the model

| Item | Count | Notes |
|---|---|---|
| Terminals | 3 | T1, T2, T4 |
| Floors | 14 | T1: L0 Arrival, L1 Mezzanine, L2 Departure, L3 VIP · T2: B2 Basement, B1 Basement Loft, L0 Arrival, L1 Mezzanine, L2 Departure, L3 CIP · T4: L0 Arrival, L1 Mezzanine, L2 Departure, L3 CIP |
| Building parts per floor | up to 12 | Floor_Slab, Facade, Walls, Envelope, Glazing, Columns, Doors, Stairs_Escalators_Lifts, Railings, Furniture_Fixtures, Baggage_System, Zones |
| Floor zones (rooms / halls) | 1,348 | each a separate clickable object; 103 tagged with a function (Security, Immigration, Check_In …) |
| Points of interest | 305 | Toilets 92, Shops/Retail/F&B 61, Security 38, Lounges 24, Prayer/Medical 18, Check-in 14, Baggage claim 11, Bus gates 10, Immigration 9, Customs 9, Boarding gates 8, Entry gates 6, Help desks 3, Exit gates 2 |
| Assets (equipment / plant) | 935 | HVAC 414, Fire safety 226, Electrical 157, Vertical transport 129, IT/comms 9 |
| Aerobridges (contact gates) | 11 | T1 bays 19–25 (7), T4 bays 35–36 (2), T2 bay 26 + 1 unnumbered bridge (2) |
| Aircraft stands | 37 | 11 contact (verified) · 2 labelled, unverified (T4 bay 34, T2 bay 27) · 24 estimated remote stands |
| Runways | 2 | 07/25 (3,661 m × 45 m), 12/30 (2,890 m × 45 m), with centreline, threshold, edge lines and numbers |
| Taxiways | 10 surface pieces | 23 m wide, filleted junctions |
| Aprons | 6 | Apron_Terminals, Apron_Cargo_East, Apron_North_01–04 |
| Taxi graph | 254 nodes / 289 edges | one connected network: runway 35, runway_exit 32, taxiway 146, taxilane 17, stand 35, stand_link 24 |
| Far-view shells (LOD) | 3 | T1_LOD_Far, T2_LOD_Far, T4_LOD_Far |
| Triangles | ≈ 545,000 | detailed model |

---

## 3. Sources and how the model was built

| Part | Source | Method |
|---|---|---|
| Terminal floors (walls, glazing, columns, doors, stairs, slabs) | 14 AutoCAD-plotted floor-plan PDFs (T1, T2, T4) | Vector geometry read by CAD layer, floors aligned on the structural column grid (14 m bays), extruded to 3D |
| Scale | Grid dimensions on the sheets (14,000 mm / 18,000 mm bays) | 1 site-plan point = 0.947 m |
| Terminal placement on site | CITYSIDE LAYOUT.pdf | Column-grid registration of each terminal onto the site plan |
| Cityside (roads, paving, car-park blocks) | CITYSIDE LAYOUT.pdf | Filled areas converted to surfaces |
| Zones | Floor-plan walls / glazing | Raster segmentation of floor space, large halls split, named from plan text |
| Points of interest, gates | Plan text (T2) + OCR of vector text (T1, T4) | Keyword classification, de-duplication |
| Aerobridges | Bridge-head geometry on T1, T2, T4 sheets | Counted from geometry (11), cross-checked with bay labels |
| Assets | Plan labels (FHC, AHU, L-xx, ESC-xx, ELEC, UPS …) + CAD symbols (A-FHC, A-FLOR-EVTR, -AC-MACHINE …) | Extracted per floor, linked to zones |
| Runways | OurAirports public data + two user-supplied satellite screenshots | Ends traced from imagery; checked against published lengths (12/30 traced 2,888 m vs 2,890 m published) |
| Taxiways, aprons | Two satellite screenshots | Traced, combined, straightened to airport axes, 23 m width, joined into one connected network |
| Georeference | Drawing north arrow (≈20.5°), Chennai Airport metro station coordinate, runway 07/25 ends | Runway 07 end lands 22 m from its published coordinate |

---

## 4. Accuracy and assumptions (read before use)

* **Position:** about ±10–30 m overall; terminals relative to each other are more accurate (grid-registered).
* **Floor heights are assumed:** B2 −8 m, B1 −4 m, L0 0 m, L1 +5 m, L2 +10 m, L3 +15 m (no sections were supplied).
* **Wall heights are typical values** (walls 3.6 m, envelope 4.2 m, facade 4.6 m, glazing 4.0 m); interior walls are double-sided panels, the outer facade has 25 cm thickness.
* **Airside layout** is a clean schematic of the real layout, accurate to roughly 10 m; taxiway edges may differ by 6–10 m.
* **Estimated (not from any official source):** 24 remote stands (`Stand_Est_*`, `estimated: true`), taxiway names (descriptive only, e.g. `Twy_Parallel_South`, `Exit_1170`).
* **T1 / T4 labels** are vector outlines in the PDFs, so they have fewer named zones and POIs than T2.
* **Assets:** location and type from drawings; manufacturer, model, condition, criticality, owner are blank for AAI to fill (`aai_verified: false`).

### Open questions for AAI (gates and stands)
1. T2 aerobridge at x≈94 ("FIXED LINKED BRIDGE") has no bay number on any sheet.
2. BAY 27 (T2) has bay and FIXED LINK labels but no bridge head drawn – counted non-contact (unverified).
3. FIXED LINK label near T2 gate 13A/13B has no bridge drawn.
4. T4 BAY-34 has no aerobridge, REMOTE text nearby – counted non-contact (unverified).
5. "GATE 12A/12B" is printed twice on the T2 Mezzanine sheet (placed beside the aerobridge).
6. Remote / far stands and official stand numbers are not in any supplied PDF.
7. T1 / T4 boarding-gate numbers are not shown (only bay numbers).
8. Bay 25 appears on both T1 and T2 sheets (shared at the junction) – counted once under T1.

---

## 5. Coordinate system

* **Units:** metres. **Up:** +Y (glTF). Scene x runs roughly along runway 07/25; z points towards the terminals (south).
* **North** is 20.5° clockwise from scene −Z (viewed from above).
* **Lat/lon → scene** (anchor: Chennai Airport metro station, lat 12.980806, lon 80.164197 = scene x 27.79, z 193.98):

```
E = (lon − 80.164197) × 108475.3        // metres east
N = (lat − 12.980806) × 110574.0        // metres north
n = 20.5° (in radians)
x = 27.79  + E·cos n + N·sin n
z = 193.98 + E·sin n − N·cos n
```
* **Scene → lat/lon:** `dx = x − 27.79, dz = z − 193.98; E = dx·cos n + dz·sin n; N = dx·sin n − dz·cos n`.
* **Aircraft heading:** a true track T (degrees from north, clockwise) is `T + 20.5°` clockwise from scene −Z; for a model whose nose points to −Z use `rotation.y = −(T + 20.5)·π/180`.
* **Blender vs web axes:** Blender X/Y = scene (x, −z); Blender Z = scene y (up). FBX and OBJ are exported Y-up, −Z forward, same as the GLB.

---

## 6. Object tree and naming

```
Chennai_Airport
├─ Terminal_1 / Terminal_2 / Terminal_4                 type: terminal
│   ├─ T2_Roof                                          type: part (hidden by default)
│   ├─ T2_LOD_Far                                       type: lod  (far-view shell)
│   └─ T2_L2_Departure                                  type: floor  (lod: near)
│       ├─ T2_L2_Departure_Floor_Slab / _Facade / _Walls / _Envelope / _Glazing / _Columns / _Doors
│       │  _Stairs_Escalators_Lifts / _Railings / _Furniture_Fixtures / _Baggage_System   type: part
│       ├─ T2_L2_Departure_Zones → T2_L2_Departure_Z001 …                type: zone
│       ├─ T2_L2_Departure_POIs → …_POI_Security → …_POI_Security_01     type: poi
│       └─ T2_L2_Departure_Assets → …_Assets_HVAC → T2-L2-AHU-003        type: asset
├─ Airside                                              type: group
│   ├─ Runway_07_25 / Runway_12_30                      type: runway  (_Surface, _Shoulder, _Markings, _Edge_Lines, _Number_07 …)
│   ├─ Airside_Taxiways → Taxiway_01 …                  type: taxiway
│   ├─ Airside_Aprons → Apron_Terminals …               type: apron
│   ├─ Taxi_Routes → <name>_E0042 …                     type: taxi_route (userData.edge_id = graph edge)
│   ├─ Gates_and_Stands
│   │   ├─ Aerobridges → Aerobridge_T1_Bay_19 …         type: aerobridge
│   │   ├─ Contact_Stands → Stand_T1_Bay_19 (+ _LeadIn) type: stand / stand_leadin
│   │   ├─ Non_Contact_Stands_Unverified → Stand_T4_Bay_34, Stand_T2_Bay_27
│   │   └─ Estimated_Parking_Stands → Stand_Est_*       type: stand (estimated: true)
│   └─ Airfield_Grass
└─ Site_Cityside → Site_Roads, Site_Paved_Walkways, Site_Site_Blocks, Site_Ground, Site_Landside_*
```

**Naming rules:** floors `T{n}_{Level}_{Name}`; zones `{floor}_Z###`; POIs `{floor}_POI_{Category}_##`; gates `T2_L0_Arrival_Bus_Gate_15`, `T2_L1_Mezzanine_Boarding_Gate_12A12B`, `T2_L2_Departure_Entry_Gate_D1`; assets `T{n}-{Level}-{CODE}-###` (lifts and escalators spanning floors: `T2-LFT-L13`, `T2-ESC-ESC24`).

**Asset codes:** FHC fire hose cabinet · FFX fire fixture · AHU AHU room · HVS HVAC shaft · BLW blower room · CHW chilled-water shaft · EXH exhaust · ACU AC unit · ELE electrical room · UPS UPS room · TRF transformer · ITC server / MDF room · LFT lift · ESC escalator / travelator.

---

## 7. Data on each object (`object.userData`, from glTF extras)

| type | Fields |
|---|---|
| terminal | terminal, name |
| floor | terminal, level, name, elevation_m, source_pdf, lod |
| part | terminal, level, category |
| zone | id, terminal, level, floor, label (plan text), area_m2, centroid [x,y,z], function, poi_categories |
| poi | category, label, terminal, level, zone_id, source, note |
| asset | asset_id, category, system, terminal, level, floors_served, zone_id, label, source, manufacturer, model, serial_no, install_date, condition, criticality, maintenance_owner, cmms_asset_id, bms_point_id, status, aai_verified |
| aerobridge | terminal, bay, stand, source |
| stand | terminal, bay, contact, verified / estimated, aerobridge, apron, source |
| taxi_route | edge_id, edge_type, length_m |
| runway | designator, length_m, width_m, heading_true, source |
| lod | lod: "far", terminal |

---

## 8. Using it in React (react-three-fiber)

```bash
npm install three @react-three/fiber @react-three/drei
```
* Copy `Chennai_Airport.glb` to `public/models/`.
* Copy the Draco decoder from `node_modules/three/examples/jsm/libs/draco/gltf/` to `public/draco/` (works offline / on-premises).

```jsx
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'

function Part({ url }) {
  const { scene } = useGLTF(url, '/draco/')
  return <primitive object={scene} />
}
export default function App() {
  return (
    <Canvas camera={{ position: [-900, 1300, 1500], fov: 40, near: 10, far: 30000 }}>
      <hemisphereLight args={['#ffffff', '#6b7a60', 1.5]} />
      <directionalLight position={[-400, 900, 600]} intensity={1.8} />
      <Part url="/models/Chennai_Airport.glb" />
      <OrbitControls makeDefault target={[300, 0, -250]} />
    </Canvas>
  )
}
```

**Important practices**
* **Materials are shared** to keep files small – clone before recolouring one object: `mesh.material = mesh.material.clone()`.
* **Hide by default:** names ending `_Furniture_Fixtures`, `_Baggage_System`, `_Roof`, and the three `*_LOD_Far` shells.
* **Far / near switching:** when the camera is more than ~1.6 km from a terminal, show `T{n}_LOD_Far` and hide that terminal's floors (`userData.type === 'floor'`); reverse when close. This cuts the far view from ~545k to ~13k triangles.
* **Clicking:** walk up from the clicked mesh to the first parent with `userData.type` to get the meaningful object (zone, asset, stand …).
* **Heatmaps:** colour zones by `zone_id` from your data (e.g. occupancy).
* **Transparent glass:** set `depthWrite = false` on transparent materials.
* **Depth precision:** with a 30 km far plane keep `near` ≥ 10, or use `logarithmicDepthBuffer`.

### Live aircraft tracking
1. Convert each position (lat/lon) to scene x, z (section 5).
2. Snap to the nearest taxi-route strip (`Airside › Taxi_Routes`, matched by `userData.edge_id`) (prefer the edge the aircraft was last on, and edges aligned with its track).
3. Highlight the taxi route whose `userData.edge_id` matches.
4. Use shortest-path (Dijkstra) over the graph for routes to a stand; stand lead-in edges are named after the stand object (e.g. `Stand_T1_Bay_19`).

---

## 9. Data on the objects

The separate data files were removed. The same information is stored on the objects themselves (section 7) in the BLEND, GLB and FBX. Feed formats agreed earlier (flight_position, stand_gate_allocation, asset_telemetry, zone_occupancy …) key on these object names / IDs.

---

## 10. Verification performed

All 16 automated checks passed on the GLB (same model as these exports): 1,348 zone polygons; 935 assets; 11 aerobridges; 11 contact stands; 3 terminals; 2 runways; runway 07 end 22 m from published coordinate; 935 unique asset IDs all present in the model; AAI columns blank; taxi graph one connected network; every taxi route mapped to a graph edge; 14 valid data contracts; example keys resolve to model objects; gate counts 10 bus / 8 pier / 6 entry / 2 exit; no duplicate node names (3,318 nodes); immigration, security, shops, lounges, check-in, baggage and customs present.

---

## 11. Confidentiality

Derived from AAI as-built drawings. Contains no personal data. Share only through authorised channels; do not publish publicly.
