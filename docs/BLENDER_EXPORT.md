# BLENDER_EXPORT — Chennai Airport GLB for the ops app

**Master file:** `model/Chennai_Airport.blend` (Blender 5.3)  
**Web asset:** `model/Chennai_Airport.glb` (~4.8 MB, Draco) — already suitable for Stage 2  
**Do not delete** blend/fbx/obj backups when re-exporting.

The app will load **`public/models/Chennai_Airport.glb`** (copy of the model file). Prefer keeping `userData` / custom properties so picking and taxi edges keep working.

---

## 1. Units and axes (required)

| Setting | Value |
|---|---|
| Unit system | Metric, length = Metres |
| Apply transforms | Scale / rotation / location applied on exportables before export |
| glTF up axis | **+Y up** (Blender glTF exporter default with “+Y Up”) |
| Forward | −Z (match existing MODEL_INFO) |

Confirm after export: runway lengths still ~3,661 m and ~2,890 m; scene still matches MODEL_INFO §5.

---

## 2. Export glTF Binary (.glb) — recommended settings

1. Select hierarchy root `Chennai_Airport` (or File → Export → glTF 2.0 with “Limit to: Visible Objects” **off** so hidden roofs/furniture/LODs are included).  
2. **Format:** glTF Binary (`.glb`).  
3. **Include:**  
   - Custom Properties = **ON** (critical — zones, stands, taxi `edge_id`, etc.)  
   - Cameras / Punctual Lights = off (app lights the scene)  
4. **Transform:** +Y Up.  
5. **Geometry:**  
   - Apply Modifiers = ON  
   - UVs, Normals = ON  
   - Compression: **Draco** ON  
   - Prefer mesh quantization only if you re-verify picking/centroids  
6. **Texture:**  
   - Image size limit **≤ 2048 px** on longest edge  
   - Prefer JPEG/WebP for color; keep alpha textures lossless if needed  
   - No unnecessary duplicate materials (existing shared materials are good)  
7. Save as `model/Chennai_Airport.glb`, then copy to `public/models/Chennai_Airport.glb`.

### Mobile / Low graphics variant (optional but recommended for Stage 9)

Export a second file `Chennai_Airport_low.glb`:

- Keep airside + `*_LOD_Far` terminals; strip or heavily decimate near floor interiors  
- Texture max **1024 px**  
- Draco ON  
- App selects Low vs High via Settings → Performance mode  

---

## 3. What must stay in the file

- Full object names (no flattening)  
- Custom properties → glTF extras (`userData` in three.js)  
- Hidden collections: roofs, furniture, baggage systems, LOD far shells  
- `Airside › Taxi_Routes` strips with `edge_id`, `edge_type`, `length_m`  
- Stands, aerobridges, runways, zones, POIs, assets  

---

## 4. Naming convention — app expectations

**Default:** keep current model names (see `docs/DATA_SPEC.md` §3). The React app uses an ID adapter.

If you later want master-prompt names (`RWY_07_25`, `STAND_…`), use the optional rename script (to be added only on request):

`scripts/blender_rename_to_prompt.py`

Until then, **do not rename** — seed data will key off existing names.

### Prompt-style targets (reference only)

| Prompt pattern | Current example |
|---|---|
| `RWY_07_25` | `Runway_07_25` |
| `RWY_12_30` | `Runway_12_30` |
| `TWY_<name>` | `Taxiway_01` / taxi route edges |
| `STAND_<id>` | `Stand_T1_Bay_19` |
| `GATE_<id>` | Boarding/Bus/Entry gate POIs |
| `TERM_T1` | `Terminal_1` / `T1_*` floors |
| `ZONE_<t>_<z>` | `T2_L2_Departure_Z001` |
| `BELT_` / `CHK_` / `CI_` | Synthesized in seed from POIs |
| `TOWER` | Camera preset if mesh missing |
| `PATH_<a>_<b>` | Taxi graph edges |

---

## 5. After every export — verify

1. Copy GLB to `public/models/`.  
2. Run (Stage 2): `npx tsx scripts/inspect-glb.ts public/models/Chennai_Airport.glb`  
3. Confirm counts roughly: 3 terminals, 2 runways, ≥ 37 stands, taxi routes with `edge_id`, zones/POIs present.  
4. Spot-check one stand click in the app.

---

## 6. Draco decoder (runtime)

For offline use, ship decoders next to the app:

- Copy from `node_modules/three/examples/jsm/libs/draco/gltf/` → `public/draco/`  
- Load with `useGLTF(url, '/draco/')` as in MODEL_INFO §8  

---

## 7. Performance tips before re-export

- Keep shared materials; clone only when recolouring one mesh  
- Avoid applying separate materials per zone if a vertex-color or overlay plane is enough for heatmaps (heatmap can be a separate DataTexture plane in-app)  
- Do not explode the taxi graph into thousands of unique materials  
- Far shells already exist — preserve `T1_LOD_Far`, `T2_LOD_Far`, `T4_LOD_Far`  

---

## 8. Current export status (Stage 0)

| Check | Status |
|---|---|
| `.glb` present | Yes — `model/Chennai_Airport.glb` |
| Draco | Yes (per MODEL_INFO) |
| Custom properties | Yes (verification suite passed historically) |
| In `public/models/` | **Not yet** — Stage 1 will copy |
| Low mobile GLB | Not present — optional Stage 9 |
