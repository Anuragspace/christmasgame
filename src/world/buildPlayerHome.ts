import * as THREE from 'three';
import { TextureBundle } from './textures';
import { ColliderBox } from './worldData';

export interface PlayerHomeWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  notePos: THREE.Vector3;
  doorPos: THREE.Vector3;
  spawnPos: { x: number; z: number; rotY: number };
  update: (time: number) => void;
}

export function buildPlayerHomeWorld(tex: TextureBundle): PlayerHomeWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#16141d');
  scene.environment = tex.envMap;
  scene.environmentIntensity = 0.48;
  scene.fog = new THREE.Fog('#191721', 12, 24);

  const colliders: ColliderBox[] = [];
  const halfW = 5.2;
  const halfD = 4.6;
  const roomH = 3.6;

  // Floor & cozy braided rug
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ map: tex.woodFloorAlbedo, roughness: 0.72 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.8),
    new THREE.MeshStandardMaterial({ color: '#426058', roughness: 0.94 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.5, 0.015, 0.2);
  rug.receiveShadow = true;
  scene.add(rug);

  const rugBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(4.05, 3.05),
    new THREE.MeshStandardMaterial({ color: '#c8a96a', roughness: 0.9 })
  );
  rugBorder.rotation.x = -Math.PI / 2;
  rugBorder.position.set(0.5, 0.01, 0.2);
  scene.add(rugBorder);

  // Soft warm cream plaster walls + wood trim
  const wallMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.82 });
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  scene.add(ceiling);

  const addWall = (w: number, x: number, z: number, ry: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = ry;
    const u = new THREE.Mesh(new THREE.BoxGeometry(w, roomH, 0.22), wallMat);
    u.position.y = roomH / 2;
    u.receiveShadow = true;
    wg.add(u);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 0.28), trimMat);
    base.position.y = 0.12;
    wg.add(base);
    scene.add(wg);
  };
  addWall(halfW * 2, 0, -halfD, 0);
  addWall(halfW * 2, 0, halfD, Math.PI);
  addWall(halfD * 2, -halfW, 0, Math.PI / 2);
  addWall(halfD * 2, halfW, 0, -Math.PI / 2);

  // Front Door (South Wall — leads straight out to Maple Lane!)
  const doorPos = new THREE.Vector3(0, 0, halfD - 0.12);
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 2.38, 0.18),
    new THREE.MeshStandardMaterial({ color: '#ede4d4', roughness: 0.7 })
  );
  doorFrame.position.set(0, 1.19, halfD - 0.14);
  scene.add(doorFrame);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.18, 0.14),
    new THREE.MeshStandardMaterial({ color: '#9b3a30', roughness: 0.52 })
  );
  door.position.set(0, 1.09, halfD - 0.12);
  scene.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#e0bc68', metalness: 0.85, roughness: 0.25 })
  );
  knob.position.set(0.42, 1.06, halfD - 0.21);
  scene.add(knob);
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.068, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#215442', roughness: 0.9 })
  );
  wreath.position.set(0, 1.62, halfD - 0.21);
  scene.add(wreath);

  // Cozy Bed (West North corner)
  const bed = new THREE.Group();
  bed.position.set(-2.95, 0, -2.15);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 2.65), trimMat);
  frame.position.y = 0.21;
  frame.castShadow = true;
  bed.add(frame);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.18, 0.16), trimMat);
  headboard.position.set(0, 0.62, -1.28);
  headboard.castShadow = true;
  bed.add(headboard);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.34, 2.48),
    new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.85 })
  );
  mattress.position.y = 0.6;
  bed.add(mattress);
  const quilt = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.22, 1.78),
    new THREE.MeshStandardMaterial({ color: '#a8363e', roughness: 0.86 })
  );
  quilt.position.set(0, 0.72, 0.39);
  bed.add(quilt);
  for (const px of [-0.46, 0.46]) {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.18, 0.48),
      new THREE.MeshStandardMaterial({ color: '#f8f2e6', roughness: 0.9 })
    );
    pillow.position.set(px, 0.84, -0.92);
    bed.add(pillow);
  }
  scene.add(bed);
  colliders.push({ minX: -4.15, maxX: -1.8, minZ: -3.55, maxZ: -0.75 });

  // Bedside Nightstand + Warm Morning Lamp
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.62), trimMat);
  stand.position.set(-1.32, 0.31, -3.15);
  stand.castShadow = true;
  scene.add(stand);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.28, 12),
    new THREE.MeshStandardMaterial({
      color: '#ffebd0',
      emissive: '#ffc470',
      emissiveIntensity: 1.4,
      roughness: 0.4,
    })
  );
  lampShade.position.set(-1.32, 0.88, -3.15);
  scene.add(lampShade);
  colliders.push({ minX: -1.72, maxX: -0.92, minZ: -3.5, maxZ: -2.8 });

  // Small Writing Desk with Glowing Morning Note!
  const desk = new THREE.Group();
  desk.position.set(2.35, 0, -3.35);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.95), trimMat);
  top.position.y = 0.82;
  top.castShadow = true;
  desk.add(top);
  for (const [lx, lz] of [
    [-0.82, -0.36],
    [0.82, -0.36],
    [-0.82, 0.36],
    [0.82, 0.36],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), trimMat);
    leg.position.set(lx, 0.41, lz);
    desk.add(leg);
  }
  scene.add(desk);
  colliders.push({ minX: 1.35, maxX: 3.35, minZ: -3.9, maxZ: -2.8 });

  // Floating glowing Morning Note hovering cleanly above desk (zero halo clipping)
  const notePos = new THREE.Vector3(2.35, 1.34, -3.3);
  const noteGroup = new THREE.Group();
  noteGroup.position.copy(notePos);
  const env = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.25, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#fdf5e4',
      emissive: '#ffd285',
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  noteGroup.add(env);
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: '#b52a34', roughness: 0.4 })
  );
  seal.rotation.x = Math.PI / 2;
  seal.position.z = 0.015;
  env.add(seal);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.02, 8, 22),
    new THREE.MeshBasicMaterial({ color: '#ffcf7d', transparent: true, opacity: 0.65 })
  );
  noteGroup.add(halo);
  scene.add(noteGroup);

  // Small festive corner Christmas tree
  const tree = new THREE.Group();
  tree.position.set(3.85, 0, -1.35);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: '#4a3222' })
  );
  trunk.position.y = 0.25;
  tree.add(trunk);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(0.88 - i * 0.18, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#1f4f3c' : '#26614a', roughness: 0.85 })
    );
    c.position.y = 0.72 + i * 0.52;
    tree.add(c);
  }
  const bulbs: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 14; i++) {
    const f = i / 14;
    const ang = i * 2.4;
    const r = 0.8 * (1 - f * 0.7);
    const col = ['#ffd584', '#e04f4a', '#f7e6ad'][i % 3];
    const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), m);
    b.position.set(Math.cos(ang) * r, 0.6 + f * 1.9, Math.sin(ang) * r);
    tree.add(b);
    bulbs.push(m);
  }
  scene.add(tree);
  colliders.push({ minX: 3.1, maxX: 4.7, minZ: -2.15, maxZ: -0.55 });

  // Scenic Twilight City Window (replaces flat blue pane with live animated snow & skyline diorama!)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 512;
  wCanvas.height = 350;
  const wctx = wCanvas.getContext('2d')!;
  const drawWindowScene = (t: number) => {
    const grad = wctx.createLinearGradient(0, 0, 0, 350);
    grad.addColorStop(0, '#17172f');
    grad.addColorStop(0.45, '#2d2754');
    grad.addColorStop(0.75, '#594285');
    grad.addColorStop(1, '#7c64a8');
    wctx.fillStyle = grad;
    wctx.fillRect(0, 0, 512, 350);

    // Stars
    wctx.fillStyle = '#e8f1ff';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 97 + 23) % 512;
      const sy = (i * 53 + 11) % 150;
      const tw = 0.45 + 0.55 * Math.sin(t * 2.1 + i * 1.3);
      wctx.globalAlpha = tw * 0.85;
      wctx.beginPath();
      wctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
      wctx.fill();
    }
    wctx.globalAlpha = 1;

    // Moon with soft halo
    const moonGrad = wctx.createRadialGradient(388, 68, 8, 388, 68, 54);
    moonGrad.addColorStop(0, 'rgba(235, 242, 255, 1)');
    moonGrad.addColorStop(0.38, 'rgba(210, 224, 255, 0.35)');
    moonGrad.addColorStop(1, 'rgba(210, 224, 255, 0)');
    wctx.fillStyle = moonGrad;
    wctx.beginPath();
    wctx.arc(388, 68, 54, 0, Math.PI * 2);
    wctx.fill();
    wctx.fillStyle = '#eef4ff';
    wctx.beginPath();
    wctx.arc(388, 68, 22, 0, Math.PI * 2);
    wctx.fill();

    // Distant lit city towers
    const towers: Array<[number, number, number, string]> = [
      [12, 128, 56, '#1f1c3d'],
      [78, 92, 62, '#241e44'],
      [152, 146, 54, '#222146'],
      [218, 108, 70, '#1e1b3c'],
      [300, 134, 58, '#261f47'],
      [372, 118, 64, '#1f1d40'],
      [444, 142, 60, '#252048'],
    ];
    for (let ti = 0; ti < towers.length; ti++) {
      const [bx, by, bw, col] = towers[ti];
      wctx.fillStyle = col;
      wctx.fillRect(bx, by, bw, 350 - by);
      for (let r = by + 16; r < 252; r += 20) {
        for (let c = bx + 8; c < bx + bw - 10; c += 14) {
          const hash = (ti * 31 + r * 7 + c * 13) % 11;
          if (hash < 4) {
            wctx.fillStyle = hash === 0 ? '#ffcf7a' : hash === 1 ? '#f5b05c' : hash === 2 ? '#f07eb4' : '#6ce0cc';
            wctx.fillRect(c, r, 7, 10);
          }
        }
      }
    }

    // Snow-covered snowy hill & neighborhood pines in foreground
    wctx.fillStyle = '#c5d2ea';
    wctx.beginPath();
    wctx.moveTo(0, 290);
    wctx.quadraticCurveTo(160, 268, 320, 286);
    wctx.quadraticCurveTo(430, 296, 512, 276);
    wctx.lineTo(512, 350);
    wctx.lineTo(0, 350);
    wctx.closePath();
    wctx.fill();

    // Soft distant pine silhouettes + glowing fairy dots
    const pines: Array<[number, number, number]> = [
      [54, 292, 1.0],
      [126, 288, 0.78],
      [252, 294, 0.92],
      [428, 292, 1.08],
    ];
    for (let pi = 0; pi < pines.length; pi++) {
      const [px, py, sc] = pines[pi];
      wctx.fillStyle = '#183f35';
      for (let layer = 0; layer < 3; layer++) {
        const lw = (28 - layer * 6) * sc;
        const ly = py - layer * 22 * sc;
        wctx.beginPath();
        wctx.moveTo(px, ly - 32 * sc);
        wctx.lineTo(px - lw, ly);
        wctx.lineTo(px + lw, ly);
        wctx.closePath();
        wctx.fill();
      }
      wctx.fillStyle = '#ffd584';
      wctx.beginPath();
      wctx.arc(px - 6 * sc, py - 18 * sc, 2.5, 0, Math.PI * 2);
      wctx.arc(px + 7 * sc, py - 32 * sc, 2.5, 0, Math.PI * 2);
      wctx.arc(px, py - 68 * sc, 3.0, 0, Math.PI * 2);
      wctx.fill();
    }

    // Warm streetlamp glow pool on the right street corner
    const lampGrad = wctx.createRadialGradient(340, 250, 4, 340, 250, 56);
    lampGrad.addColorStop(0, 'rgba(255, 224, 158, 0.95)');
    lampGrad.addColorStop(0.28, 'rgba(255, 178, 92, 0.45)');
    lampGrad.addColorStop(1, 'rgba(255, 178, 92, 0)');
    wctx.fillStyle = lampGrad;
    wctx.beginPath();
    wctx.arc(340, 250, 56, 0, Math.PI * 2);
    wctx.fill();
    wctx.fillStyle = '#1e2432';
    wctx.fillRect(338, 252, 4, 52);

    // Animated drifting snowflakes outside the glass!
    wctx.fillStyle = '#ffffff';
    for (let i = 0; i < 42; i++) {
      const fx = ((i * 73 + t * (10 + (i % 4) * 5)) % 512 + 512) % 512;
      const fy = ((i * 41 + t * (22 + (i % 5) * 7)) % 350 + 350) % 350;
      const r = 1.2 + (i % 3) * 0.9;
      wctx.globalAlpha = 0.55 + (i % 3) * 0.14;
      wctx.beginPath();
      wctx.arc(fx, fy, r, 0, Math.PI * 2);
      wctx.fill();
    }
    wctx.globalAlpha = 1;
  };
  drawWindowScene(0);
  const windowTex = new THREE.CanvasTexture(wCanvas);
  windowTex.colorSpace = THREE.SRGBColorSpace;

  const wFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 1.82, 0.18),
    new THREE.MeshStandardMaterial({ color: '#ede4d4', roughness: 0.7 })
  );
  wFrame.position.set(0.35, 2.02, -halfD + 0.16);
  scene.add(wFrame);
  const wSill = new THREE.Mesh(
    new THREE.BoxGeometry(2.82, 0.1, 0.34),
    new THREE.MeshStandardMaterial({ color: '#e8decb', roughness: 0.65 })
  );
  wSill.position.set(0.35, 1.12, -halfD + 0.24);
  scene.add(wSill);
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.54),
    new THREE.MeshStandardMaterial({
      map: windowTex,
      emissive: '#ffffff',
      emissiveMap: windowTex,
      emissiveIntensity: 0.92,
      roughness: 0.12,
      metalness: 0.15,
    })
  );
  win.position.set(0.35, 2.02, -halfD + 0.27);
  scene.add(win);
  // Crisp window mullions & glossy glass reflection sheen sitting cleanly in front
  const wMulV = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 1.56, 0.045),
    new THREE.MeshStandardMaterial({ color: '#ede4d4', roughness: 0.7 })
  );
  wMulV.position.set(0.35, 2.02, -halfD + 0.295);
  scene.add(wMulV);
  const wMulH = new THREE.Mesh(
    new THREE.BoxGeometry(2.28, 0.055, 0.045),
    new THREE.MeshStandardMaterial({ color: '#ede4d4', roughness: 0.7 })
  );
  wMulH.position.set(0.35, 2.02, -halfD + 0.295);
  scene.add(wMulH);
  // Cozy velvet side curtains hanging cleanly in front of the window sill
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#8f2d38', roughness: 0.88 });
  for (const sx of [-1.22, 1.22]) {
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.98, 0.12), curtainMat);
    drape.position.set(0.35 + sx, 1.96, -halfD + 0.39);
    scene.add(drape);
  }
  const curtainRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 3.05, 8),
    new THREE.MeshStandardMaterial({ color: '#d8b464', metalness: 0.8, roughness: 0.28 })
  );
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(0.35, 2.98, -halfD + 0.39);
  scene.add(curtainRod);
  let lastWindowFrame = -1;

  // Subtle Diwali-style warm fairy string along north wall above window
  for (let i = 0; i < 13; i++) {
    const x = -4.2 + i * 0.7;
    const y = 3.15 - Math.abs(Math.sin((i / 12) * Math.PI)) * 0.32;
    const m = new THREE.MeshStandardMaterial({
      color: '#ffdf9e',
      emissive: '#ffc46e',
      emissiveIntensity: 1.5,
    });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), m);
    b.position.set(x, y, -halfD + 0.24);
    scene.add(b);
    bulbs.push(m);
  }

  // Lighting — bright, airy, cozy morning-twilight home feel
  const hemi = new THREE.HemisphereLight('#fff0d6', '#5c463c', 1.15);
  scene.add(hemi);
  const ceilingLight = new THREE.PointLight('#ffe0b0', 2.4, 16, 1.3);
  ceilingLight.position.set(0, 3.15, 0.2);
  scene.add(ceilingLight);
  const lampLight = new THREE.PointLight('#ffc87a', 1.6, 8, 1.5);
  lampLight.position.set(-1.32, 1.15, -3.0);
  scene.add(lampLight);
  const winLight = new THREE.DirectionalLight('#9dc0f5', 0.7);
  winLight.position.set(0, 3, -6);
  scene.add(winLight);

  return {
    scene,
    colliders,
    notePos,
    doorPos,
    spawnPos: { x: -0.65, z: -0.4, rotY: Math.PI * 0.85 },
    update: (time: number) => {
      env.position.y = Math.sin(time * 2.4) * 0.06;
      env.rotation.y = Math.sin(time * 1.2) * 0.4;
      halo.scale.setScalar(1 + Math.sin(time * 3.0) * 0.14);
      bulbs.forEach((b, i) => {
        b.emissiveIntensity = 1.15 + 0.45 * Math.sin(time * 2.0 + i * 0.7);
      });
      // Throttle animated snow window redraw to ~15 FPS for crispness with zero CPU cost
      if (time - lastWindowFrame > 0.065) {
        lastWindowFrame = time;
        drawWindowScene(time);
        windowTex.needsUpdate = true;
      }
    },
  };
}
