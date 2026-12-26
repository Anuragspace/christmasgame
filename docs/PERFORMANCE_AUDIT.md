# Performance Audit Baseline (Local)

Baseline commit prior to this pass: `30ee8ce` (`main`).

## Implemented P0 / P1 Optimizations

| Priority | Area | File(s) | Change |
| --- | --- | --- | --- |
| P0 | Hidden-tab & lost-context RAF loop | `src/main.ts` | Replaced always-running `requestAnimationFrame(tick)` with `scheduleTick()` / `stopTick()` (`cancelAnimationFrame`) on `visibilitychange`, `webglcontextlost`, `webglcontextrestored`, and `pagehide`. |
| P0 | Adaptive quality with hysteresis | `src/state/quality.ts`, `src/main.ts` | Added `FrameMonitorState` (60-frame warmup, tab-spike guard, steps down one preset only if smoothed frame time stays `> 28 ms` for `4.0 s`, `12 s` cooldown). Respects manual user overrides (`userPinned`). |
| P1 | Shared material caches (trees & foliage) | `src/world/buildExterior.ts`, `src/world/citySkyline.ts` | Added `sharedMatCache` (`getSharedStdMat`) and `sharedCityMatCache` (`getSharedCityMat`) tagged with `userData.shared = true`. Trunks, pine cones, frost caps, garlands, non-twinkling glossy ornaments, and blossom/broadleaf puffs now reuse shared materials. |
| P1 | Ownership-safe recursive disposal | `src/utils/dispose.ts` | `disposeObject3D()` now skips any geometry or material flagged `userData.shared === true`. |
| P1 | River fragment shader ALU reduction | `src/world/citySkyline.ts` | Replaced 3 procedural `noise()` evaluations per fragment with 1 `noise()` call plus lightweight harmonic `sin()`/`cos()` ripples while preserving wave flow, bridge reflections, shoreline foam, and exponential fog fade. |

## Remaining Backlog (Not Yet Implemented)

- **Storefront transparency LOD** (`src/world/storefronts.ts`): Simplify distant storefront interior visibility/glass overdraw while keeping full detail nearby.
- **Oriented vehicle rigid-body solver** (`src/main.ts`): Replace dual-sphere/distance impulse checks with a fuller OBB contact solver if desired.
- **Playwright smoke tests & automated browser profiling** (`package.json`): Add repeatable FPS / frame-time / `renderer.info` benchmark scripts outside sandboxed environments.
- **Geometry sharing for repeated tree cones & bulbs**: Share base unit cone/cylinder/sphere geometries scaled per instance (or migrate non-swaying outer forest trees to `InstancedMesh`).
