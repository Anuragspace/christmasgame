import * as THREE from 'three';
import { TextureBundle } from './textures';
import {
  BRIDGE_XS,
  CircleCollider,
  ColliderBox,
  MALL_POS,
  POND_POS,
  RIVER_HALF_W,
  RIVER_Z,
  ROAD_COORDS_X,
  ROAD_COORDS_Z,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
} from './worldData';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createFacadeMaps(
  seed: number,
  baseHex: string,
  cols: number,
  rows: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const rand = seededRand(seed);
  const w = 256;
  const h = 512;
  const dc = document.createElement('canvas');
  dc.width = w;
  dc.height = h;
  const dctx = dc.getContext('2d')!;
  const ec = document.createElement('canvas');
  ec.width = w;
  ec.height = h;
  const ectx = ec.getContext('2d')!;

  dctx.fillStyle = baseHex;
  dctx.fillRect(0, 0, w, h);

  const rh = h / rows;
  const cw = w / cols;
  for (let r = 0; r < rows; r++) {
    dctx.fillStyle = 'rgba(20, 16, 40, 0.24)';
    dctx.fillRect(0, r * rh, w, 4);
    dctx.fillStyle = 'rgba(255, 240, 220, 0.06)';
    dctx.fillRect(0, r * rh + 4, w, 2);
  }
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const litColors = ['#ffcb7d', '#ffd99a', '#ff9b42', '#9a84d6', '#66d8c4', '#f07fb4', '#f5eedc'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + cw * 0.18;
      const py = r * rh + rh * 0.2;
      const pw = cw * 0.64;
      const ph = rh * 0.6;
      if (rand() < 0.45) {
        const col = litColors[Math.floor(rand() * (rand() < 0.7 ? 3 : litColors.length))];
        dctx.fillStyle = col;
        dctx.fillRect(px, py, pw, ph);
        dctx.strokeStyle = 'rgba(20, 16, 36, 0.45)';
        dctx.lineWidth = 2;
        dctx.strokeRect(px, py, pw, ph);
        ectx.fillStyle = col;
        ectx.fillRect(px, py, pw, ph);
      } else {
        dctx.fillStyle = '#24234a';
        dctx.fillRect(px, py, pw, ph);
      }
    }
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

function createNeonSignMap(label: string, bg: string, border: string, textCol: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.roundRect(4, 4, 504, 120, 18);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.roundRect(10, 10, 492, 108, 14);
  ctx.stroke();
  ctx.fillStyle = textCol;
  ctx.font = '700 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const sharedCityMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getSharedCityMat(
  color: string,
  roughness: number,
  emissive = '#000000',
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const key = `${color.toLowerCase()}|${roughness.toFixed(3)}|${emissive.toLowerCase()}|${emissiveIntensity.toFixed(3)}`;
  let mat = sharedCityMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity });
    mat.userData.shared = true;
    sharedCityMatCache.set(key, mat);
  }
  return mat;
}

/** Releases all cached static skyline/foliage materials on full teardown. */
export function disposeSharedCityMaterials() {
  sharedCityMatCache.forEach((m) => m.dispose());
  sharedCityMatCache.clear();
}

export function makeBlossomOrBroadleafTree(scale: number, isBlossom: boolean, seed: number): THREE.Group {
  const rand = seededRand(seed);
  const g = new THREE.Group();

  const trunkMat = getSharedCityMat('#5c3f34', 0.9);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 2.2 * scale, 8),
    trunkMat
  );
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + seed;
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.1 * scale, 1.05 * scale, 6),
      trunkMat
    );
    br.position.set(Math.cos(ang) * 0.3 * scale, 2.05 * scale, Math.sin(ang) * 0.3 * scale);
    br.rotation.z = -Math.cos(ang) * 0.55;
    br.rotation.x = Math.sin(ang) * 0.55;
    g.add(br);
  }

  const palette = isBlossom
    ? ['#ea7ea8', '#f29bbd', '#d86694', '#f7b9d2']
    : ['#4d7c46', '#659449', '#3f6b3d', '#7da652'];

  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + rand() * 0.5;
    const dist = i === 0 ? 0 : (0.55 + rand() * 0.48) * scale;
    const y = (i === 0 ? 3.25 : 2.55 + rand() * 0.65) * scale;
    const r = (i === 0 ? 1.05 : 0.72 + rand() * 0.28) * scale;
    const mat = getSharedCityMat(
      palette[i % palette.length],
      0.84,
      isBlossom ? '#5c2040' : '#0c1808',
      isBlossom ? 0.2 : 0.08
    );
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.scale.set(1.12, 0.84, 1.05);
    puff.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    puff.rotation.set(rand(), rand(), rand());
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  return g;
}

export interface CityExpansionResult {
  colliders: ColliderBox[];
  circleColliders: CircleCollider[];
  update: (time: number) => void;
  dispose: () => void;
}

export function buildCityExpansion(scene: THREE.Scene, tex?: TextureBundle): CityExpansionResult {
  const rand = seededRand(2026);
  const group = new THREE.Group();
  scene.add(group);
  const colliders: ColliderBox[] = [];
  const circleColliders: CircleCollider[] = [];
  const ownedTextures: THREE.Texture[] = [];

  // Shared textured asphalt matching the exact straight-road material & tone!
  const matchedRoadMat = tex
    ? (() => {
        const m = tex.asphaltAlbedo.clone();
        m.needsUpdate = true;
        m.repeat.set(3.2, 3.2);
        const r = tex.asphaltRoughness.clone();
        r.needsUpdate = true;
        r.repeat.set(3.2, 3.2);
        ownedTextures.push(m, r);
        return new THREE.MeshStandardMaterial({ map: m, roughnessMap: r, roughness: 0.84, metalness: 0.06 });
      })()
    : new THREE.MeshStandardMaterial({ color: '#272c3d', roughness: 0.84, metalness: 0.06 });

  // ---- 1) Endless Realistic Flowing Starlight River (melts into horizon fog!) ----
  const riverWidth = 520;
  const riverBed = new THREE.Mesh(
    new THREE.PlaneGeometry(riverWidth, RIVER_HALF_W * 2 + 0.5),
    new THREE.MeshStandardMaterial({ color: '#0d192c', roughness: 0.96 })
  );
  riverBed.rotation.x = -Math.PI / 2;
  riverBed.position.set(0, 0.025, RIVER_Z);
  group.add(riverBed);

  const riverGeo = new THREE.PlaneGeometry(riverWidth, RIVER_HALF_W * 2 + 0.2, 128, 12);
  const riverMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#0f2542') },
      uMid: { value: new THREE.Color('#1c466b') },
      uShallow: { value: new THREE.Color('#2c6887') },
      uAmber: { value: new THREE.Color('#ffbe6b') },
      uSky: { value: new THREE.Color('#9dbef0') },
      uFogColor: { value: new THREE.Color('#2e2554') },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.28 + uTime * 1.6) * 0.008 + cos(p.y * 0.7 - uTime * 1.1) * 0.004;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uShallow;
      uniform vec3 uAmber;
      uniform vec3 uSky;
      uniform vec3 uFogColor;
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
        float edge = min(vUv.y, 1.0 - vUv.y) * 2.0;
        // 1 procedural noise + subtle organic wave modulation (zero spotted grid pattern!)
        float n1 = noise(vec2(vWorldPos.x * 0.24 - uTime * 0.44, vWorldPos.z * 0.98));
        float s1 = 0.5 + 0.5 * sin(vWorldPos.x * 0.42 - uTime * 1.15 + n1 * 5.2);
        float s2 = 0.5 + 0.5 * cos(vWorldPos.z * 1.15 + n1 * 3.6 - uTime * 0.85);
        float ripple = n1 * 0.68 + s1 * 0.2 + s2 * 0.12;

        vec3 col = mix(uShallow, uMid, smoothstep(0.0, 0.35, edge));
        col = mix(col, uDeep, smoothstep(0.32, 0.88, edge));

        float streak = smoothstep(0.54, 0.88, ripple);
        col += uSky * streak * 0.14;

        float glint = pow(max(0.0, n1 * s1), 3.6);
        col += vec3(0.86, 0.94, 1.0) * glint * 0.16;

        float bx = min(
          min(abs(vWorldPos.x + 68.0), abs(vWorldPos.x + 32.0)),
          min(abs(vWorldPos.x), min(abs(vWorldPos.x - 32.0), abs(vWorldPos.x - 68.0)))
        );
        float bridgePool = exp(-bx * bx * 0.036) * (0.72 + 0.28 * sin(vWorldPos.x * 2.1 - uTime * 2.6 + n1 * 4.0));
        col += uAmber * bridgePool * 0.34;

        float ao = mix(0.68, 1.0, smoothstep(0.0, 0.14, edge));
        col *= ao;
        float foam = (1.0 - smoothstep(0.0, 0.065, edge)) * smoothstep(0.35, 0.72, n1);
        col = mix(col, vec3(0.76, 0.86, 0.95), foam * 0.42);

        // Smooth distance fog fade into twilight purple haze (eliminates ANY hard river dead-end!)
        float fogDist = length(vWorldPos.xz - cameraPosition.xz);
        float fogAmt = clamp(1.0 - exp(-pow(fogDist * 0.0085, 1.85)), 0.0, 1.0);
        col = mix(col, uFogColor, fogAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.set(0, 0.088, RIVER_Z);
  group.add(riverMesh);

  // ---- 2) Natural Stone Riverbank Quay Walls + Reeds, Rocks & Snow-Dusted Shrubs ----
  const quayMat = new THREE.MeshStandardMaterial({ color: '#4f556e', roughness: 0.86 });
  const quayCapMat = new THREE.MeshStandardMaterial({ color: '#c8d6ea', roughness: 0.9 });
  const railIron = new THREE.MeshStandardMaterial({ color: '#222638', metalness: 0.72, roughness: 0.42 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#5c6375', roughness: 0.92 });
  const reedMat = new THREE.MeshStandardMaterial({ color: '#4e6b48', roughness: 0.88 });
  const wallGapHalf = ROAD_WIDTH / 2 + SIDEWALK_WIDTH;

  const spans: Array<[number, number]> = [
    [-215, -68 - wallGapHalf],
    [-68 + wallGapHalf, -32 - wallGapHalf],
    [-32 + wallGapHalf, 0 - wallGapHalf],
    [0 + wallGapHalf, 32 - wallGapHalf],
    [32 + wallGapHalf, 68 - wallGapHalf],
    [68 + wallGapHalf, 215],
  ];

  for (const side of [-1, 1]) {
    const bz = RIVER_Z + side * (RIVER_HALF_W + 0.28);
    for (const [x1, x2] of spans) {
      const len = x2 - x1;
      const cx = (x1 + x2) / 2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, 0.56), quayMat);
      wall.position.set(cx, 0.22, bz);
      wall.receiveShadow = true;
      wall.castShadow = true;
      group.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.74), quayCapMat);
      cap.position.set(cx, 0.62, bz);
      group.add(cap);

      // Post-and-rail riverside balustrade
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.1), railIron);
      railTop.position.set(cx, 1.18, bz);
      group.add(railTop);
      const railMid = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.08), railIron);
      railMid.position.set(cx, 0.9, bz);
      group.add(railMid);
      const postCount = Math.max(2, Math.floor(len / 4.0));
      for (let p = 0; p <= postCount; p++) {
        const px = x1 + (p / postCount) * len;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), quayMat);
        post.position.set(px, 0.96, bz);
        group.add(post);
      }

      // Natural boulders & reeds nestled along the inside waterline!
      const bankCount = Math.max(2, Math.floor(len / 7.5));
      for (let k = 0; k < bankCount; k++) {
        const rx = x1 + 1.8 + k * 7.2 + (rand() - 0.5) * 2.0;
        if (rx > x2 - 1.5) continue;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + rand() * 0.22, 0), rockMat);
        rock.scale.set(1.25, 0.65, 1.0);
        rock.position.set(rx, 0.15, bz - side * 0.42);
        group.add(rock);
        if (k % 2 === 0) {
          for (let rd = 0; rd < 4; rd++) {
            const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.62 + rand() * 0.28, 5), reedMat);
            blade.position.set(rx + (rd - 1.5) * 0.14, 0.34, bz - side * 0.48);
            blade.rotation.z = (rand() - 0.5) * 0.22;
            group.add(blade);
          }
        }
      }

      colliders.push({
        minX: x1,
        maxX: x2,
        minZ: bz - 0.38,
        maxZ: bz + 0.38,
        tag: 'riverbank',
      });
    }
  }

  // ---- 3) 3 Distinct Architectural Bridge Designs (Seamless flush ramps!) ----
  const roadDeckMat = matchedRoadMat;
  const sideWalkDeckMat = new THREE.MeshStandardMaterial({ color: '#788299', roughness: 0.86 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#6b472f', roughness: 0.84 });
  const stoneBridgeMat = new THREE.MeshStandardMaterial({ color: '#5c6278', roughness: 0.86 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#39465e', metalness: 0.72, roughness: 0.36 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#d8b46e',
    emissive: '#ffbe66',
    emissiveIntensity: 0.45,
    metalness: 0.65,
    roughness: 0.28,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffefcc',
    emissive: '#ffc266',
    emissiveIntensity: 1.9,
  });

  const bridgeSpanHalf = RIVER_HALF_W + 2.2;
  const bridgeSegs = 14;

  for (const bx of BRIDGE_XS) {
    const bg = new THREE.Group();
    const isCentral = bx === 0;
    const isMid = Math.abs(bx) === 32;
    // else Outer Urban Boulevard Bridge (+/-68)

    const segLen = (bridgeSpanHalf * 2) / bridgeSegs;
    const sampleY = (z: number) => {
      const t = (z - RIVER_Z) / bridgeSpanHalf;
      return 0.095 + Math.max(0, 1 - t * t) * 0.72;
    };

    for (let i = 0; i < bridgeSegs; i++) {
      const z0 = RIVER_Z - bridgeSpanHalf + i * segLen;
      const z1 = z0 + segLen;
      const zm = (z0 + z1) / 2;
      const y0 = sampleY(z0);
      const y1 = sampleY(z1);
      const ym = (y0 + y1) / 2;
      const slope = Math.atan2(y1 - y0, segLen);
      const slabLen = Math.hypot(segLen, y1 - y0) + 0.08;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, 0.26, slabLen), roadDeckMat);
      deck.position.set(bx, ym - 0.13, zm);
      deck.rotation.x = -slope;
      deck.receiveShadow = true;
      bg.add(deck);

      for (const side of [-1, 1]) {
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(SIDEWALK_WIDTH, 0.3, slabLen),
          isMid ? timberMat : sideWalkDeckMat
        );
        sw.position.set(bx + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2), ym - 0.08, zm);
        sw.rotation.x = -slope;
        sw.receiveShadow = true;
        bg.add(sw);
      }
    }

    // Matching dashed lane markings flush along the curved deck
    for (let i = -3; i <= 3; i++) {
      const zm = RIVER_Z + i * 1.95;
      const ym = sampleY(zm);
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.02, 0.96),
        new THREE.MeshStandardMaterial({ color: '#e2e8f5', roughness: 0.75 })
      );
      dash.position.set(bx, ym + 0.015, zm);
      bg.add(dash);
    }

    // Bridge side architecture: distinct arch, hanger rods/hooks, stone piers & lanterns!
    for (const side of [-1, 1]) {
      const rx = bx + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH - 0.16);
      // Curved parapet rail following the exact bridge slope
      const railPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const f = k / 12;
        const z = RIVER_Z - bridgeSpanHalf + f * bridgeSpanHalf * 2;
        railPts.push(new THREE.Vector3(rx, sampleY(z) + 0.88, z));
      }
      const topRail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 18, isMid ? 0.07 : 0.09, 6, false),
        isCentral ? stoneBridgeMat : isMid ? timberMat : steelMat
      );
      bg.add(topRail);

      // Vertical balusters / stone posts along deck
      for (let k = 0; k <= 8; k++) {
        const f = k / 8;
        const z = RIVER_Z - bridgeSpanHalf + f * bridgeSpanHalf * 2;
        const py = sampleY(z);
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(isCentral ? 0.24 : 0.14, 0.88, isCentral ? 0.24 : 0.14),
          isCentral ? stoneBridgeMat : isMid ? timberMat : steelMat
        );
        post.position.set(rx, py + 0.44, z);
        bg.add(post);

        // Corner entrance stone piers + warm glowing lanterns!
        if (k === 0 || k === 8) {
          const pier = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 1.48, 0.56),
            isCentral ? stoneBridgeMat : steelMat
          );
          pier.position.set(rx, py + 0.68, z);
          bg.add(pier);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lanternGlowMat);
          orb.position.set(rx, py + 1.58, z);
          bg.add(orb);
        }
      }

      if (isCentral || isMid) {
        // Grand curved structural suspension arch + vertical hanger rods/hooks!
        const archPts: THREE.Vector3[] = [];
        const archH = isCentral ? 3.25 : 2.35;
        for (let k = 0; k <= 14; k++) {
          const f = k / 14;
          const z = RIVER_Z - bridgeSpanHalf + f * bridgeSpanHalf * 2;
          const archY = sampleY(z) + Math.sin(f * Math.PI) * archH + 0.28;
          archPts.push(new THREE.Vector3(rx, archY, z));
        }
        const archTube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, isCentral ? 0.14 : 0.11, 8, false),
          isCentral ? steelMat : goldTrimMat
        );
        bg.add(archTube);

        // Vertical suspension hanger rods/hooks tying arch down to deck!
        for (let k = 2; k <= 12; k += 2) {
          const topP = archPts[k];
          const botY = sampleY(topP.z) + 0.12;
          const rodH = topP.y - botY;
          const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, rodH, 6),
            isCentral ? goldTrimMat : steelMat
          );
          rod.position.set(rx, botY + rodH / 2, topP.z);
          bg.add(rod);
          // Warm festoon bulb hooked under each vertical hanger
          const hookBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), lanternGlowMat);
          hookBulb.position.set(rx, topP.y - 0.18, topP.z);
          bg.add(hookBulb);
        }
      } else {
        // Modern Urban Boulevard Bridges (+/-68): sleek horizontal steel girder + tall LED lamps
        const girder = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.38, bridgeSpanHalf * 2),
          steelMat
        );
        girder.position.set(rx, 0.35, RIVER_Z);
        bg.add(girder);
      }

      colliders.push({
        minX: rx - 0.3,
        maxX: rx + 0.3,
        minZ: RIVER_Z - bridgeSpanHalf,
        maxZ: RIVER_Z + bridgeSpanHalf,
        tag: `bridge_rail_${bx}`,
      });
    }

    const bLight = new THREE.PointLight('#ffca82', isCentral ? 2.4 : 1.7, 20, 1.45);
    bLight.position.set(bx, 3.8, RIVER_Z);
    bg.add(bLight);

    group.add(bg);
  }

  // ---- 4) Multi-Story Starlight Holiday Mall ----
  const mall = new THREE.Group();
  mall.position.set(MALL_POS.x, 0, MALL_POS.z);
  const mallW = 16.8;
  const mallD = 7.4;
  const mallH = 12.6;

  const mallFacade = createFacadeMaps(31415, '#2b2452', 7, 4);
  ownedTextures.push(mallFacade.map, mallFacade.emissiveMap);
  const mallSideMat = new THREE.MeshStandardMaterial({
    map: mallFacade.map,
    emissive: '#ffffff',
    emissiveMap: mallFacade.emissiveMap,
    emissiveIntensity: 1.05,
    roughness: 0.35,
    metalness: 0.28,
  });
  const mallRoofMat = new THREE.MeshStandardMaterial({ color: '#1b1836', roughness: 0.85 });

  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(mallW + 0.6, 3.2, mallD + 0.4),
    new THREE.MeshStandardMaterial({ color: '#3b3366', roughness: 0.68 })
  );
  podium.position.y = 1.6;
  podium.castShadow = true;
  podium.receiveShadow = true;
  mall.add(podium);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(mallW, mallH - 3.2, mallD), [
    mallSideMat,
    mallSideMat,
    mallRoofMat,
    mallRoofMat,
    mallSideMat,
    mallSideMat,
  ]);
  tower.position.y = 3.2 + (mallH - 3.2) / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  mall.add(tower);

  for (const [ry, col] of [
    [3.25, '#f06aab'],
    [mallH - 0.15, '#49d8c0'],
  ] as Array<[number, string]>) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(mallW + 0.45, 0.24, mallD + 0.45),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5 })
    );
    band.position.y = ry;
    mall.add(band);
  }

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.24, 2.2),
    new THREE.MeshStandardMaterial({ color: '#a82a38', roughness: 0.65 })
  );
  awning.position.set(0, 3.35, -mallD / 2 - 1.05);
  mall.add(awning);

  // Grand glass entrance vestibule + double framed glass doors + brass handles!
  const vestGlass = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 3.05, 1.15),
    new THREE.MeshPhysicalMaterial({
      color: '#c8e4ff',
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      clearcoat: 1.0,
    })
  );
  vestGlass.position.set(0, 1.55, -mallD / 2 - 0.56);
  mall.add(vestGlass);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#d8b46e', metalness: 0.78, roughness: 0.25 });
  for (const fx of [-2.3, -0.05, 0.05, 2.3]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.12, 0.14), frameMat);
    mullion.position.set(fx, 1.56, -mallD / 2 - 1.14);
    mall.add(mullion);
  }
  // Paved entrance plaza + 4 mini painted parking bays between Mall & Bell Court!
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(mallW + 2.4, 0.07, 4.6),
    new THREE.MeshStandardMaterial({ color: '#5c6478', roughness: 0.86 })
  );
  apron.position.set(0, 0.035, -mallD / 2 - 2.3);
  apron.receiveShadow = true;
  mall.add(apron);
  const stripeWhite = new THREE.MeshStandardMaterial({ color: '#e6ecf5', roughness: 0.8 });
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue; // Keep center walking corridor open
    const ps = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 2.6), stripeWhite);
    ps.position.set(i * 3.4, 0.08, -mallD / 2 - 2.65);
    mall.add(ps);
  }

  const mallSignTex = createNeonSignMap('HOLIDAY MALL', '#24143a', '#f06aab', '#ffe49e');
  ownedTextures.push(mallSignTex);
  const mallSignMat = new THREE.MeshStandardMaterial({
    map: mallSignTex,
    emissive: '#ffffff',
    emissiveMap: mallSignTex,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const crownSign = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.65, 0.28), [
    mallRoofMat,
    mallRoofMat,
    mallRoofMat,
    mallRoofMat,
    mallSignMat,
    mallSignMat,
  ]);
  crownSign.position.set(0, mallH + 1.0, -mallD / 2 + 0.5);
  mall.add(crownSign);

  const mallGlow = new THREE.PointLight('#ffbd78', 2.4, 22, 1.45);
  mallGlow.position.set(0, 4.4, -mallD / 2 - 1.8);
  mall.add(mallGlow);

  group.add(mall);
  colliders.push({
    minX: MALL_POS.x - mallW / 2 - 0.4,
    maxX: MALL_POS.x + mallW / 2 + 0.4,
    minZ: MALL_POS.z - mallD / 2 - 0.4,
    maxZ: MALL_POS.z + mallD / 2 + 0.4,
    tag: 'holiday_mall',
  });

  // ---- 5) Zebra Pedestrian Crosswalks across the 5x5 grid (skipping Roundabout inner!) ----
  const zebraMat = new THREE.MeshStandardMaterial({ color: '#e4eaf5', roughness: 0.82 });
  const zebraMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const rHalf = ROAD_WIDTH / 2;

  for (const ix of ROAD_COORDS_X) {
    for (const iz of ROAD_COORDS_Z) {
      if (ix === 0 && iz === 0) {
        // 4 clean roundabout entrance crosswalks outside r = 12.6m!
        for (const side of [-1, 1]) {
          for (let s = -2.2; s <= 2.2; s += 0.88) {
            dummy.position.set(s, 0.104, side * 13.6);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.42, 1, 1.45);
            dummy.updateMatrix();
            zebraMatrices.push(dummy.matrix.clone());

            dummy.position.set(side * 13.6, 0.104, s);
            dummy.rotation.set(0, Math.PI / 2, 0);
            dummy.scale.set(0.42, 1, 1.45);
            dummy.updateMatrix();
            zebraMatrices.push(dummy.matrix.clone());
          }
        }
        continue;
      }
      for (const side of [-1, 1]) {
        const nz = iz + side * (rHalf + 0.55);
        if (Math.abs(nz) <= 71.5 && Math.abs(nz - RIVER_Z) > RIVER_HALF_W + 1.4) {
          for (let s = -2.2; s <= 2.2; s += 0.88) {
            dummy.position.set(ix + s, 0.104, nz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.42, 1, 1.45);
            dummy.updateMatrix();
            zebraMatrices.push(dummy.matrix.clone());
          }
        }
        const nx = ix + side * (rHalf + 0.55);
        if (Math.abs(nx) <= 71.5) {
          for (let s = -2.2; s <= 2.2; s += 0.88) {
            dummy.position.set(nx, 0.104, iz + s);
            dummy.rotation.set(0, Math.PI / 2, 0);
            dummy.scale.set(0.42, 1, 1.45);
            dummy.updateMatrix();
            zebraMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }
  }
  const zebraInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 1), zebraMat, zebraMatrices.length);
  zebraMatrices.forEach((m, i) => zebraInst.setMatrixAt(i, m));
  zebraInst.instanceMatrix.needsUpdate = true;
  group.add(zebraInst);

  // ---- 6) Grand Central Roundabout Asphalt Ring (EXACT matching asphalt texture!) ----
  const roundAsphalt = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 12.6, 56),
    matchedRoadMat
  );
  roundAsphalt.rotation.x = -Math.PI / 2;
  roundAsphalt.position.y = 0.098;
  roundAsphalt.receiveShadow = true;
  group.add(roundAsphalt);

  // Dashed white circular lane divider running cleanly around the roundabout center!
  const dashCircleMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * 10.0, 0.104, Math.cos(a) * 10.0);
    dummy.rotation.set(0, a + Math.PI / 2, 0);
    dummy.scale.set(0.14, 1, 1.05);
    dummy.updateMatrix();
    dashCircleMatrices.push(dummy.matrix.clone());
  }
  const rcInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.012, 1),
    zebraMat,
    dashCircleMatrices.length
  );
  dashCircleMatrices.forEach((m, i) => rcInst.setMatrixAt(i, m));
  rcInst.instanceMatrix.needsUpdate = true;
  group.add(rcInst);

  // Alternating black & white arcade curbs around the INNER island edge (r = 7.35m)
  const curbWMat = new THREE.MeshStandardMaterial({ color: '#e6ecf5', roughness: 0.72 });
  const curbBMat = new THREE.MeshStandardMaterial({ color: '#1b1d2b', roughness: 0.78 });
  const curbGeo = new THREE.BoxGeometry(0.88, 0.16, 0.24);
  const segs = 48;
  const whiteCurbs: THREE.Matrix4[] = [];
  const blackCurbs: THREE.Matrix4[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const r = 7.32;
    dummy.position.set(Math.sin(a) * r, 0.08, Math.cos(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    (i % 2 === 0 ? whiteCurbs : blackCurbs).push(dummy.matrix.clone());
  }
  const wInst = new THREE.InstancedMesh(curbGeo, curbWMat, whiteCurbs.length);
  whiteCurbs.forEach((m, i) => wInst.setMatrixAt(i, m));
  wInst.instanceMatrix.needsUpdate = true;
  const bInst = new THREE.InstancedMesh(curbGeo, curbBMat, blackCurbs.length);
  blackCurbs.forEach((m, i) => bInst.setMatrixAt(i, m));
  bInst.instanceMatrix.needsUpdate = true;
  group.add(wInst, bInst);

  // ---- 7) Blossom & Broadleaf Trees (STRICTLY on clear open lawns, ZERO road/house overlap!) ----
  const urbanTrees: Array<[number, number, number, boolean]> = [
    [-23.8, 22.8, 0.9, true],
    [23.8, 22.8, 0.88, false],
    [-23.8, -31.8, 0.92, true],
    [23.8, -31.8, 0.88, false],
    [-11.8, 42.5, 0.82, true],
    [11.8, 42.5, 0.84, false],
    [-40.5, 23.2, 0.9, true],
    [40.5, 23.2, 0.88, false],
    [-40.5, -32.2, 0.9, false],
    [-58.5, 22.8, 0.88, true],
    [58.5, 22.8, 0.88, false],
    [-26.2, -32.4, 0.9, true],
    [-58.5, -32.2, 0.9, false],
    [58.5, 58.2, 0.9, true],
  ];
  urbanTrees.forEach(([x, z, sc, blossom], idx) => {
    const t = makeBlossomOrBroadleafTree(sc, blossom, 400 + idx * 17);
    t.position.set(x, 0, z);
    group.add(t);
    circleColliders.push({ x, z, radius: 0.65 * sc, tag: `urban_tree_${idx}` });
  });

  // ---- 8) SQUARE Chebyshev-Aligned Mid-Rise Apartments & Skyline Towers (ZERO corner clipping!) ----
  const midColors = ['#2d2752', '#352854', '#262b4f', '#3d2a4d', '#243154'];
  const tallColors = ['#1f1d3e', '#241f46', '#1b2042', '#2b2048'];
  const midFacades = midColors.map((c, i) => createFacadeMaps(700 + i * 29, c, 4, 8));
  const tallFacades = tallColors.map((c, i) => createFacadeMaps(900 + i * 37, c, 5, 14));
  for (const f of [...midFacades, ...tallFacades]) {
    ownedTextures.push(f.map, f.emissiveMap);
  }
  const rooftopMat = new THREE.MeshStandardMaterial({ color: '#191730', roughness: 0.88 });
  const beaconMats = [
    new THREE.MeshBasicMaterial({ color: '#f06aab' }),
    new THREE.MeshBasicMaterial({ color: '#49d8c0' }),
    new THREE.MeshBasicMaterial({ color: '#ff9b42' }),
  ];

  // Place mid-rise buildings evenly around the 4 outer edges OUTSIDE ±92m!
  const midEdgeSlots = [-84, -56, -28, 0, 28, 56, 84];
  let mIdx = 0;
  for (const edge of ['n', 's', 'e', 'w'] as const) {
    for (const s of midEdgeSlots) {
      let bx = 0;
      let bz = 0;
      if (edge === 'n') { bx = s; bz = -95; }
      if (edge === 's') { bx = s; bz = 95; }
      if (edge === 'e') { bx = 95; bz = s; }
      if (edge === 'w') { bx = -95; bz = s; }
      if (Math.abs(bz - RIVER_Z) < RIVER_HALF_W + 9.5) continue;
      if (Math.hypot(bx - POND_POS.x, bz - POND_POS.z) < 16) continue;

      const bw = 13 + rand() * 5;
      const bd = 10 + rand() * 4;
      const bh = 14 + rand() * 12;
      const f = midFacades[mIdx % midFacades.length];
      const sideMat = new THREE.MeshStandardMaterial({
        map: f.map,
        emissive: '#ffffff',
        emissiveMap: f.emissiveMap,
        emissiveIntensity: 0.82,
        roughness: 0.72,
      });
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [
        sideMat, sideMat, rooftopMat, rooftopMat, sideMat, sideMat,
      ]);
      bldg.position.set(bx, bh / 2, bz);
      if (edge === 'e' || edge === 'w') bldg.rotation.y = Math.PI / 2;
      group.add(bldg);

      if (mIdx % 2 === 0) {
        const stripCol = ['#ff9b42', '#f06aab', '#49d8c0'][mIdx % 3];
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(bw + 0.25, 0.24, bd + 0.25),
          new THREE.MeshStandardMaterial({ color: stripCol, emissive: stripCol, emissiveIntensity: 1.4 })
        );
        strip.position.set(bx, bh - 0.35, bz);
        strip.rotation.y = bldg.rotation.y;
        group.add(strip);
      }
      mIdx++;
    }
  }

  // Towering outer skyline placed cleanly outside ±122m!
  const tallSlots = [-115, -78, -40, 0, 40, 78, 115];
  let tIdx = 0;
  for (const edge of ['n', 's', 'e', 'w'] as const) {
    for (const s of tallSlots) {
      let bx = 0;
      let bz = 0;
      if (edge === 'n') { bx = s; bz = -126 - (tIdx % 2) * 8; }
      if (edge === 's') { bx = s; bz = 126 + (tIdx % 2) * 8; }
      if (edge === 'e') { bx = 126 + (tIdx % 2) * 8; bz = s; }
      if (edge === 'w') { bx = -126 - (tIdx % 2) * 8; bz = s; }
      if (Math.abs(bz - RIVER_Z) < RIVER_HALF_W + 10) continue;

      const bw = 16 + rand() * 8;
      const bd = 12 + rand() * 6;
      const bh = 32 + rand() * 30;
      const f = tallFacades[tIdx % tallFacades.length];
      const sideMat = new THREE.MeshStandardMaterial({
        map: f.map,
        emissive: '#ffffff',
        emissiveMap: f.emissiveMap,
        emissiveIntensity: 0.68,
        roughness: 0.75,
      });
      const towerMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [
        sideMat, sideMat, rooftopMat, rooftopMat, sideMat, sideMat,
      ]);
      towerMesh.position.set(bx, bh / 2, bz);
      if (edge === 'e' || edge === 'w') towerMesh.rotation.y = Math.PI / 2;
      group.add(towerMesh);

      if (tIdx % 3 === 0) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 5.2, 6), rooftopMat);
        spire.position.set(bx, bh + 2.6, bz);
        group.add(spire);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), beaconMats[tIdx % beaconMats.length]);
        beacon.position.set(bx, bh + 5.4, bz);
        group.add(beacon);
      }
      tIdx++;
    }
  }

  return {
    colliders,
    circleColliders,
    update: (time: number) => {
      riverMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      for (const t of ownedTextures) t.dispose();
      ownedTextures.length = 0;
    },
  };
}
