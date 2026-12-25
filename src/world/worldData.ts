export type GenderChoice = 'girl' | 'boy';

export type HouseStyle =
  | 'brick'
  | 'colonial'
  | 'tudor'
  | 'cottage'
  | 'aframe'
  | 'bakery'
  | 'stone'
  | 'cabin'
  | 'victorian';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  tag?: string;
}

export interface HouseDef {
  id: string;
  number: string;
  name: string;
  street: string;
  side: 'north' | 'south' | 'east' | 'west';
  style: HouseStyle;
  /** Center position in world XZ */
  x: number;
  z: number;
  /** Y rotation in radians; local +Z is the FRONT of the house */
  rotY: number;
  /** Local dimensions (width along local X, depth along local Z) */
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  roofColor: string;
  trimColor: string;
  doorColor: string;
  wreathColor: string;
  isSantaHouse?: boolean;
  isPlayerHome?: boolean;
  doubleLanterns?: boolean;
  doubleChimneySmoke?: boolean;
  landmark?: 'snowmen' | 'reindeer' | 'candyArch' | 'none';
  wrongDoorLine: string;
}

export interface ParkedCarDef {
  id: string;
  name: string;
  x: number;
  z: number;
  /** Local +Z is the FRONT of the car */
  rotY: number;
  bodyColor: string;
  accentColor: string;
  isYellowHero?: boolean;
}

export interface StreetDef {
  name: string;
  axis: 'x' | 'z';
  coord: number; // z if axis === 'x' (runs E-W), x if axis === 'z' (runs N-S)
  min: number;
  max: number;
  labelPositions: Array<{ x: number; z: number; rotY: number }>;
}

export interface ClueDef {
  id: string;
  step: number; // 1..4
  title: string;
  locationLabel: string;
  kind: 'tree' | 'car' | 'door' | 'lawn';
  /** World XZ position of the glowing clue prop */
  x: number;
  z: number;
  /** Height Y of the glowing marker */
  y: number;
  /** Short crisp direction shown in Journal */
  shortHint: string;
  /** Tailored button CTA shown when reading this clue */
  ctaLabel: string;
  /** Warm full message read when discovered */
  text: string;
  /** If attached to a house door/tree, reference houseId */
  houseId?: string;
}

export interface WorldPoint {
  x: number;
  z: number;
}

/**
 * Single Source of Truth for the "Find Your Santa" closed locality grid.
 * Coordinate convention:
 *   North = -Z, South = +Z, East = +X, West = -X
 */
export const WORLD_HALF_EXTENT = 48.5;
export const ROAD_WIDTH = 6.4;
export const SIDEWALK_WIDTH = 1.8;
export const CORRIDOR_HALF = ROAD_WIDTH / 2 + SIDEWALK_WIDTH; // 5.0
export const PLAZA_RADIUS = 7.6;

export const SPAWN_POINT = { x: 0, z: 35.8, rotY: Math.PI }; // Facing North (-Z)

export const STREETS: StreetDef[] = [
  {
    name: 'Bell Court',
    axis: 'x',
    coord: -26,
    min: -31,
    max: 31,
    labelPositions: [
      { x: -20.0, z: -21.0, rotY: 0 },
      { x: 20.0, z: -21.0, rotY: 0 },
    ],
  },
  {
    name: 'Holly Avenue',
    axis: 'x',
    coord: 0,
    min: -31,
    max: 31,
    labelPositions: [
      { x: -13.0, z: -5.4, rotY: 0 },
      { x: 13.0, z: 5.4, rotY: Math.PI },
    ],
  },
  {
    name: 'Maple Lane',
    axis: 'x',
    coord: 26,
    min: -31,
    max: 31,
    labelPositions: [
      { x: -8.6, z: 31.4, rotY: 0 },
      { x: 10.6, z: 20.6, rotY: 0 },
    ],
  },
  {
    name: 'Pine Street',
    axis: 'z',
    coord: -26,
    min: -31,
    max: 31,
    labelPositions: [{ x: -20.6, z: 12.0, rotY: Math.PI / 2 }],
  },
  {
    name: 'Starlight Way',
    axis: 'z',
    coord: 0,
    min: -31,
    max: 50,
    labelPositions: [{ x: -5.6, z: 34.4, rotY: Math.PI / 2 }],
  },
  {
    name: 'Lantern Road',
    axis: 'z',
    coord: 26,
    min: -31,
    max: 31,
    labelPositions: [
      { x: 20.6, z: 12.0, rotY: -Math.PI / 2 },
      { x: 20.6, z: -12.0, rotY: -Math.PI / 2 },
    ],
  },
];

export const HOUSES: HouseDef[] = [
  // ---- Outer North Row (North side of Bell Court, facing South +Z) ----
  {
    id: 'h_n1',
    number: '10',
    name: 'Crimson Brick Townhouse',
    street: 'Bell Court',
    side: 'north',
    style: 'brick',
    x: -13,
    z: -39.5,
    rotY: 0,
    width: 8.2,
    depth: 7.4,
    height: 6.4,
    wallColor: '#7a3531',
    roofColor: '#2d3748',
    trimColor: '#e8e0d0',
    doorColor: '#1f4d3b',
    wreathColor: '#4c7fb8',
    wrongDoorLine:
      'A smiling baker peeks out: "Try the cream Tudor with twin brass lanterns further east on Bell Court."',
  },
  {
    id: 'h_n2',
    number: '14',
    name: 'Sage Colonial',
    street: 'Bell Court',
    side: 'north',
    style: 'colonial',
    x: 0,
    z: -39.5,
    rotY: 0,
    width: 8.4,
    depth: 7.2,
    height: 6.2,
    wallColor: '#5c7263',
    roofColor: '#363d48',
    trimColor: '#f1ebe0',
    doorColor: '#8d2f2b',
    wreathColor: '#d9c38c',
    wrongDoorLine:
      'Warm laughter inside: "Sleigh bells went one house east. Look for the crimson door!"',
  },
  {
    id: 'h_n3',
    number: '18',
    name: 'Cream Tudor Cottage',
    street: 'Bell Court',
    side: 'north',
    style: 'tudor',
    x: 13,
    z: -39.5,
    rotY: 0,
    width: 9.0,
    depth: 7.8,
    height: 6.6,
    wallColor: '#dfd3bc',
    roofColor: '#46322f',
    trimColor: '#493428',
    doorColor: '#9b1c26',
    wreathColor: '#c92f35',
    isSantaHouse: true,
    doubleLanterns: true,
    doubleChimneySmoke: true,
    landmark: 'candyArch',
    wrongDoorLine: '',
  },

  // ---- Inner North Blocks (facing South +Z onto Holly Avenue) ----
  {
    id: 'h_nw',
    number: '22',
    name: 'Blue Clapboard Cottage',
    street: 'Holly Avenue',
    side: 'north',
    style: 'cottage',
    x: -13,
    z: -13.2,
    rotY: 0,
    width: 8.0,
    depth: 6.8,
    height: 5.1,
    wallColor: '#557699',
    roofColor: '#2e3847',
    trimColor: '#ece7dc',
    doorColor: '#9a342e',
    wreathColor: '#c43e3a',
    landmark: 'snowmen',
    wrongDoorLine:
      'A friendly voice calls out: "No Santa in #22. Check the card pinned beside this front door!"',
  },
  {
    id: 'h_ne',
    number: '24',
    name: 'Honey Timber A-Frame',
    street: 'Holly Avenue',
    side: 'north',
    style: 'aframe',
    x: 13,
    z: -13.2,
    rotY: 0,
    width: 7.8,
    depth: 7.0,
    height: 6.8,
    wallColor: '#8d6241',
    roofColor: '#2a3441',
    trimColor: '#f0e2c8',
    doorColor: '#2b5944',
    wreathColor: '#c94038',
    wrongDoorLine:
      'Warm cinnamon drifts out: "No Santa here. Keep following the clues around the block."',
  },

  // ---- Inner South Blocks (facing North -Z onto Holly Avenue) ----
  {
    id: 'h_sw',
    number: '31',
    name: 'Gingerbread Bakery',
    street: 'Holly Avenue',
    side: 'south',
    style: 'bakery',
    x: -13,
    z: 13.2,
    rotY: Math.PI,
    width: 8.4,
    depth: 7.0,
    height: 5.6,
    wallColor: '#9f6047',
    roofColor: '#3a3030',
    trimColor: '#f3e7d3',
    doorColor: '#2f5d47',
    wreathColor: '#d9a441',
    wrongDoorLine:
      'The bakery chimes softly: "Fresh cookies here! Santa headed toward the north side."',
  },
  {
    id: 'h_se',
    number: '35',
    name: 'Slate Stone Manor',
    street: 'Holly Avenue',
    side: 'south',
    style: 'stone',
    x: 13,
    z: 13.2,
    rotY: Math.PI,
    width: 8.4,
    depth: 7.2,
    height: 6.3,
    wallColor: '#69727e',
    roofColor: '#293240',
    trimColor: '#e2dcd0',
    doorColor: '#7b2a2f',
    wreathColor: '#c84b3e',
    wrongDoorLine:
      'Soft piano plays inside: "Santa is not at #35. Check your clue journal!"',
  },

  // ---- Outer West Row (facing East +X onto Pine Street) ----
  {
    id: 'h_w1',
    number: '7',
    name: 'Ochre Gable House',
    street: 'Pine Street',
    side: 'west',
    style: 'tudor',
    x: -39.5,
    z: -13,
    rotY: Math.PI / 2,
    width: 8.2,
    depth: 7.2,
    height: 5.8,
    wallColor: '#a68249',
    roofColor: '#3a322d',
    trimColor: '#ece1cd',
    doorColor: '#274c5b',
    wreathColor: '#b93734',
    wrongDoorLine:
      'A lantern flickers: "Merry Christmas! Red velvet headed toward Bell Court."',
  },
  {
    id: 'h_w2',
    number: '9',
    name: 'Dusty Rose Victorian',
    street: 'Pine Street',
    side: 'west',
    style: 'victorian',
    x: -39.5,
    z: 13,
    rotY: Math.PI / 2,
    width: 8.2,
    depth: 7.2,
    height: 6.7,
    wallColor: '#8d626d',
    roofColor: '#2f3542',
    trimColor: '#ede4d8',
    doorColor: '#354f52',
    wreathColor: '#d9b566',
    wrongDoorLine:
      'Brass bells jingle: "Wrapping gifts here. Try checking east along Maple Lane."',
  },

  // ---- Outer East Row (facing West -X onto Lantern Road) ----
  {
    id: 'h_e1',
    number: '41',
    name: 'Spruce Log Cabin',
    street: 'Lantern Road',
    side: 'east',
    style: 'cabin',
    x: 39.5,
    z: -13,
    rotY: -Math.PI / 2,
    width: 8.4,
    depth: 7.4,
    height: 5.6,
    wallColor: '#6d4a34',
    roofColor: '#2e3540',
    trimColor: '#dfd0b8',
    doorColor: '#8e2d26',
    wreathColor: '#d9a441',
    landmark: 'reindeer',
    wrongDoorLine:
      'Crackling pine inside: "Santa paused by our reindeer! Check the little gift tree on the lawn."',
  },
  {
    id: 'h_e2',
    number: '43',
    name: 'Ivory Gable Home',
    street: 'Lantern Road',
    side: 'east',
    style: 'colonial',
    x: 39.5,
    z: 13,
    rotY: -Math.PI / 2,
    width: 8.2,
    depth: 7.2,
    height: 6.0,
    wallColor: '#cbc3b4',
    roofColor: '#363f4d',
    trimColor: '#f1ece2',
    doorColor: '#28666e',
    wreathColor: '#c93a36',
    wrongDoorLine:
      'A happy pup barks inside! "Just hot cocoa at #43. Look north up Lantern Road."',
  },

  // ---- Outer South Row (flanking entry gate on Maple Lane, facing North -Z) ----
  {
    id: 'h_s1',
    number: '2',
    name: 'Your Cozy Cottage',
    street: 'Maple Lane',
    side: 'south',
    style: 'cottage',
    x: -13,
    z: 39.5,
    rotY: Math.PI,
    width: 8.0,
    depth: 7.0,
    height: 5.1,
    wallColor: '#6b5369',
    roofColor: '#2e3440',
    trimColor: '#eae3d6',
    doorColor: '#9b3a30',
    wreathColor: '#d9c38c',
    isPlayerHome: true,
    wrongDoorLine: '',
  },
  {
    id: 'h_s2',
    number: '4',
    name: 'Pinewood Bungalow',
    street: 'Maple Lane',
    side: 'south',
    style: 'cabin',
    x: 13,
    z: 39.5,
    rotY: Math.PI,
    width: 8.2,
    depth: 7.0,
    height: 5.2,
    wallColor: '#7a5a40',
    roofColor: '#2c3540',
    trimColor: '#efe6d5',
    doorColor: '#2b5944',
    wreathColor: '#c43e3a',
    wrongDoorLine:
      'Peppermint tea wafts out: "Have you spotted the yellow car parked on Maple Lane?"',
  },
];

export const PARKED_CARS: ParkedCarDef[] = [
  {
    id: 'car_yellow',
    name: 'Yellow Car',
    x: 15.8,
    z: 27.65,
    rotY: -Math.PI / 2, // Facing West (-X), front headlights at ~13.7
    bodyColor: '#e6b42c',
    accentColor: '#f6d874',
    isYellowHero: true,
  },
  {
    id: 'car_burgundy',
    name: 'Burgundy Sedan',
    x: -27.65,
    z: 13.0,
    rotY: Math.PI, // Facing North
    bodyColor: '#6e2833',
    accentColor: '#8d3b46',
  },
  {
    id: 'car_teal',
    name: 'Teal Wagon',
    x: 27.65,
    z: -15.5,
    rotY: 0, // Facing South
    bodyColor: '#2b5b67',
    accentColor: '#457b88',
  },
  {
    id: 'car_forest',
    name: 'Forest Coupe',
    x: -14.5,
    z: -27.65,
    rotY: Math.PI / 2, // Facing East
    bodyColor: '#26493a',
    accentColor: '#3a6653',
  },
];

/**
 * Helper: convert a house-local point (lx, lz) into world XZ.
 * Matches Three.js Y-axis rotation:
 *   wx = x + lx * cos(r) + lz * sin(r)
 *   wz = z - lx * sin(r) + lz * cos(r)
 */
export function houseLocalToWorld(house: HouseDef, lx: number, lz: number): WorldPoint {
  const c = Math.cos(house.rotY);
  const s = Math.sin(house.rotY);
  return {
    x: house.x + lx * c + lz * s,
    z: house.z - lx * s + lz * c,
  };
}

export function getHouseDoorPoint(house: HouseDef): WorldPoint {
  return houseLocalToWorld(house, 0, house.depth / 2 + 1.55);
}

/**
 * Exact exterior ground height under (x, z) so character boots step naturally onto
 * raised house porches (0.42), front steps (0.20), plaza cobblestones (0.145),
 * asphalt roads (0.095), and sidewalks (0.055) with ZERO sinking!
 */
export function getExteriorGroundHeight(x: number, z: number): number {
  // Check every house's front porch deck & step in local coordinates
  for (const h of HOUSES) {
    const dx = x - h.x;
    const dz = z - h.z;
    if (Math.abs(dx) > 7.5 || Math.abs(dz) > 7.5) continue;
    const c = Math.cos(-h.rotY);
    const s = Math.sin(-h.rotY);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    // Porch deck: width 3.2 (+/-1.6), z from depth/2 to depth/2 + 1.65
    if (Math.abs(lx) <= 1.65 && lz >= h.depth / 2 - 0.15 && lz <= h.depth / 2 + 1.72) {
      return 0.42;
    }
    // Front step: width 2.0 (+/-1.0), z from depth/2 + 1.65 to depth/2 + 2.2
    if (Math.abs(lx) <= 1.05 && lz > h.depth / 2 + 1.72 && lz <= h.depth / 2 + 2.25) {
      return 0.2;
    }
    // Walkway slab
    if (Math.abs(lx) <= 0.92 && lz > h.depth / 2 + 2.25 && lz <= h.depth / 2 + 5.05) {
      return 0.06;
    }
  }
  // Central Plaza cobblestone circle
  if (Math.hypot(x, z) <= PLAZA_RADIUS + 0.1) return 0.145;

  // Roads (top = 0.095)
  const rHalf = ROAD_WIDTH / 2;
  const onRoadX = Math.abs(x) <= rHalf || Math.abs(x - 26) <= rHalf || Math.abs(x + 26) <= rHalf;
  const onRoadZ = Math.abs(z) <= rHalf || Math.abs(z - 26) <= rHalf || Math.abs(z + 26) <= rHalf;
  if ((onRoadX && z >= -31 && z <= 50) || (onRoadZ && x >= -31 && x <= 31)) {
    return 0.095;
  }
  // Sidewalks (top = 0.055)
  const cHalf = rHalf + SIDEWALK_WIDTH;
  const onSwX = Math.abs(x) <= cHalf || Math.abs(x - 26) <= cHalf || Math.abs(x + 26) <= cHalf;
  const onSwZ = Math.abs(z) <= cHalf || Math.abs(z - 26) <= cHalf || Math.abs(z + 26) <= cHalf;
  if ((onSwX && z >= -31 && z <= 50) || (onSwZ && x >= -31 && x <= 31)) {
    return 0.055;
  }
  return 0.0;
}

/**
 * Handcrafted 6-clue chain leading around Starlight Locality to Santa's house (#18 Cream Tudor).
 * Every single coordinate, direction, color, and landmark matches the world above.
 */
export const CLUES: ClueDef[] = [
  {
    id: 'clue_1',
    step: 1,
    title: 'Entrance Tree Note',
    locationLabel: 'South Gate · Starlight Way',
    kind: 'tree',
    x: 4.85,
    z: 33.4,
    y: 1.32,
    shortHint: 'Head east on Maple Lane to your yellow car.',
    ctaLabel: 'Find the Yellow Car',
    text: 'Welcome outside! Head east along Maple Lane to your sunny yellow car on the south curb. A ribbon tag waits by the front bumper.',
  },
  {
    id: 'clue_2',
    step: 2,
    title: 'Yellow Car Ribbon',
    locationLabel: 'Maple Lane · South Curb',
    kind: 'car',
    x: 13.4,
    z: 29.05,
    y: 0.95,
    shortHint: 'Visit the Frozen Wishing Pond in the SW park.',
    ctaLabel: 'Head to Wishing Pond',
    text: 'Found it! Go west down Maple Lane past your home to the Frozen Wishing Pond in the southwest park. Check the glowing dock post.',
  },
  {
    id: 'clue_3',
    step: 3,
    title: 'Wishing Pond Note',
    locationLabel: 'Frozen Wishing Pond · SW Park',
    kind: 'lawn',
    // Clear outside pond rim collider (dist ≈ 7.12m > r=6.05m)!
    x: -32.75,
    z: 34.3,
    y: 1.25,
    shortHint: 'Go north on Pine St, then east to #22 Blue Cottage.',
    ctaLabel: 'Go to #22 Blue Cottage',
    text: 'Make a wish on the ice! Head north on Pine Street, then east on Holly Avenue. Check the front door of #22 Blue Cottage by the snowmen.',
  },
  {
    id: 'clue_4',
    step: 4,
    title: 'Blue Cottage Card',
    locationLabel: '#22 Blue Cottage · Holly Ave (N)',
    kind: 'door',
    houseId: 'h_nw',
    x: -11.95,
    z: -8.65,
    y: 1.55,
    shortHint: 'Check the reindeer gift tree at #41 Log Cabin.',
    ctaLabel: 'Visit #41 Log Cabin',
    text: 'Warm wishes from #22! Cross east past the Plaza Tree to Lantern Road. Check the little gift tree beside the reindeer at #41 Log Cabin.',
  },
  {
    id: 'clue_5',
    step: 5,
    title: 'Reindeer Gift Tag',
    locationLabel: '#41 Log Cabin · Lantern Road (E)',
    kind: 'lawn',
    // Placed clearly in front of clue5Tree (dist = 1.45m > r=0.72m)!
    x: 31.45,
    z: -10.8,
    y: 1.25,
    shortHint: 'Head north to the Carol Gazebo in the NE park.',
    ctaLabel: 'Head to Carol Gazebo',
    text: 'Sleigh bells echoed north! Follow Lantern Road into the Carol Gazebo in the northeast park. Your final note waits by the cocoa cart.',
    houseId: 'h_e1',
  },
  {
    id: 'clue_6',
    step: 6,
    title: 'Carol Gazebo Ribbon',
    locationLabel: 'Carol Gazebo · NE Park',
    kind: 'tree',
    x: 36.2,
    z: -34.8,
    y: 1.35,
    shortHint: 'Knock on #18 Cream Tudor (north side of Bell Court).',
    ctaLabel: "Find #18 Santa's House",
    text: 'Last clue! Go west on Bell Court to #18 Cream Tudor on the north side. Look for the crimson door, twin brass lanterns, and candy canes. Knock gently!',
  },
];

export const SANTA_HOUSE = HOUSES.find((h) => h.isSantaHouse)!;
export const PLAYER_HOME = HOUSES.find((h) => h.isPlayerHome)!;

export const MORNING_NOTE = {
  title: 'Merry Christmas!',
  eyebrow: 'Home · #2',
  text: 'The lights are glowing and Santa is waiting somewhere in Starlight Locality with a gift for you. Step outside and follow the clues.',
};

// Parked clearly beside the Central Plaza giant Christmas tree & south footpath!
export const BIKE_SPAWN = { x: 0.9, z: 6.45, rotY: Math.PI / 2 };
export const POND_POS = { x: -39.5, z: 36.5 };
export const GAZEBO_POS = { x: 39.2, z: -37.2 };
export const WELL_POS = { x: 39.2, z: 36.8 };

export const SANTA_LETTER = {
  salutation: 'Dearest Friend,',
  paragraphs: [
    'You followed the lanterns through the snow and found me. That spirit will carry you far.',
    'Take good care of your health: rest well, move with joy, and be kind to yourself.',
    'Grow your wealth calmly through steady choices, patience, and pride in your work.',
    'Keep dreaming big. One honest step at a time brings your hopes closer than you know.',
    'Make time for friends, warm dinners, shared laughs, and holiday trips to bright new places.',
  ],
  closing: 'Wishing you calm nights, bright mornings, and a joyful year ahead.',
  signature: 'Warmest cheer, Santa Claus',
};

/**
 * Helper to create a properly oriented AABB collider for a rotated house.
 */
export function buildHouseCollider(house: HouseDef): ColliderBox {
  const c = Math.abs(Math.cos(house.rotY));
  const s = Math.abs(Math.sin(house.rotY));
  const hw = house.width / 2;
  const hd = house.depth / 2;
  const ex = hw * c + hd * s + 0.35;
  const ez = hw * s + hd * c + 0.35;
  return {
    minX: house.x - ex,
    maxX: house.x + ex,
    minZ: house.z - ez,
    maxZ: house.z + ez,
    tag: house.id,
  };
}

export function buildCarCollider(car: ParkedCarDef): ColliderBox {
  const c = Math.abs(Math.cos(car.rotY));
  const s = Math.abs(Math.sin(car.rotY));
  const hw = 0.96;
  const hd = 2.08;
  const ex = hw * c + hd * s;
  const ez = hw * s + hd * c;
  return {
    minX: car.x - ex,
    maxX: car.x + ex,
    minZ: car.z - ez,
    maxZ: car.z + ez,
    tag: car.id,
  };
}

export const ENTRY_TREE_POS = { x: 6.1, z: 33.6 };
export const REINDEER_POS = { x: 33.2, z: -13.6 };
