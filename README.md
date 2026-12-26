# Find Your Santa: Merry Christmas

A stylized 3D urban Christmas exploration game set across **Starlight Metro City** (`164 × 164 m`), built with **Three.js (WebGL2)**, **TypeScript (strict mode)**, **custom GLSL shaders**, **procedural PBR Canvas textures**, **Web Audio synthesis**, and **Vite**.

![Starlight Metro City preview](public/og-image.png)

> Live link: [https://findyoursanta.vercel.app/](https://findyoursanta.vercel.app/)

---

## Core Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| 3D Engine | **Three.js `0.172.0` (WebGL2)** | Scene graph, cameras, lighting, `PCFSoftShadowMap`, `InstancedMesh`, `MeshStandardMaterial` & `MeshPhysicalMaterial` |
| Post-Processing | **`EffectComposer`**, **`RenderPass`**, **`UnrealBloomPass`**, custom **`ShaderPass`**, **`OutputPass`** | Selective HDR bloom on lights/neon only, ACES Filmic tone mapping, cool/warm color grading, subtle vignette, and high-speed radial motion blur |
| Custom Shaders | **GLSL (`THREE.ShaderMaterial`)** | Purple-indigo twilight sky dome, animated Starlight River with exponential horizon fog fade, organic Wishing Pond water shader with ripples and reflections |
| Procedural Assets | **HTML5 2D Canvas API (`THREE.CanvasTexture`)** | Albedo, roughness, bump, and emissive maps for asphalt, sidewalks, cobbles, bricks, stone, shingles, logs, street signs, neon storefronts, and skyline facades |
| Audio | **Web Audio API** (zero external audio files) | Synthesized footsteps, bike bell, door knocks/latch, clue chimes, Santa chuckle, magic reveal chord, and cozy interior ambience |
| Physics & State | **Custom TypeScript simulation** | Fixed-clamped delta movement, arcade bicycle/car controller, dual-sphere car colliders, car-to-car momentum transfer, car-to-bicycle push physics, centralized state |
| UI & HUD | **Vanilla TypeScript + CSS3 + inline SVG** | Responsive desktop/mobile UI, compass bar, Clue Journal (`J`), live Starlight Metro Map (`M`), touch D-pad, quality preset selector, 3-step gift unboxing |
| Language & Build | **TypeScript `5.7.3` (`strict: true`) + Vite `6.1.0`** | Strict static typing (zero `any`), manual chunk splitting (`three-core`, `three-addons`, `index`), tree-shaking, minification |
| Testing | **`esbuild` + Node.js (`mulberry32` PRNG)** | Automated 1,000-seed route solvability and collider-clearance verifier (`npm run test:seeds`) |
| Hosting Config | **Vercel (`vercel.json`)** | Immutable `/assets/*` caching, daily caching for OG/favicon assets, and security headers (`nosniff`, `Referrer-Policy`, `SAMEORIGIN`) |

---

## What Is Used to Build Every Visible Feature

### Sky, Lighting & City Skyline
- **Purple-Indigo Twilight Sky Dome** (`src/world/buildExterior.ts`): Inverted `SphereGeometry` with a 4-stop vertical gradient GLSL `ShaderMaterial` (`#17172F -> #29264F -> #493575 -> #7560A8`), twinkling `THREE.Points` starfield, moon sphere, and `THREE.FogExp2`.
- **Lighting Setup**: Cool indigo/violet `HemisphereLight`, soft directional moonlight (`PCFSoftShadowMap`, `2048 × 2048`), warm bounce `DirectionalLight`, and curated hero `PointLight` anchors (corner street lamps keep emissive globes with only 4 live point lights to reduce fragment-shader cost).
- **Mid-Rise Apartments & Tall Skyline** (`src/world/citySkyline.ts`): Procedural `CanvasTexture` facade albedo + `emissiveMap` grids so only lit windows glow under selective bloom. Positioned using **square Chebyshev coordinates** (`±95 m` mid-rise, `±126 m` towers) so zero buildings intersect the `±68 m` ring road corners.

### Roads, Grand Central Roundabout & Footpaths
- **Non-Overlapping 5 × 5 Street Grid** (`src/world/worldData.ts`, `src/world/buildExterior.ts`): Exact intersection pads + connecting asphalt slabs (`10` named streets forming a continuous loop with zero dead ends).
- **Shared Textured Asphalt**: `tex.asphaltAlbedo` and `tex.asphaltRoughness` are shared across straight roads, the **Grand Central Roundabout** ring (`r = 7.2..12.6 m`), and all `5` bridge decks for seamless surface matching.
- **Instanced Street Details**: `THREE.InstancedMesh` batches road lane dashes, zebra pedestrian crosswalks, alternating black-and-white plaza curbs, perimeter fence posts, sidewalk evergreen shrubs, colorful seasonal flowers, and low-height bronze mushroom garden bollard lights.

### Starlight River & Three Bridge Styles
- **Flowing East-West River** (`src/world/citySkyline.ts`): Solid dark riverbed base (`y = 0.025`) beneath a `520 m` animated GLSL water plane (`y = 0.088`) with capped micro-ripples (`±0.012 m`, preventing snow bleed-through), directional wave streaks, warm bridge reflections, shoreline foam, and exponential distance fog fade into the horizon.
- **Three Distinct Bridge Architectures**:
  - **Starlight Way (`x = 0`)**: Stone arch suspension bridge with curved `TubeGeometry` steel arch, vertical golden hanger rods, hooked bulbs, masonry piers, and smooth flush approach ramps.
  - **Pine St (`x = -32`) & Lantern Rd (`x = +32`)**: European timber-and-iron truss bridges with hanger rods and lanterns.
  - **West Ring (`x = -68`) & East Ring (`x = +68`)**: Modern urban steel-girder bridges with raised parapets.
- **Embankments**: Stone quay retaining walls with snow caps, post-and-rail balustrades, shoreline boulders, and reed clusters.

### Houses, Commercial Storefronts & Holiday Mall
- **Distinct Residential Archetypes** (`src/world/buildExterior.ts`): Structural differences across homes including a 2nd-floor projecting balcony (`colonial`), wrought-iron Juliet balcony + roof dormer (`brick`), soaring triangular loft glass (`aframe`), firewood lean-to shed (`cabin`/`stone`), window flower boxes, cascading Diwali-style eave fairy-light drapes, and a landscaped front yard for **Your Home (`#2`)** with flush walkway, side hedges, and bollard lights.
- **5 Standalone Commercial Storefronts** (`src/world/storefronts.ts`): Recessed transparent `MeshPhysicalMaterial` glass display windows, striped canvas awnings, brass-handled glass entrance doors, warm pendant lighting, side/rear framed windows, and furnished visible interiors:
  - **`#31 Christmas Bakery`**: Glass pastry display case, tiered cake, bread shelves, outdoor bistro table.
  - **`#35 Decor & Gifts Shop`**: Miniature lit Christmas trees, gift stacks, festive emerald facade.
  - **`#7 Toy Emporium`**: Pedestal toy displays and colorful trim.
  - **`#43 Flower Shop`**: Wooden racks with blooming potted plants and exterior flower boxes.
  - **`#9 The Old Bookshop`**: Tall loaded multi-colored bookshelves, wooden library ladder, reading table with stacked books, and outdoor bargain book rack.
- **Starlight Holiday Mall** (`src/world/citySkyline.ts`): Multi-story glowing glass atrium, neon crown sign, **glass entrance vestibule** with brass mullions, paved entrance apron, and painted parking bays.

### Parks, Landmarks & Interiors
- **SW Wishing Pond Park** (`src/world/buildExterior.ts`): Organic multi-lobe curved shoreline, dark submerged pond bed, calm reflective GLSL water shader, boulders, reeds, lily pads, circular cobblestone promenade, arched wooden entrance gate, continuous wooden post-and-rail garden fence with colliders, benches, waste bin, and grounded viewing deck.
- **NW Riverfront Carol Gazebo** (`-16, -32.4`): Octagonal timber deck, white pillars, warm string bulbs, snow-capped roof, and hot cocoa cart.
- **SE Traditional Town Well** (`50, 48`): Stone masonry rim, dark recessed shaft, timber pillars, windlass drum, iron crank handle, rope, hanging wooden bucket, snow-capped roof, cobblestone courtyard with border, seasonal flowers, bollard lights, bench, waste bin, and snowman (next to the hidden brass Car Key).
- **Your Home (`#2`) Interior** (`src/world/buildPlayerHome.ts`): Cozy wood-floor bedroom with bed, desk, floating Morning Note, corner tree, velvet curtains, and a **live animated 2D canvas twilight window diorama** (moon, lit towers, streetlamp glow, drifting snow).
- **Santa's Living Room (`#18`)** (`src/world/buildInterior.ts`): Hearth with additive-blended floating embers, tall tree entrance where Santa steps out once you walk forward, magic gift reveal, 3-step interactive unboxing modal, and scrollbar-free greeting card letter.

### Characters, Bicycle & Retro European Cars
- **Characters & Neighbors** (`src/entities/player.ts`, `src/entities/neighbors.ts`, `src/entities/bicycle.ts`): Stylized articulated Girl (lavender peacoat, earmuffs) and Boy (teal parka, cuffed beanie), hinged house doors where neighbors step out to wave, and the `#24` cyclist who rides into Central Plaza, waits for you, hands over his flower-basket bicycle, walks slowly home, opens his door, and closes it behind him.
- **Retro European Cars (`8` drivable vehicles)** (`src/world/vehicleModel.ts`): Sculpted beveled `ExtrudeGeometry` side-profile body with smooth vertex normals, contrasting curved roof, A/B/C pillars, semi-transparent glass exposing **bucket seats, headrests, rear bench, wooden-trimmed dashboard, and steering wheel**, circular chrome-ringed headlights, slatted vintage grille, amber indicators, chrome bumpers, wipers, side mirrors, door handles, exhaust tailpipe, and **5-spoke metallic rims** inside torus rubber tyres.
- **Vehicle Physics & Collisions** (`src/systems/vehiclePhysics.ts`, `src/main.ts`): Acceleration, drag, brake-before-reverse, `Space` handbrake (brightening rear brake lights), front-wheel steering (`±32°`), wheel spin, chassis roll/pitch, suspension micro-bounce, **tight dual-sphere car colliders** (`±1.02 m`, `r = 0.84 m`), **car-to-car momentum transfer**, **car-to-bicycle push physics**, smooth chase camera, and whisper-subtle speed blur only above `82%` top speed (`max 0.0045`).

### Performance & Production Hardening
- **Adaptive Quality Presets** (`src/state/quality.ts`): `Low`, `Med`, `High`, and `Ultra` presets persisted in `localStorage`. `Low` disables shadows and bypasses `EffectComposer` post-processing completely (`renderer.render()` fast path).
- **Zero-Allocation Particle Pool** (`src/systems/particles.ts`): Pre-allocated ring buffer of `12` reusable footstep snow puff sprites (no per-step material cloning or disposal churn).
- **Input & Lifecycle Safety** (`src/main.ts`): `window.blur` clears held keys/drag state; `visibilitychange` pauses simulation and flushes clock delta; `webglcontextlost`/`restored` shows a recovery notice; `pagehide` disposes particles and timers; `escapeHtml()` sanitizes player names in modals.
- **Code Splitting** (`vite.config.ts`): Splits `three-core`, `three-addons`, and application `index` chunks cleanly.

---

## Project Structure

```text
src/
├── main.ts                  # Renderer, post-processing, game loop, input, camera, vehicle/car physics
├── state/
│   ├── gameState.ts         # Centralized runtime game state & reset helpers
│   └── quality.ts           # Adaptive Low / Med / High / Ultra graphics presets
├── entities/
│   ├── player.ts            # Girl & Boy character models, walk/ride/knock controller
│   ├── neighbors.ts         # Hinged-door neighbors & #24 cyclist actor
│   └── bicycle.ts           # Flower-basket vintage bicycle rig
├── systems/
│   ├── audio.ts             # Procedural Web Audio synthesizer
│   ├── clues.ts             # Strict sequential 6-clue manager
│   ├── particles.ts         # Snowfall, chimney smoke, pooled footstep puffs, embers
│   └── vehiclePhysics.ts    # Arcade wheeled vehicle kinematics & roll/pitch/bounce
├── ui/
│   ├── overlay.ts           # Title screen, HUD, compass, Journal, Metro Map, modals, touch controls
│   └── styles.css           # Responsive glassmorphic Christmas UI styles
├── utils/
│   └── dispose.ts           # Three.js resource disposal helpers
└── world/
    ├── worldData.ts         # Single source of truth: streets, houses, cars, river, clues, ground heights
    ├── routeGenerator.ts    # Deterministic Mulberry32 seed generator & validator
    ├── textures.ts          # Procedural PBR CanvasTexture bundle
    ├── buildExterior.ts     # City grid, roundabout, footpaths, houses, pond park, well, gazebo, colliders
    ├── citySkyline.ts       # Sky/river shader, 3 bridge styles, Holiday Mall, mid-rise & tower skyline
    ├── storefronts.ts       # 5 dedicated glass-windowed furnished commercial shops
    ├── vehicleModel.ts      # Sculpted retro European compact automobile rig
    ├── buildPlayerHome.ts   # #2 Home interior + live animated skyline window
    └── buildInterior.ts     # Santa's living room, behind-tree entrance & gift reveal
tests/
└── verifySeeds.ts           # Automated 1,000-seed route & collider validator
```

---

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move / Steer | `WASD` or Arrow Keys | Touch D-pad |
| Jog / Pedal Faster | `Shift` | - |
| Interact / Clues / Doors / Gift | `E` | `Act` button |
| Mount / Dismount Bicycle (once unlocked) | `F` | `Bike` button |
| Ring Bicycle Bell | `B` | - |
| Secret Car Key / Enter & Exit Cars | `C` | `Act` button |
| Handbrake (in car) | `Space` | - |
| Clue Journal / Metro Map / Close Modal | `J` / `M` / `Esc` | HUD buttons |
| Orbit Camera / Zoom | Mouse Drag / Scroll | - |
| Graphics Quality / Audio | `High` (`Low`/`Med`/`High`/`Ultra`) / `Sound On` | HUD buttons |

---

## Development, Build & Tests

```bash
npm install
npm run dev          # Local dev server (http://localhost:5173)
npm run build        # Strict TypeScript check + production Vite build into dist/
npm run preview      # Preview production build locally (http://localhost:4173)
npm run test:seeds   # Validate 1,000 deterministic clue routes and collider clearances
```

---

## Iframe Embed Snippet

```html
<iframe
  src="https://findyoursanta.vercel.app/"
  title="Find Your Santa: Merry Christmas"
  width="100%"
  height="680"
  style="border: 0; border-radius: 16px; overflow: hidden;"
  allow="autoplay; fullscreen"
  loading="lazy"
></iframe>
```

> **WhatsApp & Social Preview Note:** Open Graph (`og:title`, `og:description`, `og:image`) and Twitter Card tags live in `index.html`, pointing to `/og-image.png`. On Vercel/HTTPS, using the full absolute URL (`https://findyoursanta.vercel.app/og-image.png`) gives crawlers reliable preview resolution.
