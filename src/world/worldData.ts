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
  x: number;
  z: number;
  /** Y rotation in radians; local +Z is the FRONT of the house */
  rotY: number;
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
  rotY: number;
  bodyColor: string;
  accentColor: string;
  isYellowHero?: boolean;
}

export interface StreetDef {
  name: string;
  axis: 'x' | 'z';
  coord: number;
  min: number;
  max: number;
  labelPositions: Array<{ x: number; z: number; rotY: number }>;
}

export interface ClueDef {
  id: string;
  step: number;
  title: string;
  locationLabel: string;
  kind: 'tree' | 'car' | 'door' | 'lawn';
  x: number;
  z: number;
  y: number;
  shortHint: string;
  ctaLabel: string;
  text: string;
  houseId?: string;
}

export interface WorldPoint {
  x: number;
  z: number;
}

/**
 * Single Source of Truth for the EXPANDED "Starlight Metro City" (164m x 164m!)
 * Continuous zero-dead-end outer ring loop at +/-68m, East-West River at Z = -18m
 * crossed by 5 illuminated arch bridges!
 * Coordinate convention: North = -Z, South = +Z, East = +X, West = -X
 */
export const WORLD_HALF_EXTENT = 79.0;
export const ROAD_WIDTH = 6.4;
export const SIDEWALK_WIDTH = 1.8;
export const CORRIDOR_HALF = ROAD_WIDTH / 2 + SIDEWALK_WIDTH; // 5.0
export const PLAZA_RADIUS = 7.6;

export const RIVER_Z = -21;
export const RIVER_HALF_W = 4.6; // water spans Z in [-25.6, -16.4], clear behind #22/#24!
export const ROAD_COORDS_X = [-68, -32, 0, 32, 68];
export const ROAD_COORDS_Z = [-68, -42, 0, 32, 68];
export const BRIDGE_XS = ROAD_COORDS_X; // Every N-S road crosses the river on an illuminated bridge!

export const SPAWN_POINT = { x: 0, z: 35.8, rotY: Math.PI };

export const STREETS: StreetDef[] = [
  {
    name: 'North Ring',
    axis: 'x',
    coord: -68,
    min: -73,
    max: 73,
    labelPositions: [{ x: -16, z: -62.4, rotY: 0 }],
  },
  {
    name: 'Bell Court',
    axis: 'x',
    coord: -42,
    min: -73,
    max: 73,
    labelPositions: [
      { x: -24.6, z: -36.4, rotY: 0 },
      { x: 24.6, z: -36.4, rotY: 0 },
    ],
  },
  {
    name: 'Holly Avenue',
    axis: 'x',
    coord: 0,
    min: -73,
    max: 73,
    labelPositions: [
      { x: -24.8, z: -5.6, rotY: 0 },
      { x: 24.8, z: 5.6, rotY: Math.PI },
    ],
  },
  {
    name: 'Maple Lane',
    axis: 'x',
    coord: 32,
    min: -73,
    max: 73,
    labelPositions: [
      { x: -10.4, z: 37.6, rotY: 0 },
      { x: 14.0, z: 26.4, rotY: 0 },
    ],
  },
  {
    name: 'South Ring',
    axis: 'x',
    coord: 68,
    min: -73,
    max: 73,
    labelPositions: [{ x: 18, z: 62.4, rotY: Math.PI }],
  },
  {
    name: 'West Ring',
    axis: 'z',
    coord: -68,
    min: -73,
    max: 73,
    labelPositions: [{ x: -62.4, z: 16, rotY: Math.PI / 2 }],
  },
  {
    name: 'Pine Street',
    axis: 'z',
    coord: -32,
    min: -73,
    max: 73,
    labelPositions: [{ x: -26.4, z: 16, rotY: Math.PI / 2 }],
  },
  {
    name: 'Starlight Way',
    axis: 'z',
    coord: 0,
    min: -73,
    max: 73,
    labelPositions: [{ x: -5.8, z: 42.0, rotY: Math.PI / 2 }],
  },
  {
    name: 'Lantern Road',
    axis: 'z',
    coord: 32,
    min: -73,
    max: 73,
    labelPositions: [
      { x: 26.4, z: 24.5, rotY: -Math.PI / 2 },
      { x: 26.4, z: -48.5, rotY: -Math.PI / 2 },
    ],
  },
  {
    name: 'East Ring',
    axis: 'z',
    coord: 68,
    min: -73,
    max: 73,
    labelPositions: [{ x: 62.4, z: 16, rotY: -Math.PI / 2 }],
  },
];

export const HOUSES: HouseDef[] = [
  // ---- North District (North of Bell Court, Z = -55, facing South +Z) ----
  {
    id: 'h_n1',
    number: '10',
    name: 'Crimson Brick Townhouse',
    street: 'Bell Court',
    side: 'north',
    style: 'brick',
    x: -16,
    z: -55,
    rotY: 0,
    width: 8.6,
    depth: 7.4,
    height: 6.6,
    wallColor: '#7a3531',
    roofColor: '#2d3748',
    trimColor: '#e8e0d0',
    doorColor: '#1f4d3b',
    wreathColor: '#4c7fb8',
    wrongDoorLine:
      'A smiling baker peeks out: "Check across the river near the east side of Bell Court!"',
  },
  {
    id: 'h_n2',
    number: '14',
    name: 'Sage Colonial',
    street: 'Bell Court',
    side: 'north',
    style: 'colonial',
    x: 16,
    z: -55,
    rotY: 0,
    width: 8.6,
    depth: 7.2,
    height: 6.4,
    wallColor: '#5c7263',
    roofColor: '#363d48',
    trimColor: '#f1ebe0',
    doorColor: '#8d2f2b',
    wreathColor: '#d9c38c',
    wrongDoorLine:
      'Warm laughter inside: "Sleigh bells went further east past Lantern Road toward the Mall!"',
  },
  {
    id: 'h_n3',
    number: '18',
    name: 'Cream Tudor Cottage',
    street: 'North Ring',
    side: 'north',
    style: 'tudor',
    x: 50,
    z: -55,
    rotY: 0,
    width: 9.2,
    depth: 7.8,
    height: 6.8,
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

  // ---- Riverfront North Side (facing South toward Bell Court or East/West) ----
  {
    id: 'h_nw_far',
    number: '52',
    name: 'Nordic Stone Chalet',
    street: 'Bell Court',
    side: 'north',
    style: 'stone',
    x: -50,
    z: -55,
    rotY: 0,
    width: 8.8,
    depth: 7.4,
    height: 6.5,
    wallColor: '#677080',
    roofColor: '#2a3342',
    trimColor: '#eae3d6',
    doorColor: '#8f2d34',
    wreathColor: '#e0bc6c',
    wrongDoorLine: 'Warm cocoa smell! "Try checking further east near the Holiday Mall!"',
  },
  {
    id: 'h_ne',
    number: '24',
    name: 'Honey Timber A-Frame',
    street: 'Holly Avenue',
    side: 'north',
    style: 'aframe',
    x: 16,
    z: -9.9, // South bank of river facing south onto Holly Ave — clear riverside yard!
    rotY: 0,
    width: 8.0,
    depth: 6.8,
    height: 6.8,
    wallColor: '#8d6241',
    roofColor: '#2a3441',
    trimColor: '#f0e2c8',
    doorColor: '#2b5944',
    wreathColor: '#c94038',
    wrongDoorLine: 'The cyclist smiles: "Hope the bike helps! Keep checking your clues."',
  },
  {
    id: 'h_nw',
    number: '22',
    name: 'Blue Clapboard Cottage',
    street: 'Holly Avenue',
    side: 'north',
    style: 'cottage',
    x: -16,
    z: -9.8,
    rotY: 0,
    width: 8.0,
    depth: 6.6,
    height: 5.2,
    wallColor: '#557699',
    roofColor: '#2e3847',
    trimColor: '#ece7dc',
    doorColor: '#9a342e',
    wreathColor: '#c43e3a',
    landmark: 'snowmen',
    wrongDoorLine: 'A friendly voice calls: "Check the card pinned by our blue front door!"',
  },

  // ---- Central South Blocks (between Holly Ave Z=0 and Maple Lane Z=32) ----
  {
    id: 'h_sw',
    number: '31',
    name: 'Christmas Bakery',
    street: 'Holly Avenue',
    side: 'south',
    style: 'bakery',
    x: -16,
    z: 16,
    rotY: Math.PI,
    width: 8.8,
    depth: 7.4,
    height: 5.8,
    wallColor: '#9f6047',
    roofColor: '#3a3030',
    trimColor: '#f3e7d3',
    doorColor: '#2f5d47',
    wreathColor: '#d9a441',
    wrongDoorLine: 'Fresh pastries! "Santa crossed the river toward the north district."',
  },
  {
    id: 'h_se',
    number: '35',
    name: 'Decor & Gifts Shop',
    street: 'Holly Avenue',
    side: 'south',
    style: 'stone',
    x: 16,
    z: 16,
    rotY: Math.PI,
    width: 8.8,
    depth: 7.4,
    height: 6.4,
    wallColor: '#6b6f84',
    roofColor: '#293240',
    trimColor: '#e2dcd0',
    doorColor: '#7b2a2f',
    wreathColor: '#c84b3e',
    wrongDoorLine: 'Scarf weather! "No Santa at #35. Check the far east or north blocks."',
  },

  // ---- Far West Avenue (between West Ring X=-68 and Pine St X=-32) ----
  {
    id: 'h_w1',
    number: '7',
    name: 'Toy Emporium',
    street: 'Pine Street',
    side: 'west',
    style: 'tudor',
    x: -50,
    z: 16,
    rotY: Math.PI / 2,
    width: 8.8,
    depth: 7.4,
    height: 6.0,
    wallColor: '#a68249',
    roofColor: '#3a322d',
    trimColor: '#ece1cd',
    doorColor: '#274c5b',
    wreathColor: '#b93734',
    wrongDoorLine: 'Glitter everywhere! "Sleigh bells crossed the bridge heading north!"',
  },
  {
    id: 'h_w2',
    number: '9',
    name: 'The Old Bookshop',
    street: 'Bell Court',
    side: 'south',
    style: 'colonial',
    x: -50,
    z: -31.6,
    rotY: Math.PI,
    width: 8.8,
    depth: 7.4,
    height: 6.4,
    wallColor: '#6d8275',
    roofColor: '#2f3542',
    trimColor: '#4e3424',
    doorColor: '#6b3826',
    wreathColor: '#d9b566',
    wrongDoorLine: 'Smells like old paper and pine! "Try checking east toward the Holiday Mall."',
  },

  // ---- Far East Avenue (between Lantern Rd X=32 and East Ring X=68) ----
  {
    id: 'h_e1',
    number: '41',
    name: 'Spruce Log Cabin',
    street: 'Lantern Road',
    side: 'east',
    style: 'cabin',
    x: 50,
    z: 16,
    rotY: -Math.PI / 2,
    width: 8.6,
    depth: 7.4,
    height: 5.8,
    wallColor: '#6d4a34',
    roofColor: '#2e3540',
    trimColor: '#dfd0b8',
    doorColor: '#8e2d26',
    wreathColor: '#d9a441',
    landmark: 'reindeer',
    wrongDoorLine: 'Crackling logs: "Santa paused right outside by our glowing reindeer!"',
  },
  {
    id: 'h_e2',
    number: '43',
    name: 'Flower Shop',
    street: 'Bell Court',
    side: 'south',
    style: 'colonial',
    x: 16,
    z: -31.6,
    rotY: Math.PI,
    width: 8.4,
    depth: 7.2,
    height: 6.2,
    wallColor: '#cbc3b4',
    roofColor: '#363f4d',
    trimColor: '#f1ece2',
    doorColor: '#28666e',
    wreathColor: '#c93a36',
    wrongDoorLine: 'Fresh wreaths inside! "Look east past the Holiday Mall or north along Bell Court."',
  },

  // ---- South District (between Maple Lane Z=32 and South Ring Z=68) ----
  {
    id: 'h_s1',
    number: '2',
    name: 'Your Cozy Cottage',
    street: 'Maple Lane',
    side: 'south',
    style: 'cottage',
    x: -16,
    z: 50,
    rotY: Math.PI,
    width: 8.4,
    depth: 7.2,
    height: 5.3,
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
    x: 16,
    z: 50,
    rotY: Math.PI,
    width: 8.4,
    depth: 7.2,
    height: 5.4,
    wallColor: '#7a5a40',
    roofColor: '#2c3540',
    trimColor: '#efe6d5',
    doorColor: '#2b5944',
    wreathColor: '#c43e3a',
    wrongDoorLine: 'Peppermint tea! "Spot the yellow car parked further east along Maple Lane."',
  },
];

// ---- 8 Drivable Glossy Clearcoat Cars across the Expanded City! ----
export const PARKED_CARS: ParkedCarDef[] = [
  { id: 'car_yellow', name: 'Yellow Hatchback', x: 18.0, z: 33.7, rotY: -Math.PI / 2, bodyColor: '#e6b42c', accentColor: '#f6d874', isYellowHero: true },
  { id: 'car_burgundy', name: 'Burgundy Sedan', x: -33.7, z: 16.0, rotY: Math.PI, bodyColor: '#782838', accentColor: '#993b4c' },
  { id: 'car_teal', name: 'Teal Wagon', x: 33.7, z: 48.0, rotY: 0, bodyColor: '#2b616e', accentColor: '#458391' },
  { id: 'car_forest', name: 'Forest Coupe', x: -16.0, z: -43.7, rotY: Math.PI / 2, bodyColor: '#264f3e', accentColor: '#3a6f59' },
  { id: 'car_navy', name: 'Midnight SUV', x: 50.0, z: -43.7, rotY: -Math.PI / 2, bodyColor: '#273866', accentColor: '#3b518c' },
  { id: 'car_copper', name: 'Copper Roadster', x: -50.0, z: 33.7, rotY: Math.PI / 2, bodyColor: '#b35c36', accentColor: '#d47952' },
  { id: 'car_ivory', name: 'Ivory Cruiser', x: 16.0, z: 66.3, rotY: -Math.PI / 2, bodyColor: '#d8d0c4', accentColor: '#ede6da' },
  { id: 'car_plum', name: 'Plum Sedan', x: -66.3, z: -50.0, rotY: 0, bodyColor: '#663c6e', accentColor: '#85558f' },
];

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
 * Exact exterior ground height under (x, z) so boots & wheels rest cleanly on
 * raised porches (0.42), front steps (0.20), Carol Gazebo (0.28), bridge decks (0.65..0.095),
 * plaza cobbles (0.145), roads (0.095), and sidewalks (0.055)!
 */
export function getExteriorGroundHeight(x: number, z: number): number {
  for (const h of HOUSES) {
    const dx = x - h.x;
    const dz = z - h.z;
    if (Math.abs(dx) > 8.0 || Math.abs(dz) > 8.0) continue;
    const c = Math.cos(-h.rotY);
    const s = Math.sin(-h.rotY);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    if (Math.abs(lx) <= 1.65 && lz >= h.depth / 2 - 0.15 && lz <= h.depth / 2 + 1.72) return 0.42;
    if (Math.abs(lx) <= 1.05 && lz > h.depth / 2 + 1.72 && lz <= h.depth / 2 + 2.25) return 0.2;
    if (Math.abs(lx) <= 0.92 && lz > h.depth / 2 + 2.25 && lz <= h.depth / 2 + 5.05) return 0.06;
  }

  // Carol Gazebo raised octagonal deck
  if (Math.hypot(x - GAZEBO_POS.x, z - GAZEBO_POS.z) <= 3.9) return 0.28;

  // Gently arched river bridges (smooth arch across Z = RIVER_Z!)
  if (z >= RIVER_Z - RIVER_HALF_W - 2.2 && z <= RIVER_Z + RIVER_HALF_W + 2.2) {
    for (const bx of BRIDGE_XS) {
      if (Math.abs(x - bx) <= ROAD_WIDTH / 2 + SIDEWALK_WIDTH) {
        const t = (z - RIVER_Z) / (RIVER_HALF_W + 2.2); // -1..1
        return 0.095 + Math.max(0, 1 - t * t) * 0.72;
      }
    }
  }

  if (Math.hypot(x, z) <= PLAZA_RADIUS + 0.1) return 0.145;

  const rHalf = ROAD_WIDTH / 2;
  const onRoadX = ROAD_COORDS_X.some((rx) => Math.abs(x - rx) <= rHalf);
  const onRoadZ = ROAD_COORDS_Z.some((rz) => Math.abs(z - rz) <= rHalf);
  if ((onRoadX && Math.abs(z) <= 73) || (onRoadZ && Math.abs(x) <= 73)) return 0.095;

  const cHalf = rHalf + SIDEWALK_WIDTH;
  const onSwX = ROAD_COORDS_X.some((rx) => Math.abs(x - rx) <= cHalf);
  const onSwZ = ROAD_COORDS_Z.some((rz) => Math.abs(z - rz) <= cHalf);
  if ((onSwX && Math.abs(z) <= 73) || (onSwZ && Math.abs(x) <= 73)) return 0.055;

  return 0.0;
}

/**
 * Wide-city sequential 6-clue chain spanning ALL districts & crossing the River Bridges!
 */
export const CLUES: ClueDef[] = [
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
    text: 'Welcome to Starlight City! Head east on Maple Lane to the sunny yellow hatchback. A ribbon waits by its bumper.',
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
    shortHint: 'Cross west to the Frozen Wishing Pond (SW district).',
    ctaLabel: 'Head to Wishing Pond',
    text: 'Found it! Ride far west past Maple Lane to the Frozen Wishing Pond in the southwest park. Check the glowing dock edge.',
  },
  {
    id: 'clue_3',
    step: 3,
    title: 'Wishing Pond Note',
    locationLabel: 'Frozen Wishing Pond · SW Park',
    kind: 'lawn',
    x: -42.5,
    z: 45.2,
    y: 1.25,
    shortHint: 'Cross the river north to #52 Nordic Chalet (NW Bell Court).',
    ctaLabel: 'Cross to #52 Chalet',
    text: 'Make a wish on the ice! Head north across Pine Street Bridge to #52 Nordic Stone Chalet on the far northwest Bell Court.',
  },
  {
    id: 'clue_4',
    step: 4,
    title: 'Chalet Porch Card',
    locationLabel: '#52 Nordic Chalet · Bell Court (NW)',
    kind: 'door',
    houseId: 'h_nw_far',
    x: -48.6,
    z: -49.5,
    y: 1.55,
    shortHint: 'Go south across the bridge to #41 Log Cabin (far east).',
    ctaLabel: 'Visit #41 Log Cabin',
    text: 'Nice bridge view! Head south back over the river and go all the way east to #41 Spruce Log Cabin. Check the gift tree by the reindeer.',
  },
  {
    id: 'clue_5',
    step: 5,
    title: 'Reindeer Gift Tag',
    locationLabel: '#41 Log Cabin · Far East',
    kind: 'lawn',
    x: 42.4,
    z: 18.2,
    y: 1.25,
    shortHint: 'Cross north over Lantern Bridge to the Carol Gazebo.',
    ctaLabel: 'Head to Carol Gazebo',
    text: 'Sleigh bells echoed across the river! Head north over Lantern Bridge to the glowing Carol Gazebo on the north bluff.',
    houseId: 'h_e1',
  },
  {
    id: 'clue_6',
    step: 6,
    title: 'Carol Gazebo Ribbon',
    locationLabel: 'Carol Gazebo · Riverfront Park',
    kind: 'tree',
    x: -20.8,
    z: -32.8,
    y: 1.35,
    shortHint: 'Knock on #18 Cream Tudor (far NE Bell Court).',
    ctaLabel: "Find #18 Santa's House",
    text: 'Last clue! Go east past the Holiday Mall district to #18 Cream Tudor on the far northeast corner. Look for the crimson door and candy canes.',
  },
];

export const SANTA_HOUSE = HOUSES.find((h) => h.isSantaHouse)!;
export const PLAYER_HOME = HOUSES.find((h) => h.isPlayerHome)!;

export const MORNING_NOTE = {
  title: 'Merry Christmas!',
  eyebrow: 'Home · #2',
  text: 'The whole city is glowing across the river bridges tonight. Step outside and follow the clues to find your Santa.',
};

// Bike arrives from Holly Ave & parks cleanly on SE open edge of Central Plaza!
export const BIKE_SPAWN = { x: 0.9, z: 6.45, rotY: Math.PI / 2 };
export const POND_POS = { x: -50.0, z: 48.0 };
export const GAZEBO_POS = { x: -16.0, z: -32.4 };
export const WELL_POS = { x: 50.0, z: 48.0 };
export const MALL_POS = { x: 50.0, z: -32.2 };
// Secret Car Key hidden beside the Wishing Well Snowman (self-discovery, never mentioned in clues!)
export const CAR_KEY_POS = { x: 46.15, z: 49.9 };
export const ENTRY_TREE_POS = { x: 6.8, z: 40.6 };
export const REINDEER_POS = { x: 43.8, z: 15.6 };
export const CLUE5_TREE_POS = { x: 43.2, z: 19.6 };

export const SANTA_LETTER = {
  salutation: 'Dearest Friend,',
  paragraphs: [
    'You crossed the bridges, wandered the glowing streets, and found me. That spirit will carry you far.',
    'Take good care of your health: rest well, move with joy, and be kind to yourself.',
    'Grow your wealth calmly through steady choices, patience, and pride in your work.',
    'Keep dreaming big. One honest step at a time brings your hopes closer than you know.',
    'Make time for friends, warm dinners, shared laughs, and holiday trips to bright new places.',
  ],
  closing: 'Wishing you calm nights, bright mornings, and a joyful year ahead.',
  signature: 'Warmest cheer, Santa Claus',
};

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
