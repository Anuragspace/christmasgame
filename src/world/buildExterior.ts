import * as THREE from 'three';
import { TextureBundle } from './textures';
import { NEIGHBOR_PALETTES, NeighborActor, createNeighborActor } from '../entities/neighbors';
import { buildCityExpansion } from './citySkyline';
import { CarRig, makeRetroEuropeanCar } from './vehicleModel';
import { buildStorefront } from './storefronts';
export type { CarRig } from './vehicleModel';
import {
  CLUE5_TREE_POS,
  CAR_KEY_POS,
  CircleCollider,
  ColliderBox,
  ENTRY_TREE_POS,
  GAZEBO_POS,
  HOUSES,
  HouseDef,
  MALL_POS,
  PARKED_CARS,
  PLAZA_RADIUS,
  POND_POS,
  REINDEER_POS,
  RIVER_HALF_W,
  RIVER_Z,
  ROAD_COORDS_X,
  ROAD_COORDS_Z,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
  STREETS,
  WELL_POS,
  WORLD_HALF_EXTENT,
  buildCarCollider,
  buildHouseCollider,
  getHouseDoorPoint,
  houseLocalToWorld,
} from './worldData';

export interface DoorZone {
  house: HouseDef;
  x: number;
  z: number;
}

export interface TwinkleEntry {
  material: THREE.MeshStandardMaterial;
  phase: number;
  baseIntensity: number;
  speed: number;
}

export interface HouseDoorRig {
  houseId: string;
  hinge: THREE.Group;
  neighbor: NeighborActor | null;
  interiorGlow: THREE.Mesh;
  /** World-space position right outside door for conversation camera framing */
  porchCenter: THREE.Vector3;
  /** World-space normal pointing outward from the front door */
  outwardDir: THREE.Vector3;
  state: 'closed' | 'opening' | 'open' | 'closing';
  timer: number;
  openAmt: number;
}

export interface AutoGreetSpec {
  houseId: string;
  greeting: string;
  cooldown: number;
  triggeredOnce: boolean;
}

export interface ExteriorWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  circleColliders: CircleCollider[];
  carRigs: Map<string, CarRig>;
  doorZones: DoorZone[];
  twinkles: TwinkleEntry[];
  swayTrees: Array<{ group: THREE.Object3D; phase: number; amp: number }>;
  chimneySources: THREE.Vector3[];
  setSantaCandyVisible: (visible: boolean) => void;
  setCarKeyVisible: (visible: boolean) => void;
  resetCars: () => void;
  setDoorManualOpen: (houseId: string, openAmt: number) => void;
  triggerHouseDoorGreeting: (houseId: string, holdSeconds?: number) => HouseDoorRig | null;
  resetDynamicNeighbors: () => void;
  update: (time: number, dt?: number, playerPos?: THREE.Vector3, onAmbientGreet?: (msg: string) => void) => void;
  dispose: () => void;
}

function addBoxCollider(
  colliders: ColliderBox[],
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  tag?: string
) {
  colliders.push({
    minX: x - halfW,
    maxX: x + halfW,
    minZ: z - halfD,
    maxZ: z + halfD,
    tag,
  });
}

// Shared static material cache tagged `userData.shared = true` so repeated trees, frost caps,
// trunks, garlands, and glossy ornaments share GPU material state instead of allocating hundreds of duplicates!
const sharedMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getSharedStdMat(
  color: string,
  roughness: number,
  metalness = 0,
  emissive = '#000000',
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const key = `${color.toLowerCase()}|${roughness.toFixed(3)}|${metalness.toFixed(3)}|${emissive.toLowerCase()}|${emissiveIntensity.toFixed(3)}`;
  let mat = sharedMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
    });
    mat.userData.shared = true;
    sharedMatCache.set(key, mat);
  }
  return mat;
}

/** Releases all cached static exterior materials on full teardown. */
export function disposeSharedExteriorMaterials() {
  sharedMatCache.forEach((m) => m.dispose());
  sharedMatCache.clear();
}

/**
 * Tree Component Variant B: Slender Nordic Pine with vertical draping Diwali-style fairy strands,
 * frosted mid-boughs, champagne/silver/cranberry ornaments & glowing pearl finial!
 */
function makeNordicPineTree(
  scale: number,
  twinkles: TwinkleEntry[],
  seed: number,
  lightCount = 12
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.05 * scale, 8),
    getSharedStdMat('#473022', 0.92)
  );
  trunk.position.y = 0.52 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = ['#173d36', '#1e4b41', '#1a423a', '#24584c'];
  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const radius = (1.18 - t * 0.78) * scale;
    const height = (1.28 - t * 0.34) * scale;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 12),
      getSharedStdMat(greens[i % greens.length], 0.87)
    );
    cone.position.y = (1.02 + i * 0.6) * scale;
    cone.rotation.y = seed + i * 0.8;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    if (i >= 3) {
      const frost = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.6, height * 0.38, 12),
        getSharedStdMat('#d0dced', 0.94)
      );
      frost.position.y = cone.position.y + height * 0.31;
      frost.rotation.y = cone.rotation.y;
      g.add(frost);
    }
  }

  const palette = ['#fff0ca', '#ffd182', '#d45a60', '#c8dff5'];
  const orbGeo = new THREE.SphereGeometry(0.062 * Math.min(scale, 1.4), 8, 8);
  const strands = 4;
  const perStrand = Math.max(2, Math.floor(lightCount / strands));
  for (let s = 0; s < strands; s++) {
    const angle = (s / strands) * Math.PI * 2 + seed;
    for (let k = 0; k < perStrand; k++) {
      const frac = 0.14 + (k / perStrand) * 0.72;
      const y = (0.85 + frac * 3.15) * scale;
      const r = (1.14 * (1 - frac * 0.76)) * scale;
      const col = palette[(s + k) % palette.length];
      const glow = k % 2 === 0;
      const shouldTwinkle = glow && (s + k) % 2 === 0;
      const m = shouldTwinkle
        ? new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 1.45,
            roughness: 0.22,
            metalness: 0.2,
          })
        : getSharedStdMat(col, 0.22, glow ? 0.2 : 0.72, glow ? col : '#000000', glow ? 1.45 : 0);
      const b = new THREE.Mesh(orbGeo, m);
      b.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      g.add(b);
      if (shouldTwinkle) {
        twinkles.push({
          material: m,
          phase: seed + s * 1.1 + k * 0.7,
          baseIntensity: 1.35,
          speed: 1.15 + (k % 3) * 0.3,
        });
      }
    }
  }

  const finialMat = new THREE.MeshStandardMaterial({
    color: '#fff1cc',
    emissive: '#ffd280',
    emissiveIntensity: 1.75,
    roughness: 0.18,
  });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13 * Math.min(scale, 1.35), 10, 10), finialMat);
  finial.position.y = 4.65 * scale;
  g.add(finial);
  twinkles.push({ material: finialMat, phase: seed, baseIntensity: 1.7, speed: 1.4 });

  return g;
}

function makeVariedTree(
  scale: number,
  variant: number,
  twinkles: TwinkleEntry[],
  seed: number,
  isOuter = false
): THREE.Group {
  if (variant % 2 === 1) {
    return makeNordicPineTree(scale, twinkles, seed, isOuter ? 8 : 14);
  }
  return makePineTree(scale, true, twinkles, seed, isOuter);
}

function makePineTree(
  scale: number,
  decorated: boolean,
  twinkles: TwinkleEntry[],
  seed: number,
  snowHeavy = false
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 0.9 * scale, 8),
    getSharedStdMat('#4a3324', 0.92)
  );
  trunk.position.y = 0.45 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const foliageColors = ['#1d4a3a', '#215442', '#1f4e3d', '#255c48'];
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const radius = (1.38 - t * 0.88) * scale;
    const height = (1.35 - t * 0.32) * scale;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 14),
      getSharedStdMat(foliageColors[i % foliageColors.length], 0.86)
    );
    cone.position.y = (0.98 + i * 0.66) * scale;
    cone.rotation.y = seed + i * 0.55;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    if (i >= 2 || snowHeavy) {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.64, height * 0.4, 14),
        getSharedStdMat('#ccd9ea', 0.94)
      );
      cap.position.y = cone.position.y + height * 0.31;
      cap.rotation.y = cone.rotation.y;
      cap.receiveShadow = true;
      g.add(cap);
    }
  }

  if (decorated) {
    // Festive wrapped spiral golden garland tinsel!
    const garlandPts: THREE.Vector3[] = [];
    const turns = 3.6;
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const angle = frac * turns * Math.PI * 2 + seed;
      const y = (0.8 + frac * 3.15) * scale;
      const r = (1.32 * (1 - frac * 0.78)) * scale;
      garlandPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(garlandPts);
    const garlandGeo = new THREE.TubeGeometry(curve, 44, 0.028 * Math.min(scale, 1.3), 5, false);
    const garlandMat = getSharedStdMat('#e6c36e', 0.28, 0.75, '#a67a2c', 0.32);
    g.add(new THREE.Mesh(garlandGeo, garlandMat));

    // Rich colorful glossy ornaments + warm fairy lights (static ornaments share cached materials!)
    const ornamentPalette = ['#ffd57e', '#e04f4a', '#48a178', '#f5e4be', '#ff9d54'];
    const ornamentCount = Math.max(18, Math.floor(22 * scale));
    const bulbGeo = new THREE.SphereGeometry(0.068 * Math.min(scale, 1.35), 9, 9);
    for (let i = 0; i < ornamentCount; i++) {
      const frac = 0.06 + (i / ornamentCount) * 0.82;
      const y = (0.76 + frac * 3.1) * scale;
      const r = (1.34 * (1 - frac * 0.78)) * scale;
      const angle = i * 2.399 + seed;
      const color = ornamentPalette[i % ornamentPalette.length];
      const isGlowing = i % 2 === 0;
      const mat = isGlowing
        ? new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 1.5,
            roughness: 0.22,
            metalness: 0.3,
          })
        : getSharedStdMat(color, 0.16, 0.75);
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      g.add(bulb);
      if (isGlowing) {
        twinkles.push({
          material: mat,
          phase: seed + i * 0.65,
          baseIntensity: 1.45,
          speed: 1.2 + (i % 4) * 0.3,
        });
      }
    }

    // Crisp radiant golden 5-point-inspired crossed star topper
    const starMat = new THREE.MeshStandardMaterial({
      color: '#fae08a',
      emissive: '#ffc255',
      emissiveIntensity: 2.0,
      roughness: 0.18,
      metalness: 0.8,
    });
    const starGroup = new THREE.Group();
    starGroup.position.y = 4.35 * scale;
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * scale, 0), starMat);
    s1.scale.set(0.48, 1.45, 0.28);
    const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * scale, 0), starMat);
    s2.scale.set(1.45, 0.48, 0.28);
    starGroup.add(s1, s2);
    g.add(starGroup);
    twinkles.push({
      material: starMat,
      phase: seed,
      baseIntensity: 1.9,
      speed: 1.5,
    });
  }

  return g;
}

/**
 * Adds Diwali-style cascading fairy light drapes ("jhālar") along a house facade!
 */
function addDiwaliLightCurtain(
  parent: THREE.Group,
  width: number,
  topY: number,
  z: number,
  twinkles: TwinkleEntry[],
  seed: number,
  drops = 9,
  maxDropLen = 1.05
) {
  const palette = ['#ffd482', '#ffad5c', '#ffefc4', '#f79c4c'];
  const bulbGeo = new THREE.SphereGeometry(0.052, 6, 6);
  const wireMat = new THREE.MeshBasicMaterial({ color: '#3b3328' });

  for (let i = 0; i < drops; i++) {
    const t = drops === 1 ? 0.5 : i / (drops - 1);
    const x = -width / 2 + t * width;
    // Festive scalloped wave length pattern!
    const wave = Math.sin(t * Math.PI * 2) * 0.25 + 0.75;
    const len = maxDropLen * (0.45 + 0.55 * wave);
    const bulbsInDrop = 3 + (i % 2);

    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), wireMat);
    wire.position.set(x, topY - len / 2, z);
    parent.add(wire);

    for (let b = 0; b < bulbsInDrop; b++) {
      const bf = (b + 1) / bulbsInDrop;
      const col = palette[(i + b) % palette.length];
      const m = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, m);
      bulb.position.set(x, topY - bf * len, z);
      parent.add(bulb);
      if (b === bulbsInDrop - 1 || (i + b) % 2 === 0) {
        twinkles.push({
          material: m,
          phase: seed + i * 0.55 + b * 0.85,
          baseIntensity: 1.5,
          speed: 1.3 + ((i + b) % 3) * 0.35,
        });
      }
    }
  }
}

function makeGiftBox(w: number, h: number, d: number, boxColor: string, ribbonColor: string): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.52 })
  );
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  const rMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.3,
    metalness: 0.35,
  });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, Math.min(w, d) * 0.18), rMat);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w, d) * 0.18, h + 0.03, d + 0.03), rMat);
  r2.position.y = h / 2;
  g.add(r2);

  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(Math.min(w, d) * 0.14, 0.028, 24, 6), rMat);
  bow.position.y = h + 0.05;
  bow.rotation.x = Math.PI / 2;
  g.add(bow);
  return g;
}

function makeStreetLamp(withRealLight: boolean, lightIntensity = 1.6): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({
    color: '#202632',
    roughness: 0.48,
    metalness: 0.72,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.55, 8), iron);
  base.position.y = 0.275;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 3.6, 8), iron);
  pole.position.y = 2.25;
  pole.castShadow = true;
  g.add(pole);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.14, 8), iron);
  collar.position.y = 4.02;
  g.add(collar);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.06, 7, 16),
    new THREE.MeshStandardMaterial({ color: '#1f4c39', roughness: 0.9 })
  );
  wreath.position.set(0, 3.15, 0.12);
  g.add(wreath);
  const bow = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: '#b83236', roughness: 0.6 })
  );
  bow.position.set(0, 2.94, 0.18);
  g.add(bow);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.17, 0.46, 6),
    new THREE.MeshStandardMaterial({
      color: '#ffdfaa',
      emissive: '#ffbe6e',
      emissiveIntensity: 1.9,
      roughness: 0.22,
    })
  );
  glass.position.y = 4.32;
  g.add(glass);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 6), iron);
  cap.position.y = 4.66;
  g.add(cap);

  if (withRealLight) {
    const pt = new THREE.PointLight('#ffcb88', lightIntensity, 16, 1.55);
    pt.position.set(0, 4.3, 0);
    g.add(pt);
  }
  return g;
}

function makeSnowman(scale = 1, scarfColor = '#b9353a'): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: '#dce6f3', roughness: 0.9 });
  const coalMat = new THREE.MeshStandardMaterial({ color: '#1e222b', roughness: 0.7 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 14, 12), snowMat);
  b1.position.y = 0.48 * scale;
  b1.castShadow = true;
  b1.receiveShadow = true;
  g.add(b1);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.4 * scale, 14, 12), snowMat);
  b2.position.y = 1.15 * scale;
  b2.castShadow = true;
  g.add(b2);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29 * scale, 14, 12), snowMat);
  head.position.y = 1.68 * scale;
  head.castShadow = true;
  g.add(head);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.055 * scale, 0.34 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#df7b2c', roughness: 0.65 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.67 * scale, 0.34 * scale);
  g.add(nose);

  for (const sx of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032 * scale, 6, 6), coalMat);
    eye.position.set(sx * scale, 1.76 * scale, 0.25 * scale);
    g.add(eye);
  }
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.038 * scale, 6, 6), coalMat);
    btn.position.set(0, (1.02 + i * 0.14) * scale, 0.37 * scale);
    g.add(btn);
  }

  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.25 * scale, 0.058 * scale, 8, 16),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.85 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44 * scale;
  g.add(scarf);
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.11 * scale, 0.36 * scale, 0.05 * scale),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.85 })
  );
  tail.position.set(0.18 * scale, 1.24 * scale, 0.22 * scale);
  tail.rotation.z = -0.25;
  g.add(tail);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.32 * scale, 0.05 * scale, 12), coalMat);
  brim.position.y = 1.92 * scale;
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.22 * scale, 0.32 * scale, 12), coalMat);
  crown.position.y = 2.09 * scale;
  g.add(crown);

  return g;
}

function makeReindeer(twinkles: TwinkleEntry[], phase: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#c9a16b',
    emissive: '#8f6028',
    emissiveIntensity: 0.38,
    roughness: 0.45,
    metalness: 0.25,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 10), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.85;
  body.castShadow = true;
  g.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.56, 8), bodyMat);
  neck.position.set(0, 1.18, 0.44);
  neck.rotation.x = 0.32;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bodyMat);
  head.scale.set(0.9, 0.85, 1.35);
  head.position.set(0, 1.48, 0.62);
  g.add(head);

  for (const [lx, lz] of [
    [-0.16, 0.32],
    [0.16, 0.32],
    [-0.16, -0.32],
    [0.16, -0.32],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.74, 6), bodyMat);
    leg.position.set(lx, 0.37, lz);
    g.add(leg);
  }

  const antlerMat = new THREE.MeshStandardMaterial({ color: '#e3c898', roughness: 0.4, metalness: 0.4 });
  for (const sx of [-1, 1]) {
    const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.52, 6), antlerMat);
    a1.position.set(sx * 0.14, 1.76, 0.52);
    a1.rotation.z = -sx * 0.42;
    a1.rotation.x = -0.25;
    g.add(a1);
  }

  const noseMat = new THREE.MeshStandardMaterial({
    color: '#ff6e5a',
    emissive: '#e64d3b',
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), noseMat);
  nose.position.set(0, 1.48, 0.84);
  g.add(nose);
  twinkles.push({ material: noseMat, phase, baseIntensity: 1.4, speed: 1.5 });

  return g;
}

function makeCandyCane(height = 1.15): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.35 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#b92d34', roughness: 0.35 });
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, height / segs, 10),
      i % 2 === 0 ? redMat : whiteMat
    );
    seg.position.y = (i + 0.5) * (height / segs);
    g.add(seg);
  }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.052, 8, 12, Math.PI), redMat);
  hook.position.set(0.14, height, 0);
  g.add(hook);
  return g;
}

function makeParkedCar(car: (typeof PARKED_CARS)[number], colliderIndex: number): CarRig {
  return makeRetroEuropeanCar(car, colliderIndex);
}

function makeHouse(
  house: HouseDef,
  tex: TextureBundle,
  twinkles: TwinkleEntry[],
  swayTrees: Array<{ group: THREE.Object3D; phase: number; amp: number }>,
  chimneySources: THREE.Vector3[],
  circleColliders: CircleCollider[],
  doorRigs: Map<string, HouseDoorRig>,
  candyGroups: THREE.Group[],
  idx: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(house.x, 0, house.z);
  g.rotation.y = house.rotY;

  const w = house.width;
  const d = house.depth;
  const h = house.height;

  const wallMat = (() => {
    if (house.style === 'brick') {
      return new THREE.MeshStandardMaterial({
        color: house.wallColor,
        map: tex.brickAlbedo,
        bumpMap: tex.brickBump,
        bumpScale: 0.08,
        roughness: 0.86,
      });
    }
    if (house.style === 'stone') {
      return new THREE.MeshStandardMaterial({
        color: house.wallColor,
        map: tex.stoneAlbedo,
        bumpMap: tex.stoneBump,
        bumpScale: 0.09,
        roughness: 0.88,
      });
    }
    if (house.style === 'cabin') {
      return new THREE.MeshStandardMaterial({
        color: house.wallColor,
        map: tex.logAlbedo,
        bumpMap: tex.logBump,
        bumpScale: 0.1,
        roughness: 0.82,
      });
    }
    if (house.style === 'tudor') {
      return new THREE.MeshStandardMaterial({ color: house.wallColor, roughness: 0.82 });
    }
    return new THREE.MeshStandardMaterial({
      color: house.wallColor,
      map: tex.sidingAlbedo,
      bumpMap: tex.sidingBump,
      bumpScale: 0.06,
      roughness: 0.8,
    });
  })();

  const trimMat = new THREE.MeshStandardMaterial({ color: house.trimColor, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: house.roofColor,
    map: tex.shingleAlbedo,
    bumpMap: tex.shingleBump,
    bumpScale: 0.07,
    roughness: 0.84,
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: '#d0dceb', roughness: 0.92 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe8bc',
    emissive: '#ffbc6b',
    emissiveIntensity: house.isSantaHouse ? 1.55 : house.isPlayerHome ? 1.3 : 1.05,
    roughness: 0.2,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.28, 0.48, d + 0.28),
    new THREE.MeshStandardMaterial({ color: '#5b6370', map: tex.stoneAlbedo, roughness: 0.9 })
  );
  plinth.position.y = 0.24;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const bodyH = h - 1.5;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wallMat);
  body.position.y = 0.48 + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH + 0.05, 0.24), trimMat);
      corner.position.set(sx * (w / 2 - 0.02), 0.48 + bodyH / 2, sz * (d / 2 - 0.02));
      g.add(corner);
    }
  }

  if (house.style === 'tudor') {
    const beamMat = new THREE.MeshStandardMaterial({ color: '#422e23', roughness: 0.85 });
    const hBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.2, 0.16), beamMat);
    hBeam.position.set(0, 0.48 + bodyH * 0.56, d / 2 + 0.04);
    g.add(hBeam);
    for (const bx of [-w * 0.36, -w * 0.16, w * 0.16, w * 0.36]) {
      const vBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, bodyH * 0.44, 0.14), beamMat);
      vBeam.position.set(bx, 0.48 + bodyH * 0.78, d / 2 + 0.04);
      g.add(vBeam);
    }
  }

  const eaveY = 0.48 + bodyH;
  const roofPeakH = house.style === 'aframe' ? 3.2 : 2.35;
  const roofOverhang = 0.52;
  const slopeLen = Math.hypot(d / 2 + roofOverhang, roofPeakH);
  const slopeAngle = Math.atan2(roofPeakH, d / 2 + roofOverhang);

  for (const sz of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(w + roofOverhang * 1.4, 0.22, slopeLen), roofMat);
    slope.position.set(0, eaveY + roofPeakH / 2, sz * ((d / 2 + roofOverhang) / 2));
    slope.rotation.x = sz * slopeAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);

    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(w + roofOverhang * 1.32, 0.14, slopeLen * 0.94), snowRoofMat);
    snowCap.position.set(
      0,
      eaveY + roofPeakH / 2 + Math.cos(slopeAngle) * 0.15,
      sz * ((d / 2 + roofOverhang) / 2 + Math.sin(slopeAngle) * 0.1)
    );
    snowCap.rotation.x = sz * slopeAngle;
    snowCap.receiveShadow = true;
    g.add(snowCap);
  }

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-(d / 2), 0);
  gableShape.lineTo(d / 2, 0);
  gableShape.lineTo(0, roofPeakH);
  gableShape.closePath();
  const gableGeo = new THREE.ShapeGeometry(gableShape);
  for (const sx of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, wallMat);
    gable.rotation.y = sx * (Math.PI / 2);
    gable.position.set(sx * (w / 2), eaveY, 0);
    g.add(gable);
  }

  // Chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.2, 0.95),
    new THREE.MeshStandardMaterial({ color: '#6b3832', map: tex.brickAlbedo, roughness: 0.9 })
  );
  const cx = house.isSantaHouse ? w * 0.28 : -w * 0.26;
  const cz = -d * 0.16;
  chimney.position.set(cx, eaveY + roofPeakH - 0.15, cz);
  chimney.castShadow = true;
  g.add(chimney);
  const cCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.12), snowRoofMat);
  cCap.position.set(cx, eaveY + roofPeakH + 0.98, cz);
  g.add(cCap);

  const smokeLocal = new THREE.Vector3(cx, eaveY + roofPeakH + 1.22, cz);
  smokeLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), house.rotY);
  smokeLocal.add(new THREE.Vector3(house.x, 0, house.z));
  chimneySources.push(smokeLocal);
  if (house.doubleChimneySmoke) {
    chimneySources.push(smokeLocal.clone().add(new THREE.Vector3(-0.35, 0.25, 0.18)));
  }

  // Diwali-style vertical cascading fairy light drapes ("jhālar") on front eave & porch!
  addDiwaliLightCurtain(
    g,
    w + 0.35,
    eaveY - 0.04,
    d / 2 + roofOverhang * 0.72,
    twinkles,
    idx * 1.4,
    house.isSantaHouse ? 13 : 9,
    house.isSantaHouse ? 1.25 : 0.88
  );

  // Subtle side eave lights too so houses glow festively from every lane!
  for (const sx of [-1, 1]) {
    const bulbGeo = new THREE.SphereGeometry(0.046, 6, 6);
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const m = new THREE.MeshStandardMaterial({
        color: '#ffd280',
        emissive: '#ffb85c',
        emissiveIntensity: 1.4,
      });
      const b = new THREE.Mesh(bulbGeo, m);
      b.position.set(sx * (w / 2 + 0.08), eaveY - 0.06, -d / 2 + f * d);
      g.add(b);
    }
  }

  // Front Porch
  const porchW = 3.2;
  const porchD = 1.65;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(porchW, 0.42, porchD),
    new THREE.MeshStandardMaterial({ color: '#6b5646', roughness: 0.88 })
  );
  deck.position.set(0, 0.21, d / 2 + porchD / 2);
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.2, 0.48),
    new THREE.MeshStandardMaterial({ color: '#6b5646', roughness: 0.88 })
  );
  step.position.set(0, 0.1, d / 2 + porchD + 0.24);
  step.receiveShadow = true;
  g.add(step);

  for (const px of [-porchW / 2 + 0.16, porchW / 2 - 0.16]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.18), trimMat);
    pillar.position.set(px, 1.64, d / 2 + porchD - 0.16);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.45, 0.18, porchD + 0.4), roofMat);
  porchRoof.position.set(0, 2.95, d / 2 + porchD / 2 + 0.05);
  porchRoof.rotation.x = 0.16;
  porchRoof.castShadow = true;
  g.add(porchRoof);
  const porchSnow = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.4, 0.09, porchD + 0.34), snowRoofMat);
  porchSnow.position.set(0, 3.07, d / 2 + porchD / 2 + 0.05);
  porchSnow.rotation.x = 0.16;
  g.add(porchSnow);

  // Small porch fairy-light curtain
  addDiwaliLightCurtain(g, porchW + 0.15, 2.84, d / 2 + porchD + 0.12, twinkles, idx * 2.1 + 0.5, 6, 0.5);

  if (house.style === 'bakery') {
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.14, 1.1),
      new THREE.MeshStandardMaterial({ color: '#b53838', roughness: 0.7 })
    );
    awning.position.set(0, 2.65, d / 2 + 0.55);
    awning.rotation.x = 0.35;
    g.add(awning);
  }

  // Front Door with REAL HINGE + warm doorway interior backing + friendly neighbor!
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.28, 0.18), trimMat);
  doorFrame.position.set(0, 1.56, d / 2 + 0.03);
  g.add(doorFrame);

  // Warm illuminated doorway vestibule visible whenever the door swings open
  const interiorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 2.12),
    new THREE.MeshBasicMaterial({ color: '#ffcf86' })
  );
  interiorGlow.position.set(0, 1.5, d / 2 + 0.035);
  interiorGlow.visible = false;
  g.add(interiorGlow);

  // Hinge pivot on the LEFT jamb so door swings naturally open inward/outward
  const doorHinge = new THREE.Group();
  doorHinge.position.set(-0.58, 1.5, d / 2 + 0.09);
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 2.12, 0.13),
    new THREE.MeshStandardMaterial({ color: house.doorColor, roughness: 0.52 })
  );
  doorMesh.position.set(0.58, 0, 0);
  doorHinge.add(doorMesh);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#d8b262', roughness: 0.25, metalness: 0.85 })
  );
  knob.position.set(0.96, -0.08, 0.09);
  doorHinge.add(knob);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.08, 8, 18),
    new THREE.MeshStandardMaterial({ color: '#1f4e39', roughness: 0.9 })
  );
  wreath.position.set(0.58, 0.38, 0.1);
  doorHinge.add(wreath);
  const wBow = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: house.wreathColor, roughness: 0.55 })
  );
  wBow.position.set(0.58, 0.06, 0.13);
  doorHinge.add(wBow);
  g.add(doorHinge);

  // Friendly neighbor hidden inside doorway (uses consistent palette; #24 owner is the cyclist!)
  let doorNeighbor: NeighborActor | null = null;
  if (!house.isSantaHouse && !house.isPlayerHome) {
    const pIdx = house.id === 'h_ne' ? 1 : idx % NEIGHBOR_PALETTES.length;
    doorNeighbor = createNeighborActor(NEIGHBOR_PALETTES[pIdx]);
    doorNeighbor.group.position.set(0, 0.42, d / 2 - 0.15);
    doorNeighbor.group.visible = false;
    g.add(doorNeighbor.group);
  }
  const porchWorld = houseLocalToWorld(house, 0, d / 2 + 1.15);
  const outWorld = new THREE.Vector3(Math.sin(house.rotY), 0, Math.cos(house.rotY));
  doorRigs.set(house.id, {
    houseId: house.id,
    hinge: doorHinge,
    neighbor: doorNeighbor,
    interiorGlow,
    porchCenter: new THREE.Vector3(porchWorld.x, 1.5, porchWorld.z),
    outwardDir: outWorld,
    state: 'closed',
    timer: 0,
    openAmt: 0,
  });

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.48),
    new THREE.MeshStandardMaterial({ map: tex.houseNumberMap(house.number), roughness: 0.4 })
  );
  plaque.position.set(-1.12, 1.98, d / 2 + 0.1);
  g.add(plaque);

  // Porch lanterns
  const lanternPositions = house.doubleLanterns ? [-0.95, 0.95] : [0.95];
  for (const lx of lanternPositions) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.34, 0.22),
      new THREE.MeshStandardMaterial({ color: '#b88f44', roughness: 0.3, metalness: 0.78 })
    );
    housing.position.set(lx, 2.02, d / 2 + 0.26);
    g.add(housing);
    const lGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.16),
      new THREE.MeshStandardMaterial({
        color: '#ffe6b0',
        emissive: '#ffbc66',
        emissiveIntensity: house.isSantaHouse ? 2.2 : 1.5,
        roughness: 0.2,
      })
    );
    lGlow.position.set(lx, 2.02, d / 2 + 0.27);
    g.add(lGlow);
  }
  if (house.isSantaHouse) {
    const santaGlow = new THREE.PointLight('#ffbf73', 2.8, 17, 1.45);
    santaGlow.position.set(0, 2.5, d / 2 + 1.8);
    g.add(santaGlow);
  }

  // Warm windows
  const addWindow = (wx: number, wy: number, wz: number, ww: number, wh: number, ry = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.22, wh + 0.22, 0.12), trimMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), windowGlowMat);
    pane.position.z = 0.068;
    wg.add(pane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, wh, 0.08), trimMat);
    mullionV.position.z = 0.072;
    wg.add(mullionV);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.06, 0.08), trimMat);
    mullionH.position.z = 0.072;
    wg.add(mullionH);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.34, 0.12, 0.24), trimMat);
    sill.position.set(0, -wh / 2 - 0.08, 0.08);
    wg.add(sill);
    g.add(wg);
  };

  for (const sx of [-1, 1]) {
    addWindow(sx * (w * 0.31), 1.82, d / 2 + 0.02, 1.15, 1.25, 0);
    if (bodyH > 4.1) addWindow(sx * (w * 0.28), 3.65, d / 2 + 0.02, 0.96, 1.05, 0);
    addWindow(sx * (w / 2 + 0.02), 2.1, 0, 1.05, 1.15, sx * (Math.PI / 2));

    // Charming flower boxes beneath front windows on cottages & townhouses!
    if (house.style === 'cottage' || house.style === 'brick' || house.style === 'colonial') {
      const fBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.2, 0.26),
        new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.86 })
      );
      fBox.position.set(sx * (w * 0.31), 1.08, d / 2 + 0.22);
      g.add(fBox);
      for (let fi = -1; fi <= 1; fi++) {
        const bl = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 6, 6),
          new THREE.MeshStandardMaterial({ color: ['#f06aab', '#ff9b42', '#e8d464'][(fi + 1) % 3] })
        );
        bl.position.set(sx * (w * 0.31) + fi * 0.32, 1.22, d / 2 + 0.22);
        g.add(bl);
      }
    }
  }

  // ---- Distinct Structural Architectural Archetypes (NOT mere recolors!) ----
  const archWoodMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.8 });
  const archStoneMat = new THREE.MeshStandardMaterial({ color: '#5f6778', roughness: 0.88 });
  if (house.style === 'colonial') {
    // 2nd-floor projecting family balcony with wooden balustrade railing!
    const balDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.35), archWoodMat);
    balDeck.position.set(0, 3.12, d / 2 + 0.68);
    balDeck.castShadow = true;
    g.add(balDeck);
    const balRail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), trimMat);
    balRail.position.set(0, 3.92, d / 2 + 1.3);
    g.add(balRail);
    for (let bx = -1.65; bx <= 1.65; bx += 0.55) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), trimMat);
      sp.position.set(bx, 3.52, d / 2 + 1.3);
      g.add(sp);
    }
  } else if (house.style === 'brick') {
    // European Townhouse wrought-iron Juliet balcony + steep upper gable dormer!
    const julRail = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.58, 0.18),
      new THREE.MeshStandardMaterial({ color: '#222636', metalness: 0.72, roughness: 0.4 })
    );
    julRail.position.set(0, 3.45, d / 2 + 0.28);
    g.add(julRail);
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1.6), wallMat);
    dormer.position.set(0, eaveY + 1.05, d / 4);
    g.add(dormer);
    const dRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 4), roofMat);
    dRoof.rotation.y = Math.PI / 4;
    dRoof.position.set(0, eaveY + 2.15, d / 4);
    g.add(dRoof);
  } else if (house.style === 'victorian') {
    // Corner octagonal turret bay tower rising prominently above the roofline!
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, bodyH + 1.8, 8), wallMat);
    turret.position.set(w / 2 - 0.55, (bodyH + 1.8) / 2 + 0.4, d / 2 - 0.55);
    turret.castShadow = true;
    g.add(turret);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.78, 2.8, 8), roofMat);
    spire.position.set(w / 2 - 0.55, bodyH + 3.4, d / 2 - 0.55);
    g.add(spire);
  } else if (house.style === 'aframe') {
    // Iconic soaring triangular upper loft glass glowing through steep A-frame pitch!
    const loftGlass = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.4, 3), windowGlowMat);
    loftGlass.scale.set(1.2, 1.0, 0.14);
    loftGlass.position.set(0, eaveY + 1.0, d / 2 + 0.08);
    g.add(loftGlass);
    // Steep side ski-chalet roof wings hugging the exact house body collider
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH + 1.4, d + 0.4), roofMat);
      wing.position.set(sx * (w / 2 + 0.12), bodyH * 0.56, 0);
      wing.rotation.z = sx * 0.22;
      g.add(wing);
    }
  } else if (house.style === 'cabin' || house.style === 'stone') {
    // Rustic side firewood lean-to extension + stacked split logs!
    const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, d * 0.62), roofMat);
    shedRoof.position.set(-w / 2 - 0.9, 2.35, -0.4);
    shedRoof.rotation.z = 0.25;
    g.add(shedRoof);
    const logStack = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.15, d * 0.52),
      new THREE.MeshStandardMaterial({ color: '#70492e', roughness: 0.95 })
    );
    logStack.position.set(-w / 2 - 0.72, 0.58, -0.4);
    g.add(logStack);
  }

  // Low front stone/timber garden fence framing residential yards!
  for (const sx of [-1, 1]) {
    const fRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.52, 0.14), archStoneMat);
    fRail.position.set(sx * (w * 0.34), 0.26, d / 2 + 4.05);
    g.add(fRail);
    const fCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.1, 0.2), snowRoofMat);
    fCap.position.set(sx * (w * 0.34), 0.56, d / 2 + 4.05);
    g.add(fCap);
  }

  // Front walkway extending cleanly flush to sidewalk for Player's Home (#2) & houses!
  const walkLen = house.isPlayerHome ? 8.4 : 3.6;
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.06, walkLen),
    new THREE.MeshStandardMaterial({ color: '#788090', roughness: 0.9 })
  );
  walkway.position.set(0, 0.03, d / 2 + 1.4 + walkLen / 2);
  walkway.receiveShadow = true;
  g.add(walkway);

  // Extra cozy landscaped garden border & warm pathway bollard lights for Player Home (#2)!
  if (house.isPlayerHome) {
    const bollardMat = new THREE.MeshStandardMaterial({ color: '#222634', metalness: 0.72, roughness: 0.42 });
    const glowMat = new THREE.MeshStandardMaterial({ color: '#ffdf9c', emissive: '#ffbc62', emissiveIntensity: 1.9 });
    for (const sx of [-1.2, 1.2]) {
      for (const bz of [d / 2 + 3.2, d / 2 + 5.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.62, 8), bollardMat);
        post.position.set(sx, 0.31, bz);
        g.add(post);
        const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8), glowMat);
        bulb.position.set(sx, 0.66, bz);
        g.add(bulb);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.09, 10), bollardMat);
        cap.position.set(sx, 0.76, bz);
        g.add(cap);
      }
    }
    // Side garden hedges wrapping left & right edges of #2 front lawn
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#21543d', roughness: 0.88 });
    for (const sx of [-1, 1]) {
      const sideH = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 5.2), hedgeMat);
      sideH.position.set(sx * (w / 2 + 1.2), 0.28, d / 2 + 1.8);
      g.add(sideH);
    }
  }

  const treeSide = idx % 2 === 0 ? 1 : -1;
  const localTreeX = treeSide * (w * 0.34);
  const localTreeZ = d / 2 + 2.45;
  const lawnTree = makeVariedTree(0.66, idx, twinkles, idx * 3.1 + 1.2);
  lawnTree.position.set(localTreeX, 0, localTreeZ);
  g.add(lawnTree);
  swayTrees.push({ group: lawnTree, phase: idx * 1.4, amp: 0.012 });
  const worldTreePt = houseLocalToWorld(house, localTreeX, localTreeZ);
  circleColliders.push({ x: worldTreePt.x, z: worldTreePt.z, radius: 1.28, tag: `lawn_tree_${house.id}` });

  const gColors = [
    ['#a83238', '#e5c16d'],
    ['#265341', '#e0d6c2'],
    ['#3c5a8a', '#e5c16d'],
  ];
  for (let gi = 0; gi < 2; gi++) {
    const [bc, rc] = gColors[(idx + gi) % gColors.length];
    const box = makeGiftBox(0.38 + gi * 0.08, 0.28 + gi * 0.06, 0.38, bc, rc);
    box.position.set(treeSide * (w * 0.34) + (gi === 0 ? -0.45 : 0.42), 0, d / 2 + 3.02);
    box.rotation.y = 0.35 + gi * 0.6;
    g.add(box);
  }

  const mbPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 1.05, 0.11),
    new THREE.MeshStandardMaterial({ color: '#4c3a2b', roughness: 0.88 })
  );
  mbPost.position.set(-treeSide * 1.45, 0.525, d / 2 + 3.7);
  g.add(mbPost);
  const mbBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.26, 0.48),
    new THREE.MeshStandardMaterial({
      color: house.isSantaHouse ? '#a8232c' : house.isPlayerHome ? '#b88b3a' : '#264459',
      roughness: 0.45,
    })
  );
  mbBox.position.set(-treeSide * 1.45, 1.12, d / 2 + 3.7);
  g.add(mbBox);

  if (house.landmark === 'snowmen') {
    // Placed cleanly on #22's side snowy lawn (never on sidewalk!) WITH solid colliders!
    const sm1 = makeSnowman(0.95, '#b83238');
    sm1.position.set(-w / 2 - 1.35, 0, d / 2 - 0.8);
    g.add(sm1);
    const wp1 = houseLocalToWorld(house, -w / 2 - 1.35, d / 2 - 0.8);
    circleColliders.push({ x: wp1.x, z: wp1.z, radius: 0.68, tag: 'snowman_22_a' });

    const sm2 = makeSnowman(0.68, '#2d6a57');
    sm2.position.set(-w / 2 - 2.25, 0, d / 2 + 0.15);
    g.add(sm2);
    const wp2 = houseLocalToWorld(house, -w / 2 - 2.25, d / 2 + 0.15);
    circleColliders.push({ x: wp2.x, z: wp2.z, radius: 0.52, tag: 'snowman_22_b' });
  }

  if (house.landmark === 'candyArch') {
    // Hidden initially so Santa's house blends naturally until AFTER Clue 5 is discovered!
    const candyGroup = new THREE.Group();
    candyGroup.visible = false;
    for (const cz of [d / 2 + 2.4, d / 2 + 3.45, d / 2 + 4.45]) {
      for (const sx of [-1.18, 1.18]) {
        const cane = makeCandyCane(1.08);
        cane.position.set(sx, 0, cz);
        cane.rotation.y = sx > 0 ? Math.PI : 0;
        candyGroup.add(cane);
      }
    }
    const extraW = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.09, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#1f4e39', roughness: 0.88 })
    );
    extraW.position.set(0, 3.85, d / 2 + 0.14);
    candyGroup.add(extraW);
    g.add(candyGroup);
    candyGroups.push(candyGroup);
  }

  return g;
}

function makeWasteBin(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.18, 0.62, 10),
    new THREE.MeshStandardMaterial({ color: '#264f3e', roughness: 0.58, metalness: 0.35 })
  );
  body.position.y = 0.31;
  body.castShadow = true;
  g.add(body);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.032, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#1b1f29', metalness: 0.72, roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.62;
  g.add(rim);
  return g;
}

/**
 * Completely Redesigned Wishing Pond Park (SW District):
 * - Organic curved natural shoreline (NOT a bare circle!) with dark pond bed & calm reflective water
 * - Shoreline boulders, cattails/reeds & lily pads
 * - Continuous circular cobblestone promenade path + arched wooden entrance gate (east side)
 * - Continuous wooden post-and-rail garden barricade + layered perimeter planting beds
 * - 3 benches facing the water, classic park lamps, waste bins & grounded wooden viewing deck!
 */
function buildFrozenPond(
  scene: THREE.Scene,
  circleColliders: CircleCollider[],
  twinkles: TwinkleEntry[]
) {
  const g = new THREE.Group();
  g.position.set(POND_POS.x, 0, POND_POS.z);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b472e', roughness: 0.84 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#202634', roughness: 0.48, metalness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#5c6578', roughness: 0.9 });
  const cobbleMat = new THREE.MeshStandardMaterial({
    color: '#7a8296',
    roughness: 0.86,
  });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#225840', roughness: 0.88 });
  const reedMat = new THREE.MeshStandardMaterial({ color: '#4d6b44', roughness: 0.88 });
  const lilyMat = new THREE.MeshStandardMaterial({ color: '#39734c', roughness: 0.72 });

  // Natural multi-lobe curved shoreline shape
  const makeOrganicShape = (scaleFactor: number) => {
    const s = new THREE.Shape();
    const pts = 40;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const lobe = 1.0 + 0.1 * Math.sin(a * 3.0 + 0.4) + 0.06 * Math.cos(a * 2.0 - 0.6);
      const x = Math.cos(a) * 5.2 * lobe * scaleFactor;
      const y = Math.sin(a) * 4.5 * lobe * scaleFactor;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    return s;
  };

  // Continuous circular cobblestone park promenade path (r = 6.9..9.1m)
  const prom = new THREE.Mesh(new THREE.RingGeometry(6.9, 9.15, 48), cobbleMat);
  prom.rotation.x = -Math.PI / 2;
  prom.position.y = 0.04;
  prom.receiveShadow = true;
  g.add(prom);

  // Dark submerged pond bed underneath water (guarantees zero snow bleed-through!)
  const bed = new THREE.Mesh(
    new THREE.ShapeGeometry(makeOrganicShape(1.0)),
    new THREE.MeshStandardMaterial({ color: '#112233', roughness: 0.96 })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.03;
  g.add(bed);

  // Calm realistic twilight pond water shader (NO bright white glare blob!)
  const iceShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCenterColor: { value: new THREE.Color('#163654') },
      uEdgeColor: { value: new THREE.Color('#2c627a') },
      uGlowColor: { value: new THREE.Color('#ffbe6b') },
      uMoonColor: { value: new THREE.Color('#b6d4f5') },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCenterColor;
      uniform vec3 uEdgeColor;
      uniform vec3 uGlowColor;
      uniform vec3 uMoonColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      void main() {
        vec2 local = vWorldPos.xz - vec2(-50.0, 48.0);
        float dist = length(local / vec2(5.2, 4.5));
        float w1 = noise(local * 0.9 + vec2(uTime * 0.18, -uTime * 0.12));
        float w2 = noise(local * 2.1 + vec2(-uTime * 0.24, uTime * 0.16));
        float ripple = w1 * 0.6 + w2 * 0.4;

        vec3 col = mix(uCenterColor, uEdgeColor, smoothstep(0.18, 0.95, dist + (ripple - 0.5) * 0.14));

        // Gentle concentric ring ripple around dock
        float ring = sin(length(local - vec2(4.2, -1.6)) * 5.2 - uTime * 2.4) * 0.5 + 0.5;
        col += vec3(0.12, 0.22, 0.28) * ring * exp(-length(local - vec2(4.2, -1.6)) * 0.45) * 0.4;

        // Subtle sky shimmer & warm dock lantern reflection
        float shimmer = smoothstep(0.62, 0.88, ripple);
        col += uMoonColor * shimmer * 0.16;
        vec2 lampSpot = vec2(4.0, -1.7);
        float lRefl = exp(-dot(local - lampSpot, local - lampSpot) * 0.28);
        col += uGlowColor * lRefl * (0.28 + 0.05 * sin(uTime * 2.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const water = new THREE.Mesh(new THREE.ShapeGeometry(makeOrganicShape(1.0)), iceShaderMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.085;
  g.add(water);

  // Shoreline boulders, reeds, lily pads & layered garden border around organic perimeter
  const flowerCols = ['#f06aab', '#ff9b42', '#e8d464', '#5be0cc'];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const lobe = 1.0 + 0.1 * Math.sin(a * 3.0 + 0.4) + 0.06 * Math.cos(a * 2.0 - 0.6);
    const sx = Math.cos(a) * 5.35 * lobe;
    const sz = -Math.sin(a) * 4.65 * lobe;
    // Skip right on the viewing dock entrance
    if (sx > 3.5 && Math.abs(sz + 1.8) < 1.9) continue;

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.11, 0), stoneMat);
    rock.scale.set(1.2, 0.58, 1.0);
    rock.position.set(sx, 0.14, sz);
    g.add(rock);

    if (i % 3 === 0) {
      for (let r = 0; r < 4; r++) {
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.65 + (r % 2) * 0.25, 5), reedMat);
        blade.position.set(sx + (r - 1.5) * 0.15, 0.34, sz + ((r % 2) - 0.5) * 0.12);
        blade.rotation.z = (r - 1.5) * 0.08;
        g.add(blade);
      }
    }
    if (i % 4 === 0) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.34, 12, 0.25, Math.PI * 1.85), lilyMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(sx * 0.78, 0.095, sz * 0.78);
      g.add(pad);
    }
  }

  // Continuous outer wooden post-and-rail garden barricade (opening at East entrance gate!)
  const fenceSegs = 28;
  for (let i = 0; i < fenceSegs; i++) {
    const a1 = (i / fenceSegs) * Math.PI * 2;
    const a2 = ((i + 1) / fenceSegs) * Math.PI * 2;
    const am = (a1 + a2) / 2;
    const r = 9.55;
    // Leave clean wide entrance gate on East side facing Pine Street (angle ~ 0)
    if (Math.abs(Math.sin(am)) < 0.28 && Math.cos(am) > 0.8) continue;
    const x1 = Math.cos(a1) * r;
    const z1 = Math.sin(a1) * r;
    const x2 = Math.cos(a2) * r;
    const z2 = Math.sin(a2) * r;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rot = Math.atan2(x2 - x1, z2 - z1);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), woodMat);
    post.position.set(x1, 0.46, z1);
    g.add(post);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, len + 0.04), woodMat);
    rTop.position.set((x1 + x2) / 2, 0.78, (z1 + z2) / 2);
    rTop.rotation.y = rot;
    g.add(rTop);
    const rLow = rTop.clone();
    rLow.position.y = 0.42;
    g.add(rLow);
    circleColliders.push({
      x: POND_POS.x + Math.cos(am) * r,
      z: POND_POS.z + Math.sin(am) * r,
      radius: 0.65,
      tag: 'pond_fence',
    });

    // Layered shrubs & blooms nestled inside the wooden garden border!
    if (i % 2 === 0) {
      const fx = Math.cos(am) * 10.1;
      const fz = Math.sin(am) * 10.1;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), shrubMat);
      bush.scale.set(1.2, 0.72, 1.2);
      bush.position.set(fx, 0.26, fz);
      g.add(bush);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 6, 6),
        new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length] })
      );
      bloom.position.set(fx, 0.52, fz);
      g.add(bloom);
    }
  }

  // Grand arched wooden Park Entrance Gate on East side connecting straight to Pine Street!
  for (const gz of [-2.4, 2.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.85, 0.32), woodMat);
    pillar.position.set(9.55, 1.42, gz);
    g.add(pillar);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffbe66', emissiveIntensity: 1.9 })
    );
    lantern.position.set(9.55, 2.98, gz);
    g.add(lantern);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 5.2), woodMat);
  archBeam.position.set(9.55, 2.75, 0);
  g.add(archBeam);
  // Paved entry connector from park gate straight to Pine Street sidewalk
  const entryWalk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 3.2), cobbleMat);
  entryWalk.position.set(11.4, 0.025, 0);
  entryWalk.receiveShadow = true;
  g.add(entryWalk);

  // 3 Wooden Park Benches facing the pond + waste bins!
  for (const ang of [Math.PI * 0.55, Math.PI * 1.15, -Math.PI * 0.48]) {
    const bench = new THREE.Group();
    bench.position.set(Math.cos(ang) * 8.15, 0.04, Math.sin(ang) * 8.15);
    bench.rotation.y = -ang - Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.52), woodMat);
    seat.position.y = 0.44;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.46, 0.08), woodMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.12;
    bench.add(back);
    for (const sx of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.46), ironMat);
      leg.position.set(sx, 0.22, 0);
      bench.add(leg);
    }
    g.add(bench);
    circleColliders.push({
      x: POND_POS.x + Math.cos(ang) * 8.15,
      z: POND_POS.z + Math.sin(ang) * 8.15,
      radius: 1.05,
      tag: 'pond_bench',
    });
  }
  const pondBin = makeWasteBin();
  pondBin.position.set(8.3, 0.04, 2.8);
  g.add(pondBin);

  // Grounded Wooden Viewing Deck on stout pilings with wooden safety railings
  const dock = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.6), woodMat);
  dock.position.set(5.85, 0.24, -1.9);
  dock.castShadow = true;
  dock.receiveShadow = true;
  g.add(dock);
  for (const [px, pz] of [
    [4.45, -3.05], [4.45, -0.75], [7.25, -3.05], [7.25, -0.75],
  ]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.56, 8), woodMat);
    pile.position.set(px, 0.2, pz);
    g.add(pile);
  }
  for (const lz of [-3.12, -0.68]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.48, 8), woodMat);
    post.position.set(7.1, 1.04, lz);
    g.add(post);
    const lMat = new THREE.MeshStandardMaterial({ color: '#ffdf9c', emissive: '#ffbc62', emissiveIntensity: 1.85 });
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lMat);
    lantern.position.set(7.1, 1.86, lz);
    g.add(lantern);
    twinkles.push({ material: lMat, phase: lz, baseIntensity: 1.7, speed: 1.4 });
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.08), woodMat);
    sideRail.position.set(5.85, 0.92, lz);
    g.add(sideRail);
  }

  const pondLight = new THREE.PointLight('#ffca80', 1.8, 18, 1.45);
  pondLight.position.set(4.5, 2.7, -1.8);
  g.add(pondLight);

  scene.add(g);
  circleColliders.push({ x: POND_POS.x, z: POND_POS.z, radius: 5.95, tag: 'frozen_pond' });
  circleColliders.push({ x: POND_POS.x + 7.1, z: POND_POS.z - 3.12, radius: 0.35, tag: 'pond_lantern' });
  circleColliders.push({ x: POND_POS.x + 7.1, z: POND_POS.z - 0.68, radius: 0.35, tag: 'pond_lantern' });

  return iceShaderMat;
}

/**
 * Festive Carol Gazebo in Northeast Park — octagonal roof, Diwali drapes, hot cocoa cart!
 */
function buildCarolGazebo(
  scene: THREE.Scene,
  colliders: ColliderBox[],
  circleColliders: CircleCollider[],
  twinkles: TwinkleEntry[]
) {
  const g = new THREE.Group();
  g.position.set(GAZEBO_POS.x, 0, GAZEBO_POS.z);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ede3d1', roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.84 });

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 0.28, 8), woodMat);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  g.add(deck);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 3.35;
    const pz = Math.sin(a) * 3.35;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.8, 8), trimMat);
    pillar.position.set(px, 1.62, pz);
    pillar.castShadow = true;
    g.add(pillar);
    circleColliders.push({ x: GAZEBO_POS.x + px, z: GAZEBO_POS.z + pz, radius: 0.24, tag: 'gazebo_pillar' });

    // Warm string bulb between pillars
    const a2 = ((i + 1) / 8) * Math.PI * 2;
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      const bx = THREE.MathUtils.lerp(Math.cos(a) * 3.35, Math.cos(a2) * 3.35, f);
      const bz = THREE.MathUtils.lerp(Math.sin(a) * 3.35, Math.sin(a2) * 3.35, f);
      const by = 2.88 - Math.sin(f * Math.PI) * 0.28;
      const bm = new THREE.MeshStandardMaterial({
        color: '#ffd584',
        emissive: '#ffbc62',
        emissiveIntensity: 1.75,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bm);
      bulb.position.set(bx, by, bz);
      g.add(bulb);
      twinkles.push({ material: bm, phase: i + k * 0.6, baseIntensity: 1.6, speed: 1.3 });
    }
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.1, 8), roofMat);
  roof.position.y = 4.05;
  roof.castShadow = true;
  g.add(roof);
  const roofSnow = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 1.05, 8),
    new THREE.MeshStandardMaterial({ color: '#cfdceb', roughness: 0.92 })
  );
  roofSnow.position.y = 4.35;
  g.add(roofSnow);

  // Small hot cocoa cart inside gazebo
  const cart = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.85, 0.72),
    new THREE.MeshStandardMaterial({ color: '#9c2d35', roughness: 0.55 })
  );
  cart.position.set(0, 0.7, 0);
  g.add(cart);
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: '#d8b464', metalness: 0.78, roughness: 0.25 })
  );
  kettle.position.set(0, 1.3, 0);
  g.add(kettle);

  const gzLight = new THREE.PointLight('#ffcb82', 2.4, 18, 1.45);
  gzLight.position.set(0, 2.9, 0);
  g.add(gzLight);

  scene.add(g);
  addBoxCollider(colliders, GAZEBO_POS.x, GAZEBO_POS.z, 0.85, 0.48, 'cocoa_cart');
}

/**
 * Festive Wishing Well & Snowman Corner in SE Park
 */
function buildWishingWellPark(
  scene: THREE.Scene,
  tex: TextureBundle,
  colliders: ColliderBox[],
  circleColliders: CircleCollider[],
  twinkles: TwinkleEntry[]
): { update: (time: number) => void } {
  const g = new THREE.Group();
  g.position.set(WELL_POS.x, 0, WELL_POS.z);

  const timberMat = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#222634', metalness: 0.72, roughness: 0.42 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#767f90',
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.06,
    roughness: 0.88,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: tex.cobbleAlbedo,
    bumpMap: tex.cobbleBump,
    bumpScale: 0.05,
    roughness: 0.8,
  });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#21543d', roughness: 0.88 });
  const bollardGlow = new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffbc62', emissiveIntensity: 1.8 });

  // Landscaped polygonal cobblestone courtyard plaza (matches Central Plaza!) + timber edging ring
  const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.85, 0.09, 24), cobbleMat);
  courtyard.position.y = 0.045;
  courtyard.receiveShadow = true;
  g.add(courtyard);

  const borderRing = new THREE.Mesh(new THREE.TorusGeometry(5.62, 0.16, 8, 36), timberMat);
  borderRing.rotation.x = Math.PI / 2;
  borderRing.position.y = 0.12;
  g.add(borderRing);

  // Paved stone entrance walkway connecting west flush to Lantern Road sidewalk!
  const walkPath = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.06, 2.8), cobbleMat);
  walkPath.position.set(-9.1, 0.03, 0);
  walkPath.receiveShadow = true;
  g.add(walkPath);

  // Arched wooden garden entrance gate on the West side facing Lantern Road
  for (const gz of [-1.75, 1.75]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.28), timberMat);
    pillar.position.set(-5.6, 1.375, gz);
    pillar.castShadow = true;
    g.add(pillar);
    const capLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bollardGlow);
    capLamp.position.set(-5.6, 2.88, gz);
    g.add(capLamp);
  }
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 4.0), timberMat);
  gateBeam.position.set(-5.6, 2.66, 0);
  g.add(gateBeam);

  // Continuous low wooden post-and-rail park barricade (r = 7.4m, open at West entrance gate!)
  const fenceSegs = 22;
  const fR = 7.45;
  for (let i = 0; i < fenceSegs; i++) {
    const a1 = (i / fenceSegs) * Math.PI * 2;
    const a2 = ((i + 1) / fenceSegs) * Math.PI * 2;
    const am = (a1 + a2) / 2;
    // Leave clean wide entrance gate opening facing West (-X)
    if (Math.cos(am) < -0.8 && Math.abs(Math.sin(am)) < 0.36) continue;
    const x1 = Math.cos(a1) * fR;
    const z1 = Math.sin(a1) * fR;
    const x2 = Math.cos(a2) * fR;
    const z2 = Math.sin(a2) * fR;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rot = Math.atan2(x2 - x1, z2 - z1);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), timberMat);
    post.position.set(x1, 0.44, z1);
    g.add(post);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, len + 0.04), timberMat);
    topRail.position.set((x1 + x2) / 2, 0.74, (z1 + z2) / 2);
    topRail.rotation.y = rot;
    g.add(topRail);
    const midRail = topRail.clone();
    midRail.position.y = 0.4;
    g.add(midRail);
    circleColliders.push({
      x: WELL_POS.x + Math.cos(am) * fR,
      z: WELL_POS.z + Math.sin(am) * fR,
      radius: 0.55,
      tag: 'well_fence',
    });
  }

  // Batched layered garden planting beds (shared geometry & materials via InstancedMesh!)
  const flowerCols = ['#f06aab', '#f2cf68', '#a674e6', '#ff9b42'];
  const shrubGeo = new THREE.IcosahedronGeometry(0.32, 0);
  const bloomGeo = new THREE.SphereGeometry(0.11, 6, 6);
  const shrubMats: THREE.Matrix4[] = [];
  const bloomBuckets: THREE.Matrix4[][] = [[], [], [], []];
  const dm = new THREE.Object3D();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    if (Math.cos(a) < -0.78 && Math.abs(Math.sin(a)) < 0.4) continue;
    const fx = Math.cos(a) * 5.25;
    const fz = Math.sin(a) * 5.25;
    dm.position.set(fx, 0.2, fz);
    dm.rotation.set(0, a, 0);
    dm.scale.set(1.28, 0.74, 1.28);
    dm.updateMatrix();
    shrubMats.push(dm.matrix.clone());

    dm.position.set(fx + Math.cos(a) * 0.08, 0.42, fz + Math.sin(a) * 0.08);
    dm.scale.set(1, 1, 1);
    dm.updateMatrix();
    bloomBuckets[i % 4].push(dm.matrix.clone());

    // Extra back-row lush shrub cluster between inner ring & outer fence
    if (i % 2 === 0) {
      dm.position.set(Math.cos(a) * 6.5, 0.24, Math.sin(a) * 6.5);
      dm.scale.set(1.55, 0.9, 1.55);
      dm.updateMatrix();
      shrubMats.push(dm.matrix.clone());
    }
  }
  const sInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubMats.length);
  shrubMats.forEach((m, i) => sInst.setMatrixAt(i, m));
  sInst.instanceMatrix.needsUpdate = true;
  g.add(sInst);
  bloomBuckets.forEach((arr, bi) => {
    if (arr.length === 0) return;
    const fm = new THREE.MeshStandardMaterial({
      color: flowerCols[bi],
      emissive: flowerCols[bi],
      emissiveIntensity: 0.22,
    });
    const fInst = new THREE.InstancedMesh(bloomGeo, fm, arr.length);
    arr.forEach((m, i) => fInst.setMatrixAt(i, m));
    fInst.instanceMatrix.needsUpdate = true;
    g.add(fInst);
  });

  // 4 warm low-height garden bollard lights around the courtyard edge (shared materials)
  for (const a of [0.55, 2.2, 3.85, 5.4]) {
    const bx = Math.cos(a) * 4.5;
    const bz = Math.sin(a) * 4.5;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.62, 8), ironMat);
    post.position.set(bx, 0.35, bz);
    g.add(post);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8), bollardGlow);
    bulb.position.set(bx, 0.7, bz);
    g.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.09, 10), ironMat);
    cap.position.set(bx, 0.8, bz);
    g.add(cap);
  }

  // ---- TRUE HOLLOW 3D Stone Town Well (ZERO coplanar Z-fighting glittering!) ----
  const outerWellShape = new THREE.Shape();
  outerWellShape.absarc(0, 0, 1.24, 0, Math.PI * 2, false);
  const innerWellHole = new THREE.Path();
  innerWellHole.absarc(0, 0, 0.92, 0, Math.PI * 2, true);
  outerWellShape.holes.push(innerWellHole);
  const wellWallGeo = new THREE.ExtrudeGeometry(outerWellShape, {
    depth: 0.94,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 20,
  });
  wellWallGeo.rotateX(-Math.PI / 2);
  const wellWall = new THREE.Mesh(wellWallGeo, stoneMat);
  wellWall.position.y = 0.09;
  wellWall.castShadow = true;
  wellWall.receiveShadow = true;
  g.add(wellWall);

  // Thick overhanging stone rim ring cleanly above wall top (y = 1.07)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.15, 10, 24), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.08;
  g.add(rim);

  // Deep recessed calm dark water pool cleanly BELOW the rim at y = 0.35 (ZERO z-fighting!)
  const wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.91, 20),
    new THREE.MeshBasicMaterial({ color: '#0c1c30' })
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.35;
  g.add(wellWater);

  // Two vertical wooden support pillars + horizontal crossbeam
  for (const sx of [-1.1, 1.1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.78, 0.16), timberMat);
    p.position.set(sx, 1.88, 0);
    p.castShadow = true;
    g.add(p);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.16, 0.18), timberMat);
  cross.position.set(0, 2.75, 0);
  g.add(cross);

  // Animated wooden windlass drum + iron crank + hanging rope + wooden bucket
  const windlassPivot = new THREE.Group();
  windlassPivot.position.set(0, 1.74, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.92, 10), timberMat);
  drum.rotation.z = Math.PI / 2;
  windlassPivot.add(drum);
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.06), ironMat);
  crankArm.position.set(1.18, -0.14, 0.1);
  windlassPivot.add(crankArm);
  g.add(windlassPivot);

  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6),
    new THREE.MeshStandardMaterial({ color: '#c4ab7e', roughness: 0.92 })
  );
  rope.position.set(0, 1.38, 0);
  g.add(rope);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 10), timberMat);
  bucket.position.set(0, 1.12, 0);
  g.add(bucket);

  // Pitched shingle roof + snow cap + hanging warm lantern
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.86, 1.08, 4),
    new THREE.MeshStandardMaterial({ color: '#39414f', roughness: 0.85 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.22;
  roof.castShadow = true;
  g.add(roof);
  const roofSnow = new THREE.Mesh(
    new THREE.ConeGeometry(1.56, 0.56, 4),
    new THREE.MeshStandardMaterial({ color: '#d0dceb', roughness: 0.94 })
  );
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.position.y = 3.36;
  g.add(roofSnow);

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bollardGlow);
  lantern.position.set(0, 2.55, 0.25);
  g.add(lantern);

  // Two wooden seating benches facing the well + waste bin + spare wooden bucket!
  for (const [bx, bz, ry] of [
    [2.95, 1.9, -Math.PI * 0.68],
    [2.7, -2.15, -Math.PI * 0.3],
  ] as Array<[number, number, number]>) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.09, bz);
    bench.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.5), timberMat);
    seat.position.y = 0.44;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.44, 0.08), timberMat);
    back.position.set(0, 0.76, -0.2);
    bench.add(back);
    for (const sx of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.44), ironMat);
      leg.position.set(sx, 0.22, 0);
      bench.add(leg);
    }
    g.add(bench);
    circleColliders.push({ x: WELL_POS.x + bx, z: WELL_POS.z + bz, radius: 0.95, tag: 'well_bench' });
  }
  const wellBin = makeWasteBin();
  wellBin.position.set(-2.7, 0.09, -2.9);
  g.add(wellBin);
  const spareBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 10), timberMat);
  spareBucket.position.set(1.52, 0.26, 0.85);
  g.add(spareBucket);

  const sm = makeSnowman(0.9, '#c83b3f');
  sm.position.set(-2.9, 0.09, 1.4);
  g.add(sm);
  circleColliders.push({ x: WELL_POS.x - 2.9, z: WELL_POS.z + 1.4, radius: 0.65, tag: 'well_snowman' });

  const tree = makePineTree(0.95, true, twinkles, 9.2);
  tree.position.set(5.4, 0.0, -5.2);
  g.add(tree);
  circleColliders.push({ x: WELL_POS.x + 5.4, z: WELL_POS.z - 5.2, radius: 0.85, tag: 'well_tree' });

  const l = new THREE.PointLight('#ffd08a', 2.2, 17, 1.45);
  l.position.set(0, 2.5, 0.3);
  g.add(l);

  scene.add(g);
  addBoxCollider(colliders, WELL_POS.x, WELL_POS.z, 1.32, 1.32, 'wishing_well');

  return {
    update: (time: number) => {
      // Gentle idle windlass sway
      windlassPivot.rotation.x = Math.sin(time * 0.6) * 0.15;
    },
  };
}

/** Secret gleaming brass Car Key (ZERO PointLight so hiding it on pickup never triggers a WebGL shader recompile stall!) */
function makeCarKeyProp(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(CAR_KEY_POS.x, 0.66, CAR_KEY_POS.z);

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#ffe078',
    emissive: '#ffb838',
    emissiveIntensity: 1.9,
    metalness: 0.85,
    roughness: 0.2,
  });
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), goldMat);
  head.position.set(-0.14, 0, 0);
  g.add(head);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.045), goldMat);
  shaft.position.set(0.16, 0, 0);
  g.add(shaft);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.045), goldMat);
  tooth1.position.set(0.24, -0.08, 0);
  g.add(tooth1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.045), goldMat);
  tooth2.position.set(0.32, -0.065, 0);
  g.add(tooth2);

  const sparkleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.022, 6, 22),
    new THREE.MeshBasicMaterial({ color: '#ffd97a', transparent: true, opacity: 0.78 })
  );
  sparkleRing.rotation.x = Math.PI / 2;
  sparkleRing.position.y = -0.32;
  g.add(sparkleRing);

  return g;
}

export function buildExteriorWorld(tex: TextureBundle): ExteriorWorld {
  const scene = new THREE.Scene();
  scene.environment = tex.envMap;
  scene.environmentIntensity = 0.78;
  // Velvety purple-indigo atmospheric haze matching Stylized 3D Urban Realism palette!
  scene.fog = new THREE.FogExp2('#2e2554', 0.0056);

  const colliders: ColliderBox[] = [];
  const circleColliders: CircleCollider[] = [];
  const doorZones: DoorZone[] = [];
  const doorRigs = new Map<string, HouseDoorRig>();
  const candyGroups: THREE.Group[] = [];
  // ONLY #10 and #43 auto-greet when walking nearby — #24 has ONE owner (the friendly cyclist!)
  const autoGreets: AutoGreetSpec[] = [
    { houseId: 'h_n1', greeting: 'Neighbor: "Hey, Merry Christmas! Are you following the clues to find Santa?"', cooldown: 0, triggeredOnce: false },
    { houseId: 'h_e2', greeting: 'Neighbor: "Merry Christmas! Stay warm out there and enjoy the lights."', cooldown: 0, triggeredOnce: false },
  ];
  const twinkles: TwinkleEntry[] = [];
  const swayTrees: Array<{ group: THREE.Object3D; phase: number; amp: number }> = [];
  const chimneySources: THREE.Vector3[] = [];

  // Sky dome expanded cleanly around the 164m metro city + skyline towers
  const skyGeo = new THREE.SphereGeometry(240, 32, 22);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#17172f') },
      upperColor: { value: new THREE.Color('#29264f') },
      midColor: { value: new THREE.Color('#493575') },
      horizonColor: { value: new THREE.Color('#7560a8') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 upperColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, upperColor, smoothstep(0.22, 0.52, h));
        col = mix(col, topColor, smoothstep(0.52, 0.92, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Calm twinkling stars
  const starPos: number[] = [];
  for (let i = 0; i < 240; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = 0.14 + Math.random() * 1.15;
    const r = 190;
    starPos.push(
      Math.cos(theta) * Math.cos(phi) * r,
      Math.sin(phi) * r,
      Math.sin(theta) * Math.cos(phi) * r
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#dbe8ff', size: 0.72, transparent: true, opacity: 0.78, fog: false })
    )
  );

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#e6effe', fog: false })
  );
  moon.position.set(78, 68, -110);
  scene.add(moon);

  // Stylized Urban Realism GI Lighting: Cool Indigo/Violet Sky vs Warm Amber/Orange Practical Spill!
  scene.add(new THREE.HemisphereLight('#9279d8', '#3c2d4a', 0.94));

  const moonLight = new THREE.DirectionalLight('#cdc0ff', 1.2);
  moonLight.position.set(48, 62, -42);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 10;
  moonLight.shadow.camera.far = 190;
  const sd = 84;
  moonLight.shadow.camera.left = -sd;
  moonLight.shadow.camera.right = sd;
  moonLight.shadow.camera.top = sd;
  moonLight.shadow.camera.bottom = -sd;
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.04;
  scene.add(moonLight);

  // Subtle warm arcade sunset bounce opposite key light for crisp silhouette warmth
  const warmBounce = new THREE.DirectionalLight('#ff9b42', 0.38);
  warmBounce.position.set(-28, 18, 36);
  scene.add(warmBounce);

  // Ground Snow Plane: subtle low base cleanly beneath roads (0.095), sidewalks (0.055), and Starlight River (0.045)!
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
      map: tex.snowAlbedo,
      bumpMap: tex.snowBump,
      bumpScale: 0.05,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Z-FIGHTING-FREE NON-OVERLAPPING ROAD GRID & SIDEWALKS ----
  // Strategy: Exact non-overlapping tiles!
  //   Sidewalk top = 0.055  (split cleanly around road corridors)
  //   Road top     = 0.095  (3x3 intersection squares + connecting strips, ZERO overlap!)
  //   Lane dashes  = 0.110
  const roadMatBase = (repX: number, repY: number) => {
    const m = tex.asphaltAlbedo.clone();
    m.needsUpdate = true;
    m.repeat.set(repX, repY);
    const r = tex.asphaltRoughness.clone();
    r.needsUpdate = true;
    r.repeat.set(repX, repY);
    return new THREE.MeshStandardMaterial({ map: m, roughnessMap: r, roughness: 0.84, metalness: 0.06 });
  };
  const swMatBase = (repX: number, repY: number) => {
    const m = tex.sidewalkAlbedo.clone();
    m.needsUpdate = true;
    m.repeat.set(repX, repY);
    return new THREE.MeshStandardMaterial({ map: m, roughness: 0.88 });
  };
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#c9d1dd', roughness: 0.85 });

  const rHalf = ROAD_WIDTH / 2; // 3.2
  const cHalf = rHalf + SIDEWALK_WIDTH; // 5.0
  const riverGapMin = RIVER_Z - RIVER_HALF_W - 2.2;
  const riverGapMax = RIVER_Z + RIVER_HALF_W + 2.2;

  // 1) Exact 5x5 asphalt intersection pads (skip center (0,0) which uses the grand Roundabout ring!)
  const interMat = roadMatBase(1, 1);
  for (const ix of ROAD_COORDS_X) {
    for (const iz of ROAD_COORDS_Z) {
      if (ix === 0 && iz === 0) continue;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, 0.095, ROAD_WIDTH), interMat);
      pad.position.set(ix, 0.0475, iz);
      pad.receiveShadow = true;
      scene.add(pad);
    }
  }

  // 2) Connecting asphalt road strips strictly BETWEEN intersections (ZERO overlap, skip river span!)
  const dashMatrices: THREE.Matrix4[] = [];
  const dashDummy = new THREE.Object3D();
  const addRoadStrip = (cx: number, cz: number, w: number, d: number, horizontal: boolean) => {
    const len = horizontal ? w : d;
    if (len < 0.2) return;
    const mat = horizontal ? roadMatBase(Math.max(1, len / 6.4), 1) : roadMatBase(1, Math.max(1, len / 6.4));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.095, d), mat);
    mesh.position.set(cx, 0.0475, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);

    const count = Math.floor(len / 4.2);
    for (let i = 0; i < count; i++) {
      const offset = -len / 2 + 2.4 + i * 4.2;
      if (Math.abs(offset) > len / 2 - 1.5) continue;
      dashDummy.position.set(horizontal ? cx + offset : cx, 0.103, horizontal ? cz : cz + offset);
      dashDummy.rotation.set(0, horizontal ? Math.PI / 2 : 0, 0);
      dashDummy.scale.set(1, 1, 1);
      dashDummy.updateMatrix();
      dashMatrices.push(dashDummy.matrix.clone());
    }
  };

  for (const z of ROAD_COORDS_Z) {
    for (let i = 0; i < ROAD_COORDS_X.length - 1; i++) {
      let x1 = ROAD_COORDS_X[i] + rHalf;
      let x2 = ROAD_COORDS_X[i + 1] - rHalf;
      if (z === 0) {
        if (ROAD_COORDS_X[i] === 0) x1 = 12.2;
        if (ROAD_COORDS_X[i + 1] === 0) x2 = -12.2;
      }
      addRoadStrip((x1 + x2) / 2, z, x2 - x1, ROAD_WIDTH, true);
    }
  }
  for (const x of ROAD_COORDS_X) {
    for (let i = 0; i < ROAD_COORDS_Z.length - 1; i++) {
      let z1 = ROAD_COORDS_Z[i] + rHalf;
      let z2 = ROAD_COORDS_Z[i + 1] - rHalf;
      if (x === 0) {
        if (ROAD_COORDS_Z[i] === 0) z1 = 12.2;
        if (ROAD_COORDS_Z[i + 1] === 0) z2 = -12.2;
      }
      // Split cleanly around Starlight River so the arched bridge spans across!
      if (z1 < riverGapMax && z2 > riverGapMin) {
        if (riverGapMin > z1 + 0.2) {
          addRoadStrip(x, (z1 + riverGapMin) / 2, ROAD_WIDTH, riverGapMin - z1, false);
        }
        if (z2 > riverGapMax + 0.2) {
          addRoadStrip(x, (riverGapMax + z2) / 2, ROAD_WIDTH, z2 - riverGapMax, false);
        }
      } else {
        addRoadStrip(x, (z1 + z2) / 2, ROAD_WIDTH, z2 - z1, false);
      }
    }
  }

  if (dashMatrices.length > 0) {
    const dashInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.014, 1.8),
      stripeMat,
      dashMatrices.length
    );
    dashMatrices.forEach((m, i) => dashInst.setMatrixAt(i, m));
    dashInst.instanceMatrix.needsUpdate = true;
    scene.add(dashInst);
  }

  // 3) Sidewalk strips with WARM WOODEN BORDER EDGING, greenery shrubs & flower blooms!
  const woodEdgeMat = new THREE.MeshStandardMaterial({ color: '#6e492e', roughness: 0.85 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#245840', roughness: 0.88 });
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: '#f06aab', emissive: '#a82d6a', emissiveIntensity: 0.28 }),
    new THREE.MeshStandardMaterial({ color: '#f2cf68', emissive: '#9c7822', emissiveIntensity: 0.25 }),
    new THREE.MeshStandardMaterial({ color: '#a674e6', emissive: '#583090', emissiveIntensity: 0.25 }),
    new THREE.MeshStandardMaterial({ color: '#5be0cc', emissive: '#227a70', emissiveIntensity: 0.22 }),
  ];
  const shrubMatrices: THREE.Matrix4[] = [];
  const flowerBuckets: THREE.Matrix4[][] = [[], [], [], []];
  const bollardMatrices: THREE.Matrix4[] = [];
  const propDummy = new THREE.Object3D();

  const addSidewalkSlab = (cx: number, cz: number, w: number, d: number, borderDir?: 'n' | 's' | 'e' | 'w') => {
    if (w < 0.2 || d < 0.2) return;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), swMatBase(Math.max(1, w / 3.6), Math.max(1, d / 3.6)));
    slab.position.set(cx, 0.0275, cz);
    slab.receiveShadow = true;
    scene.add(slab);

    // Continuous warm timber garden border + layered greenery, yellow/purple/pink flowers & low bollard lights!
    if (borderDir) {
      const isHoriz = borderDir === 'n' || borderDir === 's';
      const sign = borderDir === 's' || borderDir === 'e' ? 1 : -1;
      const bw = isHoriz ? w : 0.14;
      const bd = isHoriz ? 0.14 : d;
      const bx = isHoriz ? cx : cx + sign * (w / 2 - 0.04);
      const bz = isHoriz ? cz + sign * (d / 2 - 0.04) : cz;
      const border = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.11, bd), woodEdgeMat);
      border.position.set(bx, 0.055, bz);
      border.receiveShadow = true;
      scene.add(border);

      const runLen = isHoriz ? w : d;
      const count = Math.floor(runLen / 3.4);
      for (let i = 0; i < count; i++) {
        const off = -runLen / 2 + 1.7 + i * 3.4;
        const fx = isHoriz ? cx + off : bx + sign * 0.28;
        const fz = isHoriz ? bz + sign * 0.28 : cz + off;
        if (Math.hypot(fx, fz) < 13.5) continue;
        if (Math.hypot(fx - MALL_POS.x, fz - MALL_POS.z) < 10.5) continue;
        if (Math.hypot(fx - POND_POS.x, fz - POND_POS.z) < 11.2) continue;
        if (Math.hypot(fx - WELL_POS.x, fz - WELL_POS.z) < 6.0) continue;
        if (Math.abs(fz - RIVER_Z) < RIVER_HALF_W + 1.8) continue;

        propDummy.position.set(fx, 0.16, fz);
        propDummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
        propDummy.scale.set(1.35, 0.72, 1.35);
        propDummy.updateMatrix();
        shrubMatrices.push(propDummy.matrix.clone());

        propDummy.position.set(fx + (i % 2 === 0 ? 0.1 : -0.1), 0.34, fz + (i % 3 === 0 ? 0.08 : -0.08));
        propDummy.scale.set(1, 1, 1);
        propDummy.updateMatrix();
        flowerBuckets[(i + Math.abs(Math.round(fx + fz))) % flowerBuckets.length].push(propDummy.matrix.clone());

        // Add subtle low-height garden bollard lamp at regular intervals along the border!
        if (i % 3 === 1) {
          propDummy.position.set(fx, 0.32, fz);
          propDummy.rotation.set(0, 0, 0);
          propDummy.scale.set(1, 1, 1);
          propDummy.updateMatrix();
          bollardMatrices.push(propDummy.matrix.clone());
        }
      }
    }
  };

  for (const z of ROAD_COORDS_Z) {
    for (const side of [-1, 1]) {
      const sz = z + side * (rHalf + SIDEWALK_WIDTH / 2);
      for (let i = 0; i < ROAD_COORDS_X.length - 1; i++) {
        let x1 = ROAD_COORDS_X[i] + cHalf;
        let x2 = ROAD_COORDS_X[i + 1] - cHalf;
        if (z === 0) {
          if (ROAD_COORDS_X[i] === 0) x1 = 12.6;
          if (ROAD_COORDS_X[i + 1] === 0) x2 = -12.6;
        }
        addSidewalkSlab((x1 + x2) / 2, sz, x2 - x1, SIDEWALK_WIDTH, side < 0 ? 'n' : 's');
      }
    }
  }
  for (const x of ROAD_COORDS_X) {
    for (const side of [-1, 1]) {
      const sx = x + side * (rHalf + SIDEWALK_WIDTH / 2);
      for (let i = 0; i < ROAD_COORDS_Z.length - 1; i++) {
        let z1 = ROAD_COORDS_Z[i] + cHalf;
        let z2 = ROAD_COORDS_Z[i + 1] - cHalf;
        if (x === 0) {
          if (ROAD_COORDS_Z[i] === 0) z1 = 12.6;
          if (ROAD_COORDS_Z[i + 1] === 0) z2 = -12.6;
        }
        if (z1 < riverGapMax && z2 > riverGapMin) {
          if (riverGapMin > z1 + 0.2) {
            addSidewalkSlab(sx, (z1 + riverGapMin) / 2, SIDEWALK_WIDTH, riverGapMin - z1, side < 0 ? 'w' : 'e');
          }
          if (z2 > riverGapMax + 0.2) {
            addSidewalkSlab(sx, (riverGapMax + z2) / 2, SIDEWALK_WIDTH, z2 - riverGapMax, side < 0 ? 'w' : 'e');
          }
        } else {
          addSidewalkSlab(sx, (z1 + z2) / 2, SIDEWALK_WIDTH, z2 - z1, side < 0 ? 'w' : 'e');
        }
      }
    }
  }
  // Exact single 1.8 x 1.8 corner squares around EVERY intersection (skipping Central Roundabout!)
  for (const ix of ROAD_COORDS_X) {
    for (const iz of ROAD_COORDS_Z) {
      if (ix === 0 && iz === 0) continue;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addSidewalkSlab(
            ix + sx * (rHalf + SIDEWALK_WIDTH / 2),
            iz + sz * (rHalf + SIDEWALK_WIDTH / 2),
            SIDEWALK_WIDTH,
            SIDEWALK_WIDTH
          );
        }
      }
    }
  }

  if (shrubMatrices.length > 0) {
    const shrubInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), shrubMat, shrubMatrices.length);
    shrubMatrices.forEach((m, i) => shrubInst.setMatrixAt(i, m));
    shrubInst.instanceMatrix.needsUpdate = true;
    scene.add(shrubInst);
  }
  flowerBuckets.forEach((mats, bi) => {
    if (mats.length === 0) return;
    const fInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 6, 6), flowerMats[bi], mats.length);
    mats.forEach((m, i) => fInst.setMatrixAt(i, m));
    fInst.instanceMatrix.needsUpdate = true;
    scene.add(fInst);
  });
  if (bollardMatrices.length > 0) {
    const bMat = new THREE.MeshStandardMaterial({ color: '#ffdf9c', emissive: '#ffbc62', emissiveIntensity: 1.75 });
    const bInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.065, 0.56, 7), bMat, bollardMatrices.length);
    bollardMatrices.forEach((m, i) => bInst.setMatrixAt(i, m));
    bInst.instanceMatrix.needsUpdate = true;
    scene.add(bInst);
    const cMat = new THREE.MeshStandardMaterial({ color: '#222634', metalness: 0.72, roughness: 0.42 });
    const cInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.09, 8), cMat, bollardMatrices.length);
    const cd = new THREE.Object3D();
    bollardMatrices.forEach((m, i) => {
      cd.position.setFromMatrixPosition(m);
      cd.position.y += 0.3;
      cd.updateMatrix();
      cInst.setMatrixAt(i, cd.matrix);
    });
    cInst.instanceMatrix.needsUpdate = true;
    scene.add(cInst);
  }

  // Readable street sign posts
  for (const st of STREETS) {
    for (const lp of st.labelPositions) {
      const post = new THREE.Group();
      post.position.set(lp.x, 0, lp.z);
      post.rotation.y = lp.rotY;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 2.44, 8),
        new THREE.MeshStandardMaterial({ color: '#222834', roughness: 0.5, metalness: 0.65 })
      );
      pole.position.y = 1.22;
      pole.castShadow = true;
      post.add(pole);

      const boardMat = new THREE.MeshStandardMaterial({ map: tex.streetSignMap(st.name), roughness: 0.45 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.08), [
        new THREE.MeshStandardMaterial({ color: '#18382c' }),
        new THREE.MeshStandardMaterial({ color: '#18382c' }),
        new THREE.MeshStandardMaterial({ color: '#18382c' }),
        new THREE.MeshStandardMaterial({ color: '#18382c' }),
        boardMat,
        boardMat,
      ]);
      board.position.y = 2.65;
      board.castShadow = true;
      post.add(board);

      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#d7b56d', metalness: 0.78, roughness: 0.28 })
      );
      finial.position.y = 2.92;
      post.add(finial);
      scene.add(post);
      // Solid street sign pole collider so player/bike/car cannot clip through posts!
      circleColliders.push({ x: lp.x, z: lp.z, radius: 0.28, tag: 'street_sign' });
    }
  }

  // ---- Central Festive Plaza (top = 0.145, compass disc = 0.162 — zero flicker!) ----
  const plazaFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAZA_RADIUS, PLAZA_RADIUS + 0.15, 0.145, 36),
    new THREE.MeshStandardMaterial({
      map: tex.cobbleAlbedo,
      bumpMap: tex.cobbleBump,
      bumpScale: 0.05,
      roughness: 0.78,
    })
  );
  plazaFloor.position.y = 0.0725;
  plazaFloor.receiveShadow = true;
  scene.add(plazaFloor);

  const compassDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.45, 36),
    new THREE.MeshStandardMaterial({ map: tex.compassStoneMap(), transparent: true, roughness: 0.65 })
  );
  compassDisc.rotation.x = -Math.PI / 2;
  compassDisc.position.y = 0.162;
  compassDisc.receiveShadow = true;
  scene.add(compassDisc);

  const plazaTree = makePineTree(1.85, true, twinkles, 0.5, true);
  plazaTree.position.y = 0.14;
  scene.add(plazaTree);
  swayTrees.push({ group: plazaTree, phase: 0, amp: 0.008 });
  circleColliders.push({ x: 0, z: 0, radius: 2.05, tag: 'plaza_tree' });

  const plazaLight = new THREE.PointLight('#ffcb82', 3.2, 24, 1.4);
  plazaLight.position.set(0, 5.4, 0);
  scene.add(plazaLight);

  const plazaGifts: Array<[number, number, string, string, number]> = [
    [1.6, 1.2, '#a82f35', '#e5c16d', 0.4],
    [-1.7, 1.1, '#265341', '#ebe0cb', -0.2],
    [1.2, -1.6, '#395a88', '#e5c16d', 0.9],
    [-1.2, -1.5, '#b67d2e', '#9c2d31', 0.2],
  ];
  for (const [gx, gz, bc, rc, r] of plazaGifts) {
    const gift = makeGiftBox(0.75, 0.56, 0.72, bc, rc);
    gift.position.set(gx, 0.14, gz);
    gift.rotation.y = r;
    scene.add(gift);
  }

  const benchMat = new THREE.MeshStandardMaterial({ color: '#5d402c', roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#222833', roughness: 0.5, metalness: 0.7 });
  for (const angle of [Math.PI / 4, (3 * Math.PI) / 4, -Math.PI / 4, (-3 * Math.PI) / 4]) {
    const bench = new THREE.Group();
    const r = 5.45;
    bench.position.set(Math.sin(angle) * r, 0.145, Math.cos(angle) * r);
    bench.rotation.y = angle + Math.PI;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.52), benchMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.46, 0.08), benchMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.12;
    bench.add(back);
    for (const sx of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.46), ironMat);
      leg.position.set(sx, 0.22, 0);
      bench.add(leg);
    }
    scene.add(bench);
    circleColliders.push({ x: Math.sin(angle) * r, z: Math.cos(angle) * r, radius: 1.22, tag: 'plaza_bench' });
  }

  // Street lamps: keep glowing emissive globes on all 18 corners, limit real PointLights to 4 key anchors for crisp GPU performance!
  const lampSpecs: Array<[number, number, boolean]> = [
    [-4.35, 37.4, true],
    [4.35, 37.4, false],
    [-4.35, 26.6, false],
    [4.35, 26.6, false],
    [-4.35, -36.6, false],
    [4.35, -36.6, true],
    [-26.8, 26.8, true],
    [26.8, 26.8, false],
    [-26.8, -36.8, false],
    [26.8, -36.8, true],
    [-26.8, 4.35, false],
    [26.8, -4.35, false],
    [-62.6, 37.4, false],
    [62.6, 37.4, false],
    [-62.6, -47.4, false],
    [62.6, -47.4, false],
    [-4.35, 62.6, false],
    [4.35, -62.6, false],
  ];
  for (const [lx, lz, real] of lampSpecs) {
    const lamp = makeStreetLamp(real, 1.9);
    lamp.position.set(lx, 0.055, lz);
    scene.add(lamp);
    addBoxCollider(colliders, lx, lz, 0.24, 0.24, 'lamp');
  }

  // ---- South Entry Stone Arch Gate & Clue 1 Tree ----
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#6e7684',
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.08,
    roughness: 0.88,
  });
  for (const sx of [-4.4, 4.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.25, 1.05), stoneMat);
    pillar.position.set(sx, 1.625, 39.2);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.28, 1.24), stoneMat);
    cap.position.set(sx, 3.36, 39.2);
    scene.add(cap);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({
        color: '#ffe8b8',
        emissive: '#ffbc66',
        emissiveIntensity: 1.75,
        roughness: 0.25,
      })
    );
    orb.position.set(sx, 3.74, 39.2);
    scene.add(orb);
    addBoxCollider(colliders, sx, 39.2, 0.6, 0.6, 'gate_pillar');
  }

  const entryTree = makePineTree(0.92, true, twinkles, 4.2);
  entryTree.position.set(ENTRY_TREE_POS.x, 0, ENTRY_TREE_POS.z);
  scene.add(entryTree);
  swayTrees.push({ group: entryTree, phase: 2.1, amp: 0.013 });
  addBoxCollider(colliders, ENTRY_TREE_POS.x, ENTRY_TREE_POS.z, 0.55, 0.55, 'entry_tree');

  // ---- Build Residential Houses + 5 Dedicated Commercial Storefronts ----
  const shopIds = new Set(['h_sw', 'h_se', 'h_w1', 'h_e2', 'h_w2']);
  const storefrontLods: Array<{ group: THREE.Group; x: number; z: number }> = [];
  const storefrontTextures: THREE.Texture[] = [];
  HOUSES.forEach((house, idx) => {
    if (shopIds.has(house.id)) {
      const store = buildStorefront(house);
      scene.add(store.group);
      storefrontLods.push({ group: store.detailGroup, x: house.x, z: house.z });
      storefrontTextures.push(...store.ownedTextures);
      const doorNeighbor = createNeighborActor(NEIGHBOR_PALETTES[idx % NEIGHBOR_PALETTES.length]);
      doorNeighbor.group.position.set(0, 0.32, house.depth / 2 - 0.15);
      doorNeighbor.group.visible = false;
      store.group.add(doorNeighbor.group);
      const porchWorld = houseLocalToWorld(house, 0, house.depth / 2 + 1.15);
      const outWorld = new THREE.Vector3(Math.sin(house.rotY), 0, Math.cos(house.rotY));
      doorRigs.set(house.id, {
        houseId: house.id,
        hinge: store.doorHinge,
        neighbor: doorNeighbor,
        interiorGlow: store.interiorGlow,
        porchCenter: new THREE.Vector3(porchWorld.x, 1.5, porchWorld.z),
        outwardDir: outWorld,
        state: 'closed',
        timer: 0,
        openAmt: 0,
      });
    } else {
      const mesh = makeHouse(
        house,
        tex,
        twinkles,
        swayTrees,
        chimneySources,
        circleColliders,
        doorRigs,
        candyGroups,
        idx
      );
      scene.add(mesh);
    }
    colliders.push(buildHouseCollider(house));
    const doorPt = getHouseDoorPoint(house);
    doorZones.push({ house, x: doorPt.x, z: doorPt.z });
  });

  // Nobody stands permanently outside homes! Select homes gently open their own door when you stroll close.

  // ---- Corner Scenic Parks ----
  const pondIceMat = buildFrozenPond(scene, circleColliders, twinkles);
  buildCarolGazebo(scene, colliders, circleColliders, twinkles);
  const wellPark = buildWishingWellPark(scene, tex, colliders, circleColliders, twinkles);

  // Secret brass Car Key beside Wishing Well snowman (self-discovery!)
  const carKeyProp = makeCarKeyProp();
  scene.add(carKeyProp);

  // ---- Reindeer & Gift Lawn Tree at #41 Spruce Log Cabin (Clue 5) ----
  const r1 = makeReindeer(twinkles, 0.4);
  r1.position.set(REINDEER_POS.x, 0, REINDEER_POS.z);
  r1.rotation.y = -Math.PI / 2 - 0.25;
  scene.add(r1);
  circleColliders.push({ x: REINDEER_POS.x, z: REINDEER_POS.z, radius: 0.65, tag: 'reindeer' });
  const r2 = makeReindeer(twinkles, 1.8);
  r2.position.set(REINDEER_POS.x + 0.85, 0, REINDEER_POS.z + 1.15);
  r2.rotation.y = -Math.PI / 2 + 0.22;
  r2.scale.setScalar(0.82);
  scene.add(r2);
  circleColliders.push({ x: REINDEER_POS.x + 0.85, z: REINDEER_POS.z + 1.15, radius: 0.55, tag: 'reindeer' });

  const clue5Tree = makeVariedTree(0.68, 1, twinkles, 7.7);
  clue5Tree.position.set(CLUE5_TREE_POS.x, 0, CLUE5_TREE_POS.z);
  scene.add(clue5Tree);
  swayTrees.push({ group: clue5Tree, phase: 4.5, amp: 0.014 });
  circleColliders.push({ x: CLUE5_TREE_POS.x, z: CLUE5_TREE_POS.z, radius: 0.72, tag: 'clue5_tree' });

  // ---- 8 Drivable Cars with Articulated Wheel/Chassis Rigs ----
  const carRigs = new Map<string, CarRig>();
  for (const car of PARKED_CARS) {
    const colliderIndex = colliders.length;
    colliders.push(buildCarCollider(car));
    const rig = makeParkedCar(car, colliderIndex);
    scene.add(rig.group);
    carRigs.set(car.id, rig);
  }

  // ---- Yard & Park Evergreen Pines (all collider-registered, zero road/river overlap!) ----
  const yardTrees: Array<[number, number, number]> = [
    [-25.0, -56.0, 0.92],
    [25.0, -56.0, 0.92],
    [-40.5, -56.0, 1.05],
    [39.5, -56.0, 1.02],
    [-58.0, -55.0, 1.18],
    [60.0, -55.0, 1.18],
    [-6.4, -31.8, 0.82],
    [24.5, -34.2, 0.85],
    [-25.0, 52.0, 0.9],
    [25.0, 52.0, 0.9],
    [-59.0, 56.0, 1.05],
    [-40.5, 58.0, 0.96],
    [40.5, 58.0, 0.94],
    [59.0, 38.0, 0.92],
  ];
  yardTrees.forEach(([tx, tz, sc], i) => {
    const t = makeVariedTree(sc, i, twinkles, i * 1.9, false);
    t.position.set(tx, 0, tz);
    scene.add(t);
    swayTrees.push({ group: t, phase: i * 0.7, amp: 0.011 });
    circleColliders.push({ x: tx, z: tz, radius: 0.78 * sc, tag: 'yard_tree' });
  });

  // ---- Subtle Outer Boundary Guardrail (far outside the +/-68m ring loop — zero dead ends!) ----
  const fenceB = WORLD_HALF_EXTENT + 0.6;
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#222a36', roughness: 0.55, metalness: 0.7 });
  const postMatrices: THREE.Matrix4[] = [];
  const postDummy = new THREE.Object3D();
  const addFenceRun = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, len), fenceMat);
    rail.position.set((x1 + x2) / 2, 1.15, (z1 + z2) / 2);
    rail.rotation.y = angle;
    scene.add(rail);
    const lowRail = rail.clone();
    lowRail.position.y = 0.4;
    scene.add(lowRail);

    const postCount = Math.floor(len / 4.2);
    for (let i = 0; i <= postCount; i++) {
      const f = i / postCount;
      postDummy.position.set(x1 + dx * f, 0.68, z1 + dz * f);
      postDummy.rotation.set(0, 0, 0);
      postDummy.scale.set(1, 1, 1);
      postDummy.updateMatrix();
      postMatrices.push(postDummy.matrix.clone());
    }
  };
  addFenceRun(-fenceB, -fenceB, fenceB, -fenceB);
  addFenceRun(-fenceB, -fenceB, -fenceB, RIVER_Z - RIVER_HALF_W - 0.5);
  addFenceRun(-fenceB, RIVER_Z + RIVER_HALF_W + 0.5, -fenceB, fenceB);
  addFenceRun(fenceB, -fenceB, fenceB, RIVER_Z - RIVER_HALF_W - 0.5);
  addFenceRun(fenceB, RIVER_Z + RIVER_HALF_W + 0.5, fenceB, fenceB);
  addFenceRun(-fenceB, fenceB, fenceB, fenceB);

  if (postMatrices.length > 0) {
    const postInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 1.35, 0.16),
      fenceMat,
      postMatrices.length
    );
    postMatrices.forEach((m, i) => postInst.setMatrixAt(i, m));
    postInst.instanceMatrix.needsUpdate = true;
    scene.add(postInst);
  }

  // Street waste bins placed neatly at Central Plaza corners
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const bin = makeWasteBin();
    bin.position.set(Math.sin(angle) * 6.3, 0.145, Math.cos(angle) * 6.3);
    scene.add(bin);
  }

  // SQUARE Chebyshev outer perimeter forest (+/-84m): ZERO trees ever clip into +/-68m ring road corners!
  const forestEdges: Array<[number, number]> = [];
  for (let s = -84; s <= 84; s += 14) {
    forestEdges.push([s, -84], [s, 84]);
  }
  for (let s = -70; s <= 70; s += 14) {
    if (Math.abs(s - RIVER_Z) < RIVER_HALF_W + 4.5) continue;
    forestEdges.push([-84, s], [84, s]);
  }
  forestEdges.forEach(([px, pz], i) => {
    const jx = px + ((i * 7) % 3 - 1) * 1.4;
    const jz = pz + ((i * 5) % 3 - 1) * 1.4;
    if (Math.abs(jx) < 77 && Math.abs(jz) < 77) return;
    const pTree = makeVariedTree(1.22 + (i % 4) * 0.25, i, twinkles, i * 2.1, true);
    pTree.position.set(jx, 0, jz);
    pTree.rotation.y = (i * 1.37) % (Math.PI * 2);
    scene.add(pTree);
    circleColliders.push({ x: jx, z: jz, radius: 0.95, tag: 'outer_tree' });
  });

  // ---- River, Bridges, Holiday Mall, Neon Storefronts, Crosswalks & Skyline ----
  const cityExpansion = buildCityExpansion(scene, tex);
  colliders.push(...cityExpansion.colliders);
  circleColliders.push(...cityExpansion.circleColliders);

  const triggerHouseDoorGreeting = (houseId: string, holdSeconds = 3.2) => {
    const rig = doorRigs.get(houseId);
    if (!rig || !rig.neighbor) return null;
    if (rig.state !== 'closed') return rig;
    rig.state = 'opening';
    rig.timer = -Math.max(0, holdSeconds - 3.2);
    rig.interiorGlow.visible = true;
    rig.neighbor.group.visible = true;
    return rig;
  };

  return {
    scene,
    colliders,
    circleColliders,
    carRigs,
    doorZones,
    twinkles,
    swayTrees,
    chimneySources,
    setSantaCandyVisible: (visible: boolean) => {
      for (const cg of candyGroups) cg.visible = visible;
    },
    setCarKeyVisible: (visible: boolean) => {
      carKeyProp.visible = visible;
    },
    resetCars: () => {
      for (const rig of carRigs.values()) {
        rig.group.position.set(rig.baseX, 0.095, rig.baseZ);
        rig.group.rotation.y = rig.baseRotY;
        rig.chassisPivot.rotation.set(0, 0, 0);
        rig.chassisPivot.position.y = 0;
        rig.frontWheelPivots.forEach((p) => (p.rotation.y = 0));
        rig.brakeLightMat.emissiveIntensity = 0.85;
        const c = Math.abs(Math.cos(rig.baseRotY));
        const s = Math.abs(Math.sin(rig.baseRotY));
        const ex = 0.96 * c + 2.08 * s;
        const ez = 0.96 * s + 2.08 * c;
        colliders[rig.colliderIndex] = {
          minX: rig.baseX - ex,
          maxX: rig.baseX + ex,
          minZ: rig.baseZ - ez,
          maxZ: rig.baseZ + ez,
          tag: rig.id,
        };
      }
    },
    setDoorManualOpen: (houseId: string, openAmt: number) => {
      const rig = doorRigs.get(houseId);
      if (!rig) return;
      const clamped = Math.max(0, Math.min(1, openAmt));
      const ease = clamped * clamped * (3 - 2 * clamped);
      rig.hinge.rotation.y = -ease * 1.32;
      rig.interiorGlow.visible = clamped > 0.02;
    },
    triggerHouseDoorGreeting,
    resetDynamicNeighbors: () => {
      for (const ag of autoGreets) {
        ag.cooldown = 0;
        ag.triggeredOnce = false;
      }
      for (const rig of doorRigs.values()) {
        rig.state = 'closed';
        rig.openAmt = 0;
        rig.timer = 0;
        rig.hinge.rotation.y = 0;
        rig.interiorGlow.visible = false;
        if (rig.neighbor) rig.neighbor.group.visible = false;
      }
    },
    update: (time: number, dt = 0.016, playerPos?: THREE.Vector3, onAmbientGreet?: (msg: string) => void) => {
      pondIceMat.uniforms.uTime.value = time;
      cityExpansion.update(time);
      wellPark.update(time);
      if (carKeyProp.visible) {
        carKeyProp.rotation.y = time * 1.9;
        carKeyProp.position.y = 0.66 + Math.sin(time * 2.8) * 0.09;
      }
      for (const tw of twinkles) {
        const wave = 0.68 + 0.32 * Math.sin(time * tw.speed + tw.phase);
        tw.material.emissiveIntensity = tw.baseIntensity * wave;
      }
      for (const st of swayTrees) {
        st.group.rotation.z = Math.sin(time * 0.7 + st.phase) * st.amp;
      }

      // Storefront detailed-display LOD with hysteresis (enter < 42m, exit > 48m)
      // Keeps interior shell and point lights static to avoid shader recompiles on boundary crossings.
      if (playerPos) {
        const enterSq = 42 * 42;
        const exitSq = 48 * 48;
        for (let i = 0; i < storefrontLods.length; i++) {
          const s = storefrontLods[i];
          const dx = playerPos.x - s.x;
          const dz = playerPos.z - s.z;
          const distSq = dx * dx + dz * dz;
          if (s.group.visible && distSq > exitSq) s.group.visible = false;
          else if (!s.group.visible && distSq < enterSq) s.group.visible = true;
        }
      }
      // Organic proximity door pop-out: homeowner opens door naturally when you walk close, waves & goes back!
      if (playerPos) {
        for (const ag of autoGreets) {
          ag.cooldown = Math.max(0, ag.cooldown - dt);
          if (ag.cooldown > 0) continue;
          const rig = doorRigs.get(ag.houseId);
          if (!rig || rig.state !== 'closed') continue;
          const d = Math.hypot(playerPos.x - rig.porchCenter.x, playerPos.z - rig.porchCenter.z);
          if (d < 8.4) {
            ag.cooldown = 45;
            ag.triggeredOnce = true;
            triggerHouseDoorGreeting(ag.houseId, 4.2);
            onAmbientGreet?.(ag.greeting);
          }
        }
      }

      // Animate hinged house doors opening/closing with neighbor stepping out & back inside!
      for (const rig of doorRigs.values()) {
        if (rig.state === 'closed') continue;
        rig.timer += dt;
        const houseDef = HOUSES.find((h) => h.id === rig.houseId);
        const frontZ = houseDef ? houseDef.depth / 2 : 3.5;

        if (rig.state === 'opening') {
          rig.openAmt = Math.min(1, rig.openAmt + dt * 1.85);
          if (rig.openAmt >= 1) {
            rig.state = 'open';
          }
        } else if (rig.state === 'open') {
          if (rig.timer >= 3.6) {
            rig.state = 'closing';
            rig.timer = 0;
          }
        } else if (rig.state === 'closing') {
          rig.openAmt = Math.max(0, rig.openAmt - dt * 1.55);
          if (rig.openAmt <= 0) {
            rig.state = 'closed';
            rig.interiorGlow.visible = false;
            if (rig.neighbor) rig.neighbor.group.visible = false;
          }
        }

        const ease = rig.openAmt * rig.openAmt * (3 - 2 * rig.openAmt);
        rig.hinge.rotation.y = -ease * 1.32;
        if (rig.neighbor) {
          rig.neighbor.group.position.z = frontZ - 0.15 + ease * 0.92;
          rig.neighbor.setWave(rig.openAmt > 0.45, time);
        }
      }
    },
    dispose: () => {
      cityExpansion.dispose();
      for (const t of storefrontTextures) t.dispose();
      storefrontTextures.length = 0;
    },
  };
}
