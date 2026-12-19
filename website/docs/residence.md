# The Lumina · Integration and drawing audit

## Starting point

The starting revision was [0555aa1](https://github.com/albinvthomas2009/website/commit/0555aa1cbf63945f41ab8427882f7a97be0990db) of the [PNR Homes repository](https://github.com/albinvthomas2009/website). The public site inspected for this change was [pnr-homes.ai.studio](https://pnr-homes.ai.studio/).

The existing React, TypeScript and Vite app used a single page with section anchors. It had working apartment filters, original drawings and room hotspots, concept photographs, a comparison tool, a scaled furniture planner and a sample booking flow. Its building selector used a façade image. The existing 3D room experience was tied to Type A. The optional standalone building GLB was disabled in the media registry. Two model inspection routes were available during development.

The integration keeps the entry point, project data, section IDs, PNR media, local PDFs, Type A gallery, comparison, CAD inspection, planner, form validation and shortlist controls. The new tour takes the place of the old limited simulator in the same React tree. The building details section leads back to the same tower. Model checks remain available through `?dev=type-a1-validation` and `?dev=type-a1-3d` in development only.

## Reference sequence

The supplied recording has 669 picture frames at 30 fps, with a portrait frame of 1080 × 1920. The intervals below describe the main changes after inspecting the sequence. The reference property is Palm Villas. Its branding, structures and social outro are excluded from the project content.

| Approximate time | Observed interaction | PNR implementation |
| --- | --- | --- |
| 0–1.5 s | The façade fills the central presentation. A warm highlight and thumbnail identify a floor. | Selectable bands on a twilight illustration, then an orbitable tower with projected floor identification. |
| 1.5–2.5 s | Upper levels separate to reveal a furnished cutaway. | Raycast selection lifts the upper storeys, then the camera swings into the selected drawing. A floor menu provides a second path. |
| 2.5–5 s | Numbered hotspots reveal names and previews. A room opens over the plan with heading, close and viewing controls. | Projected pins, a room list, a 360° camera with relative yaw, room stepping and a contextual viewing request. |
| 5–10 s | The time control changes the atmosphere. Floor tabs, close and return controls preserve orientation. | The light slider adjusts the key light, fill, window illumination and environment intensity. Closing an interior retains the floor and camera. |
| 10–16 s | A room dropdown selects more views, including spaces specific to the villa. | The list uses the selected Lumina drawing. Garage and pool scenes from the video are excluded. |
| 16–18.4 s | The view pulls back to the exterior and links property cards to points on the building. | Four linked locations on the tower, with larger image cards, descriptions, expandable details and original PDFs below. |
| 18.4 s–end | Social branding and outro. | PNR navigation and the original property film remain available. |

## Drawing inventory

All eleven originals in the supplied archive are byte-identical to the corresponding copies served from `public/assets/lumina/plans/`. The apartment rows below list printed square feet in the order **RERA carpet / exclusive balcony / plinth / super built-up**.

| Original PDF | Coverage and printed information | Application PDF |
| --- | --- | --- |
| THE LUMINA -A1 (1).pdf | Type A, 3 BHK, levels 4–12. 1,141 / 53 / 1,287 / 1,610 | type_a_floors_4_to_12.pdf |
| THE LUMINA -B1 (1).pdf | Type B, 3 BHK, levels 1–12. 1,257 / 197 / 1,539 / 1,925 | type_b_floors_1_to_12.pdf |
| THE LUMINA -BASEMENT FLOOR.pdf | Ramp, parking, water and fire tanks, pump room, lifts and stairs | basement_floor.pdf |
| THE LUMINA -C (1).pdf | Type C, 2 BHK, levels 2–3. 840 / 168 / 1,074 / 1,343 | type_c_typical_2_to_3.pdf |
| THE LUMINA -C1 (1).pdf | Type C, 2 BHK, levels 2–11. 710 / 38.32 / 807 / 1,009 | type_c_typical_2_to_11.pdf |
| THE LUMINA -C2 (4).pdf | Type C, 2 BHK, first floor. 575 / 85 / 707 / 884 | type_c_first_floor_v2.pdf |
| THE LUMINA -C2 (5).pdf | Type C, 2 BHK, first floor. 527 / 133 / 707 / 884 | type_c_first_floor_v1.pdf |
| THE LUMINA -RECREATION 12 TH.pdf | A, B, central circulation and 78 m² indoor recreation with chess tables and group seating | twelfth_floor_recreation.pdf |
| THE LUMINA -RECREATION FIRST FLOOR.pdf | A, B, C, shared circulation and 25.18 m² gym and recreation | first_floor_recreation.pdf |
| THE LUMINA -RECREATION GROUND (1).pdf | Arrival, 34.66 m² recreation, accessible facilities, EV charging, parking, fire control and services | ground_floor.pdf |
| THE LUMINA -RECREATION TERRACE.pdf | Open terraces, 78 m² recreation, two bio bins and 25,000-litre solar water heating | terrace_floor.pdf |

### Reading the plans

- The available whole levels are basement, ground, first, twelfth and terrace. The drawings for levels 2–11 describe individual apartments. Their site-wide placement and shared corridors remain unconfirmed. Each selector therefore shows valid unit sheets separately. No invented combined storey is shown.
- The repository includes an extra PNR Type A sheet, `public/assets/aistudio/THE_LUMINA_-A__1__63879f8e.pdf`, labelled for levels 1–3. The viewer exposes it on levels 2 and 3. The supplied whole first floor takes priority on level 1.
- Both 710 and 840 sq ft Type C drawings cover levels 2 and 3. The first floor has two independent C drawings with different kitchen, living and balcony arrangements. These alternatives do not establish a count of apartments for sale.
- The first-floor plate shows bedroom 3 in A as 400 × 330 cm. The extra lower-floor drawing reads 360 × 330 cm. The first-floor C toilet reads 225 × 135 cm on the plate and 225 × 150 cm on the 527 sq ft sheet.
- Bedroom 3 in B reads 315 × 360 cm on the first and twelfth floor plates and 330 × 360 cm on the typical B drawing. Its toilet reads 150 × 250 cm on those plates and 155 × 250 cm on the unit sheet. Select the level sheet or typical unit separately.
- The 575 sq ft kitchen reads **30 × 300** in the source. The model follows the drawn outline. The original label is retained and the planner excludes that unresolved measurement. Rooms without a printed measurement carry no inferred size.
- The basement parking schedule lists 18 cars and 26 two-wheelers. Numbered positions reach 17 and 30 respectively. Ground parking lists 16 cars and seven two-wheelers, while car numbering skips 11. Confirm these discrepancies with PNR before treating a bay count as available inventory.

## Visual interpretation and engineering

The room registry in `src/data/luminaProject.ts` supplies the six apartment descriptions. The sheet coordinates in `src/residence/apartments.ts` and `levels.ts` trace the PDFs with the long edge normalised to 680 units. `plan.ts` converts the drawings to model coordinates, scales separate units to control points on the two residential plates and preserves printed labels independently. `cutaway.ts` constructs slabs, walls, openings, thresholds, balconies and furnishings. The interior camera uses the same floor geometry at full wall height. PDF images appear in drawing tools and preview cards only.

The model is suitable for presentation and spatial orientation. Wall centre lines and openings are approximate visual traces. Detailed joinery, hinge swings, structural elements, mechanical equipment, ramps and vertical connections are simplified. Door leaves, window profiles, lift fittings and stair forms are illustrative. The tower uses the existing website's display scale, including its compressed basement, with a separate interior wall height of 2.82 m and a cut height of 1.18 m. Neither the display heights nor the 0.12 m wall thickness are project measurements. The compass reports camera rotation relative to the model. The time slider illustrates lighting without predicting sun position or views.

PNR's project film and stills informed the exterior concept. No surveyed elevations, sections, BIM model, approved finish schedule or verified panorama accompanied the plans. The rebuilt façade, street, horizon, furnishings, lighting and new concept images are illustrative. Exterior openings do not establish the position of a particular apartment. Obtain approved elevations, sections, full intermediate plates and clarification of conflicting labels for a construction-accurate digital model.

### Local assets and loading

- The original project film, branding, drawing files and fifteen Type A concept views stay in their existing asset directories. The concept images under `public/assets/lumina/tour/` are generated for this project. They are presented as illustrations. The reference recording is not redistributed.
- `public/assets/lumina/models/tour.glb` contains nine authored furnishings and site objects. Its optional Blender rebuild script is `tools/furnishings.py`. The three existing Poly Haven assets are Sofa 02 by Kirill Sannikov, Modern Arm Chair 01 by Vibrant Nordic and Coffee Table Round 01 by Ulan Cabanilla. Their CC0 source links remain in the furniture manifest. Font licences accompany the local DM Sans and Cormorant Garamond files.
- React lazy-loads the Three.js stage. The WebGL renderer and core have separate chunks. GLTFLoader reads the local models, with shared geometry, instanced copies and batched architectural meshes. The stage draws on camera changes, navigation, resize or lighting updates, and skips offscreen rendering. Smaller or touch devices use a lower pixel ratio and disable real-time shadow maps.
- The renderer exposes loading, asset errors, context loss, retry and access to the source drawing. A missing GLB produces an explicit error. The reference video is never used as a model or floor texture.
- The existing site has no verified booking service or live inventory feed. The form validates entries and prepares a local download, including the selected floor, drawing and room where applicable. Nothing leaves the browser during request preparation.

## Validation procedure

```sh
npm run lint
node --import tsx --test $(find src -name '*.test.ts')
python tools/verify_drawings.py /path/to/THE_LUMINA_Floor_Plans_Only.zip
npm run build
npm run preview -- --host 127.0.0.1 --port 4174
```

The optional drawing check requires PyMuPDF, NumPy and SciPy. The ZIP argument enables SHA-256 identity checks. The script compares dimension strings to the source text, then samples each traced segment against a point cloud of PDF vector strokes. This is a registration check, including the vicinity of openings. It cannot distinguish every architectural line from text, fixtures or measurements, and it cannot certify architectural accuracy.

With the production preview running, execute `python tools/tour_smoke.py` in another terminal with Playwright and Chromium installed. Set `CHROMIUM_PATH` for a custom browser binary. `TOUR_URL` overrides the preview URL, `TOUR_SCREENSHOTS` enables review captures, and `TOUR_SUITES` accepts a space-separated subset of desktop, rooms, variants, amenities, mobile, recovery and disabled. The script uses synthetic details, saves a local request and submits nothing. Browser checks here use Chromium software WebGL and touch emulation. Physical iOS and Android devices and hardware GPU performance remain unverified.

## Results on this branch

The TypeScript check, 53 Node tests and the production build passed. The production browser suite exercised all 15 tower levels, all 66 room and balcony camera entries in the six individual apartment plans, the four facility cards, the room list and camera controls, time slider, film, PDF links, comparison, planner, and local viewing-request download. It checked the layout from 320 to 1,536 CSS pixels, simulated a failed GLB followed by a successful retry, and verified the PDF action with WebGL disabled.

All 11 supplied PDFs matched by SHA-256. The six unit area schedules matched their respective drawings. For each supplied sheet, at least 95% of the sampled points were within 3.7 units of a CAD stroke at a normalised page length of 680. The extra lower-level Type A drawing measured 93.6%. Points inside doorways or other intentional gaps can be further from printed strokes. These percentages describe the sampling test only.
