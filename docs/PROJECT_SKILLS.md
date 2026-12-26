# Project Visual & Physics Binding Notes

Methods referenced from local `skills/three.js-skills` and `skills/game-agent-skills` (methods only, zero third-party assets or copied code):

- **Color Palette (Stylized 3D Urban Realism)**:
  - Deep night `#17172F`, Indigo `#29264F`, Violet `#493575`, Purple haze `#7560A8`
  - Warm amber `#FF9B42`, Street glow `#F5C879`, Neon pink `#F06AAB`, Accent cyan `#49D8C0`
- **Vehicle Physics Constants** (`src/systems/vehiclePhysics.ts`):
  - Brake-before-reverse behavior (pressing opposite direction while moving brakes first)
  - Front wheel max steer: `32 deg` (`0.56 rad`)
  - Roll gain: `roll = clamp(rollGain * fwdSpeed * yawRate, -4.2 deg, 4.2 deg)`
  - Pitch gain: `pitch = clamp(pitchGain * longitudinalAccel, -2.5 deg, 2.5 deg)`
  - Cruise speed: `18 m/s`, reverse: `7 m/s`, brake force: `26 m/s^2`, handbrake (`Space`): `42 m/s^2`
  - FOV speed boost: `56 deg` walking -> `67 deg` top speed + radial motion blur pass
- **River Water Shader** (`src/world/citySkyline.ts`):
  - Multi-scale animated wave drift, depth absorption (deep indigo center -> cyan bank), shoreline foam, moon & amber bridge reflections
- **City Massing (Macro / Meso / Micro)**:
  - Playable extent: `±82 m` surrounded by continuous `±68 m` outer ring loop (zero dead ends)
  - East-West Starlight River (`Z = -18`, width `12 m`) crossed by 5 arch bridges
  - Multi-story Starlight Holiday Mall podium + tower, neon storefronts, wooden-bordered footpaths with hedges & blooms
