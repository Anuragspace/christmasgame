import {
  BRIDGE_XS,
  CLUES,
  ClueDef,
  HOUSES,
  HouseDef,
  MALL_POS,
  PARKED_CARS,
  POND_POS,
  RIVER_HALF_W,
  RIVER_Z,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
  WORLD_HALF_EXTENT,
  buildCarCollider,
  buildHouseCollider,
  getHouseDoorPoint,
} from './worldData';

/**
 * Deterministic Mulberry32 PRNG — guarantees reproducible routes per seed.
 */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GeneratedRoute {
  seed: number;
  santaHouse: HouseDef;
  clues: ClueDef[];
}

/**
 * Seed 0 returns the exact handcrafted default route.
 * Any non-zero seed deterministically shuffles Santa's destination (excluding player home)
 * and constructs a valid, unambiguous, collider-clear 6-clue chain.
 */
export function generateRoute(seed: number): GeneratedRoute {
  if (seed === 0) {
    return {
      seed: 0,
      santaHouse: HOUSES.find((h) => h.isSantaHouse)!,
      clues: CLUES.map((c) => ({ ...c })),
    };
  }

  const rand = createSeededRandom(seed);
  const candidates = HOUSES.filter((h) => !h.isPlayerHome);
  const pickHouse = (pool: HouseDef[]) => pool[Math.floor(rand() * pool.length)];

  const santaHouse = pickHouse(candidates);
  const remaining = candidates.filter((h) => h.id !== santaHouse.id);

  // Shuffle remaining houses deterministically
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }

  // Pick 3 unique intermediate house front doors + 3 fixed clear landmark spots
  const hClues = remaining.slice(0, 3);
  const d0 = getHouseDoorPoint(hClues[0]);
  const d1 = getHouseDoorPoint(hClues[1]);
  const d2 = getHouseDoorPoint(hClues[2]);

  const clues: ClueDef[] = [
    {
      id: 'clue_1',
      step: 1,
      title: 'South Tree Note',
      locationLabel: 'South Ring · Starlight Way',
      kind: 'tree',
      x: 5.5,
      z: 40.5,
      y: 1.32,
      shortHint: 'Go east along Maple Lane to the yellow car.',
      ctaLabel: 'Find the Yellow Car',
      text: 'Welcome to Starlight City! Head east along Maple Lane to the sunny yellow hatchback.',
    },
    {
      id: 'clue_2',
      step: 2,
      title: 'Yellow Car Ribbon',
      locationLabel: 'Maple Lane · East Side',
      kind: 'car',
      x: 15.2,
      z: 35.1,
      y: 0.95,
      shortHint: `Visit #${hClues[0].number} ${hClues[0].name} on ${hClues[0].street}.`,
      ctaLabel: `Go to #${hClues[0].number}`,
      text: `Found it! Visit #${hClues[0].number} ${hClues[0].name} on the ${hClues[0].side} side of ${hClues[0].street}.`,
      houseId: hClues[0].id,
    },
    {
      id: 'clue_3',
      step: 3,
      title: 'Porch Note',
      locationLabel: `#${hClues[0].number} ${hClues[0].street}`,
      kind: 'door',
      x: d0.x,
      z: d0.z,
      y: 1.55,
      shortHint: `Check #${hClues[1].number} ${hClues[1].name} on ${hClues[1].street}.`,
      ctaLabel: `Go to #${hClues[1].number}`,
      text: `Next stop: #${hClues[1].number} ${hClues[1].name} on the ${hClues[1].side} side of ${hClues[1].street}.`,
      houseId: hClues[0].id,
    },
    {
      id: 'clue_4',
      step: 4,
      title: 'Doorway Card',
      locationLabel: `#${hClues[1].number} ${hClues[1].street}`,
      kind: 'door',
      x: d1.x,
      z: d1.z,
      y: 1.55,
      shortHint: 'Visit the Frozen Wishing Pond dock in the SW park.',
      ctaLabel: 'Head to Wishing Pond',
      text: 'Make a wish! Check the glowing dock edge at the Frozen Wishing Pond.',
      houseId: hClues[1].id,
    },
    {
      id: 'clue_5',
      step: 5,
      title: 'Pond Dock Tag',
      locationLabel: 'Frozen Wishing Pond · SW Park',
      kind: 'lawn',
      x: POND_POS.x + 7.5,
      z: POND_POS.z - 2.8,
      y: 1.25,
      shortHint: `Check #${hClues[2].number} ${hClues[2].name} on ${hClues[2].street}.`,
      ctaLabel: `Go to #${hClues[2].number}`,
      text: `Getting close! Head to #${hClues[2].number} ${hClues[2].name} on ${hClues[2].street}.`,
    },
    {
      id: 'clue_6',
      step: 6,
      title: 'Final Ribbon Note',
      locationLabel: `#${hClues[2].number} ${hClues[2].street}`,
      kind: 'door',
      x: d2.x,
      z: d2.z,
      y: 1.55,
      shortHint: `Knock on #${santaHouse.number} ${santaHouse.name} (${santaHouse.side} side of ${santaHouse.street}).`,
      ctaLabel: `Find #${santaHouse.number} Santa`,
      text: `Final clue! Knock gently on #${santaHouse.number} ${santaHouse.name} on the ${santaHouse.side} side of ${santaHouse.street}.`,
      houseId: hClues[2].id,
    },
  ];

  return { seed, santaHouse, clues };
}

/**
 * Pure validator usable from Node tests to verify any route is 100% solvable & collider-clear.
 */
export function validateRoute(route: GeneratedRoute): string[] {
  const errors: string[] = [];
  if (route.santaHouse.isPlayerHome) {
    errors.push(`seed ${route.seed}: santaHouse cannot be player home`);
  }
  if (route.clues.length !== 6) {
    errors.push(`seed ${route.seed}: expected 6 clues, got ${route.clues.length}`);
  }

  const seenCoords = new Set<string>();
  const houseBoxes = HOUSES.map(buildHouseCollider);
  const carBoxes = PARKED_CARS.map(buildCarCollider);

  for (let i = 0; i < route.clues.length; i++) {
    const c = route.clues[i];
    if (c.step !== i + 1) errors.push(`seed ${route.seed}: clue ${c.id} has wrong step ${c.step}`);
    if (c.houseId === route.santaHouse.id) {
      errors.push(`seed ${route.seed}: clue ${c.id} points to Santa's house itself`);
    }
    const key = `${c.x.toFixed(1)},${c.z.toFixed(1)}`;
    if (seenCoords.has(key)) errors.push(`seed ${route.seed}: duplicate clue coordinate ${key}`);
    seenCoords.add(key);

    // Check pond collider clearance (r = 6.05)
    const dPond = Math.hypot(c.x - POND_POS.x, c.z - POND_POS.z);
    if (dPond <= 6.05) {
      errors.push(`seed ${route.seed}: ${c.id} is inside pond collider (${dPond.toFixed(2)}m)`);
    }
    // Check house body collider clearance
    for (const box of houseBoxes) {
      if (c.x > box.minX && c.x < box.maxX && c.z > box.minZ && c.z < box.maxZ) {
        errors.push(`seed ${route.seed}: ${c.id} is inside house collider ${box.tag}`);
      }
    }
    // Check car collider clearance
    for (const box of carBoxes) {
      if (c.x > box.minX && c.x < box.maxX && c.z > box.minZ && c.z < box.maxZ) {
        errors.push(`seed ${route.seed}: ${c.id} is inside car collider ${box.tag}`);
      }
    }
    // Check river water clearance (allow only across the 5 bridges!)
    const inRiverZ = c.z > RIVER_Z - RIVER_HALF_W && c.z < RIVER_Z + RIVER_HALF_W;
    const onBridge = BRIDGE_XS.some((bx) => Math.abs(c.x - bx) <= ROAD_WIDTH / 2 + SIDEWALK_WIDTH);
    if (inRiverZ && !onBridge) {
      errors.push(`seed ${route.seed}: ${c.id} is inside the Starlight River at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`);
    }
    // Check Holiday Mall footprint clearance
    if (
      c.x > MALL_POS.x - 9.0 &&
      c.x < MALL_POS.x + 9.0 &&
      c.z > MALL_POS.z - 4.2 &&
      c.z < MALL_POS.z + 4.2
    ) {
      errors.push(`seed ${route.seed}: ${c.id} is inside Holiday Mall collider`);
    }
    // World bounds check (expanded +/-79m city)
    if (Math.abs(c.x) > WORLD_HALF_EXTENT - 2.0 || Math.abs(c.z) > WORLD_HALF_EXTENT - 2.0) {
      errors.push(`seed ${route.seed}: ${c.id} is outside playable bounds`);
    }
  }
  return errors;
}
