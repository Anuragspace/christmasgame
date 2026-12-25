import * as THREE from 'three';
import { TextureBundle } from './textures';
import { ColliderBox } from './worldData';

export interface InteriorWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  santaPos: THREE.Vector3;
  giftPos: THREE.Vector3;
  spawnPos: { x: number; z: number; rotY: number };
  isSequenceStarted: () => boolean;
  isGiftReady: () => boolean;
  prepareForEntry: () => void;
  triggerEntranceSequence: (onGreeting: () => void, onMagicReveal: () => void) => void;
  update: (time: number, dt?: number) => void;
}

/**
 * Grander, spacious Santa's Living Room (17 x 14.5m, ceiling 5.4m)
 * featuring a completely redesigned, expressive, warm Santa Claus!
 */
export function buildInteriorWorld(tex: TextureBundle): InteriorWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#181113');
  scene.environment = tex.envMap;
  scene.environmentIntensity = 0.48;
  scene.fog = new THREE.Fog('#1c1415', 18, 36);

  const colliders: ColliderBox[] = [];
  const halfW = 8.5;
  const halfD = 7.25;
  const roomH = 5.4;

  // Polished dark wood floor + large festive medallion rug
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ map: tex.woodFloorAlbedo, roughness: 0.68 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 5.6),
    new THREE.MeshStandardMaterial({ map: tex.rugAlbedo, roughness: 0.94 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.015, -0.35);
  rug.receiveShadow = true;
  scene.add(rug);

  // Cream plaster upper walls, warm oak wainscoting, timber ceiling rafters
  const wallMat = new THREE.MeshStandardMaterial({ color: '#e4d6be', roughness: 0.88 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: '#5c3b28', roughness: 0.82 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#3f281b', roughness: 0.84 });

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ color: '#4d3325', roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  scene.add(ceiling);

  // Exposed wooden ceiling beams
  for (let bz = -4.8; bz <= 4.8; bz += 3.2) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.28, 0.34), beamMat);
    beam.position.set(0, roomH - 0.14, bz);
    scene.add(beam);
  }

  const addWall = (w: number, x: number, z: number, ry: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = ry;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w, roomH, 0.28), wallMat);
    upper.position.y = roomH / 2;
    upper.receiveShadow = true;
    wg.add(upper);
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w, 1.45, 0.34), wainscotMat);
    wainscot.position.y = 0.725;
    wg.add(wainscot);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.38), beamMat);
    rail.position.y = 1.47;
    wg.add(rail);
    scene.add(wg);
  };
  addWall(halfW * 2, 0, -halfD, 0);
  addWall(halfW * 2, 0, halfD, Math.PI);
  addWall(halfD * 2, -halfW, 0, Math.PI / 2);
  addWall(halfD * 2, halfW, 0, -Math.PI / 2);

  // Festive hanging Diwali-style string lights crisscrossing overhead!
  const fairyBulbs: THREE.MeshStandardMaterial[] = [];
  const wireMat = new THREE.MeshBasicMaterial({ color: '#3b2e22' });
  const stringPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-7.8, 4.75, -4.5), new THREE.Vector3(7.8, 4.75, -4.5)],
    [new THREE.Vector3(-7.8, 4.75, -0.5), new THREE.Vector3(7.8, 4.75, -0.5)],
    [new THREE.Vector3(-7.8, 4.75, 3.5), new THREE.Vector3(7.8, 4.75, 3.5)],
  ];
  stringPairs.forEach(([a, b], sIdx) => {
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const p = a.clone().lerp(b, f);
      p.y -= Math.sin(f * Math.PI) * 0.58;
      const col = ['#ffd984', '#ffad5e', '#fff0ca'][i % 3];
      const m = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.55,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), m);
      bulb.position.copy(p);
      scene.add(bulb);
      fairyBulbs.push(m);
      if (i % 2 === 0 && i > 0 && i < segs) {
        const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 4), wireMat);
        drop.position.set(p.x, p.y - 0.12, p.z);
        scene.add(drop);
      }
      void sIdx;
    }
  });

  // Grand Entry Door behind player (South Wall)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 2.75, 0.18),
    new THREE.MeshStandardMaterial({ color: '#8f1f26', roughness: 0.48 })
  );
  door.position.set(0, 1.375, halfD - 0.16);
  scene.add(door);
  const doorWreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.08, 8, 18),
    new THREE.MeshStandardMaterial({ color: '#1f4f3c', roughness: 0.9 })
  );
  doorWreath.position.set(0, 1.95, halfD - 0.26);
  scene.add(doorWreath);

  // Twin Frosted Twilight Windows on West Wall
  for (const wz of [-2.2, 2.2]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 2.1), beamMat);
    winFrame.position.set(-halfW + 0.12, 2.65, wz);
    scene.add(winFrame);
    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 2.12),
      new THREE.MeshStandardMaterial({
        color: '#4e73aa',
        emissive: '#2c4878',
        emissiveIntensity: 0.78,
        roughness: 0.15,
      })
    );
    winPane.rotation.y = Math.PI / 2;
    winPane.position.set(-halfW + 0.24, 2.65, wz);
    scene.add(winPane);
  }

  // ---- Grand Stone Fireplace (North Center Wall) ----
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#6e6866',
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.09,
    roughness: 0.9,
  });
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.55, 1.15), stoneMat);
  mantle.position.set(0, 1.275, -halfD + 0.62);
  mantle.receiveShadow = true;
  mantle.castShadow = true;
  scene.add(mantle);
  const chimneyBreast = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 0.88), stoneMat);
  chimneyBreast.position.set(0, 3.9, -halfD + 0.52);
  scene.add(chimneyBreast);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.2, 1.32), beamMat);
  shelf.position.set(0, 2.56, -halfD + 0.66);
  scene.add(shelf);

  const firebox = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.35, 0.68),
    new THREE.MeshStandardMaterial({ color: '#1b1312', roughness: 0.96 })
  );
  firebox.position.set(0, 0.75, -halfD + 0.9);
  scene.add(firebox);

  const logMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.95 });
  for (const r of [-0.35, 0.35]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 1.35, 8), logMat);
    log.rotation.z = Math.PI / 2 + r * 0.2;
    log.rotation.y = r;
    log.position.set(0, 0.32, -halfD + 0.95);
    scene.add(log);
  }
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.22 + (i % 2) * 0.06, 0.72 + (i % 3) * 0.18, 7),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ff9838' : '#ffd86e',
        transparent: true,
        opacity: 0.88,
      })
    );
    f.position.set((i - 2) * 0.28, 0.62, -halfD + 0.98);
    scene.add(f);
    flames.push(f);
  }

  // Hanging stockings across grand mantel
  const stockColors = ['#b12c32', '#265c44', '#b12c32', '#265c44', '#b12c32'];
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.1, 0.34, 4, 8),
      new THREE.MeshStandardMaterial({ color: stockColors[i], roughness: 0.88 })
    );
    st.position.set((i - 2) * 0.72, 2.12, -halfD + 1.24);
    scene.add(st);
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.95 })
    );
    cuff.position.set((i - 2) * 0.72, 2.36, -halfD + 1.24);
    scene.add(cuff);
  }

  // ---- Grand 5m Decorated Christmas Tree (North-East Corner) ----
  const tree = new THREE.Group();
  tree.position.set(4.85, 0, -4.1);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.32, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.9 })
  );
  trunk.position.y = 0.45;
  tree.add(trunk);
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.85 - i * 0.32, 1.55, 14),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#1c4a38' : '#235a44', roughness: 0.86 })
    );
    cone.position.y = 1.2 + i * 0.82;
    cone.castShadow = true;
    tree.add(cone);
  }
  // Golden spiral garland
  const gPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const f = i / 40;
    const ang = f * Math.PI * 8;
    const r = 1.78 * (1 - f * 0.78);
    gPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.9 + f * 3.8, Math.sin(ang) * r));
  }
  tree.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 48, 0.036, 6, false),
      new THREE.MeshStandardMaterial({ color: '#e6c26e', metalness: 0.78, roughness: 0.25 })
    )
  );
  const ornPalette = ['#ffd98c', '#e6504b', '#f2e4bd', '#ffb464', '#439c76'];
  for (let i = 0; i < 32; i++) {
    const f = 0.08 + (i / 32) * 0.8;
    const ang = i * 2.3;
    const r = 1.75 * (1 - f * 0.76);
    const mat = new THREE.MeshStandardMaterial({
      color: ornPalette[i % ornPalette.length],
      emissive: ornPalette[i % ornPalette.length],
      emissiveIntensity: i % 2 === 0 ? 1.55 : 0.2,
      roughness: 0.2,
      metalness: i % 2 === 0 ? 0.3 : 0.75,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), mat);
    orb.position.set(Math.cos(ang) * r, 0.9 + f * 3.65, Math.sin(ang) * r);
    tree.add(orb);
    if (i % 2 === 0) fairyBulbs.push(mat);
  }
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe28e',
    emissive: '#ffc255',
    emissiveIntensity: 2.1,
    metalness: 0.75,
    roughness: 0.2,
  });
  const starGroup = new THREE.Group();
  starGroup.position.y = 5.05;
  const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
  s1.scale.set(0.45, 1.4, 0.28);
  const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
  s2.scale.set(1.4, 0.45, 0.28);
  starGroup.add(s1, s2);
  tree.add(starGroup);
  scene.add(tree);
  colliders.push({ minX: 3.2, maxX: 6.5, minZ: -5.8, maxZ: -2.4 });

  // Gift stack around tree
  const giftsSpec: Array<[number, number, number, number, string, string]> = [
    [3.4, -2.7, 0.9, 0.65, '#a82a34', '#edd184'],
    [4.4, -2.3, 0.7, 0.55, '#255641', '#f2e8d4'],
    [5.8, -2.5, 0.85, 0.75, '#3b5888', '#e6c26e'],
    [-3.6, -4.4, 0.8, 0.62, '#b87f2e', '#9c2832'],
  ];
  for (const [gx, gz, gw, gh, bc, rc] of giftsSpec) {
    const gb = new THREE.Mesh(
      new THREE.BoxGeometry(gw, gh, gw),
      new THREE.MeshStandardMaterial({ color: bc, roughness: 0.48 })
    );
    gb.position.set(gx, gh / 2, gz);
    gb.castShadow = true;
    scene.add(gb);
    const rb = new THREE.Mesh(
      new THREE.BoxGeometry(gw + 0.03, gh + 0.03, 0.14),
      new THREE.MeshStandardMaterial({ color: rc, metalness: 0.4, roughness: 0.3 })
    );
    rb.position.set(gx, gh / 2, gz);
    scene.add(rb);
  }

  // Velvet Wingback Armchair & Cocoa Side Table
  const chair = new THREE.Group();
  chair.position.set(-4.1, 0, -2.6);
  chair.rotation.y = 0.55;
  const velvet = new THREE.MeshStandardMaterial({ color: '#7e2028', roughness: 0.82 });
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.52, 1.2), velvet);
  cSeat.position.y = 0.4;
  cSeat.castShadow = true;
  chair.add(cSeat);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.28, 0.3), velvet);
  cBack.position.set(0, 1.05, -0.45);
  chair.add(cBack);
  for (const ax of [-0.62, 0.62]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 1.18), velvet);
    arm.position.set(ax, 0.6, 0);
    chair.add(arm);
  }
  scene.add(chair);
  colliders.push({ minX: -5.0, maxX: -3.2, minZ: -3.5, maxZ: -1.7 });

  const table = new THREE.Group();
  table.position.set(-2.35, 0, -3.15);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.09, 18), beamMat);
  top.position.y = 0.72;
  table.add(top);
  const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.72, 12), beamMat);
  tLeg.position.y = 0.36;
  table.add(tLeg);
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.16, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: '#f3ede0', roughness: 0.3 })
  );
  plate.position.set(0.16, 0.78, 0.06);
  table.add(plate);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: '#b52b34', roughness: 0.35 })
  );
  mug.position.set(-0.18, 0.85, -0.02);
  table.add(mug);
  scene.add(table);

  // ---- COMPLETELY REDESIGNED EXPRESSIVE SANTA CLAUS (starts peeking behind tree!) ----
  const santa = new THREE.Group();
  const santaStart = new THREE.Vector3(4.5, 0, -4.45);
  const santaTarget = new THREE.Vector3(0, 0, -3.25);
  const santaPos = santaStart.clone();
  santa.position.copy(santaStart);

  const velvetRed = new THREE.MeshStandardMaterial({ color: '#a81c26', roughness: 0.74 });
  const plushWhite = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.96 });
  const warmSkin = new THREE.MeshStandardMaterial({ color: '#f1c6a8', roughness: 0.62 });
  const leatherDark = new THREE.MeshStandardMaterial({ color: '#221a16', roughness: 0.42 });
  const brassGold = new THREE.MeshStandardMaterial({ color: '#e5bf62', roughness: 0.22, metalness: 0.85 });

  // Grounded boots with fluffy white cuffs
  for (const bx of [-0.26, 0.26]) {
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), leatherDark);
    bootSole.position.set(bx, 0.11, 0.08);
    bootSole.castShadow = true;
    santa.add(bootSole);
    const bootShin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.36, 12), leatherDark);
    bootShin.position.set(bx, 0.38, 0.0);
    santa.add(bootShin);
    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.155, 0.46, 12), velvetRed);
    trouser.position.set(bx, 0.7, 0);
    santa.add(trouser);
  }

  // Tailored long crimson velvet coat skirt + hem fur trim
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.72, 18), velvetRed);
  coatSkirt.position.y = 0.92;
  coatSkirt.castShadow = true;
  santa.add(coatSkirt);
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.095, 10, 24), plushWhite);
  hemFur.rotation.x = Math.PI / 2;
  hemFur.position.y = 0.58;
  santa.add(hemFur);

  // Broad warm rounded torso + vertical white coat placket
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), velvetRed);
  torso.scale.set(1.06, 1.18, 0.94);
  torso.position.y = 1.44;
  torso.castShadow = true;
  santa.add(torso);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, 0.12), plushWhite);
  placket.position.set(0, 1.25, 0.49);
  santa.add(placket);

  // Wide leather belt + gleaming beveled brass buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.068, 10, 24), leatherDark);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.05, 0.94, 1);
  belt.position.y = 1.22;
  santa.add(belt);
  const buckleOuter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), brassGold);
  buckleOuter.position.set(0, 1.22, 0.55);
  santa.add(buckleOuter);
  const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.09), leatherDark);
  buckleInner.position.set(0, 1.22, 0.555);
  santa.add(buckleInner);

  // Plush white shoulder collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.1, 10, 20), plushWhite);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.94;
  santa.add(collar);

  // Natural connected arms (shoulder spheres -> upper arm -> white cuff -> rounded mitten & thumb!)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.5, 1.78, 0.04);
  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), velvetRed);
  leftArmPivot.add(lShoulder);
  const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.42, 8, 12), velvetRed);
  lUpper.position.set(-0.04, -0.28, 0.08);
  lUpper.rotation.z = -0.14;
  lUpper.rotation.x = -0.28;
  leftArmPivot.add(lUpper);
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.048, 8, 16), plushWhite);
  lCuff.position.set(-0.08, -0.52, 0.16);
  lCuff.rotation.x = Math.PI / 2 - 0.25;
  leftArmPivot.add(lCuff);
  const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), plushWhite);
  lMitten.position.set(-0.09, -0.62, 0.2);
  leftArmPivot.add(lMitten);
  santa.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.5, 1.78, 0.04);
  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), velvetRed);
  rightArmPivot.add(rShoulder);
  // Arm built pointing DOWN in local space so rotating pivot Z/X moves wrist, cuff & mitten TOGETHER!
  const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.44, 8, 12), velvetRed);
  rUpper.position.set(0, -0.28, 0);
  rightArmPivot.add(rUpper);
  const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.048, 8, 16), plushWhite);
  rCuff.position.set(0, -0.54, 0);
  rCuff.rotation.x = Math.PI / 2;
  rightArmPivot.add(rCuff);
  const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), plushWhite);
  rMitten.position.set(0, -0.64, 0);
  rightArmPivot.add(rMitten);
  const rThumb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), plushWhite);
  rThumb.position.set(-0.09, -0.61, 0.06);
  rightArmPivot.add(rThumb);
  // Default warm raised greeting angle!
  rightArmPivot.rotation.z = 2.15;
  rightArmPivot.rotation.x = -0.35;
  santa.add(rightArmPivot);

  // Sculpted expressive head
  const head = new THREE.Group();
  head.position.set(0, 2.26, 0.02);
  santa.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), warmSkin);
  face.castShadow = true;
  head.add(face);

  // Rosy joyful cheeks
  const cheekMat = new THREE.MeshStandardMaterial({ color: '#e6958a', roughness: 0.78 });
  for (const sx of [-0.16, 0.16]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), cheekMat);
    cheek.scale.set(1, 0.7, 0.5);
    cheek.position.set(sx, -0.04, 0.265);
    head.add(cheek);
  }

  // Friendly round nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ea9e88', roughness: 0.55 })
  );
  nose.position.set(0, -0.01, 0.315);
  head.add(nose);

  // Twinkling warm eyes + bushy white eyebrows + gold spectacles
  for (const sx of [-0.105, 0.105]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.2 })
    );
    eye.position.set(sx, 0.06, 0.28);
    head.add(eye);
    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.01, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    catchlight.position.set(sx + 0.01, 0.072, 0.308);
    head.add(catchlight);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.065, 6, 8), plushWhite);
    brow.rotation.z = Math.PI / 2 - sx * 1.4;
    brow.position.set(sx, 0.135, 0.275);
    head.add(brow);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 16), brassGold);
    rim.position.set(sx, 0.055, 0.3);
    head.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.014), brassGold);
  bridge.position.set(0, 0.055, 0.308);
  head.add(bridge);

  // Sculpted multi-puff flowing white beard & curled mustache!
  const beardPuffs: Array<[number, number, number, number]> = [
    [0, -0.25, 0.22, 0.22],
    [-0.17, -0.18, 0.2, 0.17],
    [0.17, -0.18, 0.2, 0.17],
    [-0.11, -0.34, 0.17, 0.15],
    [0.11, -0.34, 0.17, 0.15],
    [0, -0.44, 0.14, 0.16],
    [-0.26, -0.06, 0.14, 0.13],
    [0.26, -0.06, 0.14, 0.13],
  ];
  for (const [bx, by, bz, br] of beardPuffs) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 12), plushWhite);
    p.position.set(bx, by, bz);
    head.add(p);
  }
  // Curved jolly mustache
  for (const sx of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 10), plushWhite);
    st.position.set(sx * 0.095, -0.095, 0.295);
    st.rotation.z = sx * 1.15;
    head.add(st);
  }

  // Tilted plush Santa velvet hat + bouncing pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.088, 10, 22), plushWhite);
  hatBrim.rotation.x = Math.PI / 2 - 0.12;
  hatBrim.position.set(0, 0.21, -0.01);
  head.add(hatBrim);
  const hatBase = new THREE.Mesh(new THREE.ConeGeometry(0.285, 0.62, 14), velvetRed);
  hatBase.position.set(-0.08, 0.48, -0.06);
  hatBase.rotation.z = 0.34;
  hatBase.rotation.x = -0.18;
  head.add(hatBase);
  const pomPivot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), plushWhite);
  pomPivot.position.set(-0.26, 0.72, -0.14);
  head.add(pomPivot);

  scene.add(santa);
  colliders.push({ minX: -0.95, maxX: 0.95, minZ: -4.15, maxZ: -2.55 });

  // ---- Glowing Golden Interactive Gift Box (HIDDEN until Santa casts magic!) ----
  const giftGroup = new THREE.Group();
  const giftPos = new THREE.Vector3(0.0, 0.0, -1.65);
  giftGroup.position.copy(giftPos);
  giftGroup.visible = false;
  giftGroup.scale.setScalar(0.001);

  const magicSparkles: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; age: number }> = [];
  const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffe182', transparent: true, opacity: 1 });
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat.clone());
    sp.visible = false;
    scene.add(sp);
    const ang = (i / 24) * Math.PI * 2;
    magicSparkles.push({
      mesh: sp,
      vel: new THREE.Vector3(Math.cos(ang) * (1.2 + Math.random()), 1.4 + Math.random() * 1.8, Math.sin(ang) * (1.2 + Math.random())),
      age: 99,
    });
  }

  const gBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.64, 0.84),
    new THREE.MeshStandardMaterial({ color: '#9c1e28', roughness: 0.32 })
  );
  gBox.position.y = 0.32;
  gBox.castShadow = true;
  giftGroup.add(gBox);
  const gLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.16, 0.9),
    new THREE.MeshStandardMaterial({ color: '#b42530', roughness: 0.3 })
  );
  gLid.position.y = 0.66;
  giftGroup.add(gLid);

  const ribMat = new THREE.MeshStandardMaterial({
    color: '#f2d47c',
    emissive: '#b5842a',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.65,
  });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.75, 0.14), ribMat);
  r1.position.y = 0.375;
  giftGroup.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.92), ribMat);
  r2.position.y = 0.375;
  giftGroup.add(r2);
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.17, 0.042, 30, 8), ribMat);
  bow.position.y = 0.82;
  bow.rotation.x = Math.PI / 2;
  giftGroup.add(bow);

  const giftHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.82, 28),
    new THREE.MeshBasicMaterial({ color: '#ffd584', transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  giftHalo.rotation.x = -Math.PI / 2;
  giftHalo.position.y = 0.03;
  giftGroup.add(giftHalo);
  scene.add(giftGroup);

  // ---- Warm Spacious Lighting ----
  scene.add(new THREE.HemisphereLight('#ffe9ca', '#4f3124', 1.0));

  const fireLight = new THREE.PointLight('#ff9c42', 3.8, 18, 1.35);
  fireLight.position.set(0, 1.3, -halfD + 1.9);
  fireLight.castShadow = true;
  fireLight.shadow.mapSize.set(1024, 1024);
  scene.add(fireLight);

  const centerChandelier = new THREE.PointLight('#ffe0b0', 2.6, 22, 1.35);
  centerChandelier.position.set(0, 4.3, 0.2);
  scene.add(centerChandelier);

  const santaSpot = new THREE.PointLight('#ffdca6', 1.85, 11, 1.45);
  santaSpot.position.set(0.3, 3.1, -1.6);
  scene.add(santaSpot);

  const winCool = new THREE.DirectionalLight('#8ab2ed', 0.6);
  winCool.position.set(-10, 5, -1);
  scene.add(winCool);

  const treeGlow = new THREE.PointLight('#ffcf86', 2.0, 13, 1.5);
  treeGlow.position.set(4.1, 2.8, -3.2);
  scene.add(treeGlow);

  // ---- Entrance Choreography State (waits until player walks forward!) ----
  let seqTime = -1;
  let greeted = false;
  let revealed = false;
  let giftScale = 0.001;
  let onGreetingCb: (() => void) | null = null;
  let onMagicCb: (() => void) | null = null;

  const prepareForEntry = () => {
    seqTime = -1;
    greeted = false;
    revealed = false;
    giftScale = 0.001;
    giftGroup.visible = false;
    giftGroup.scale.setScalar(0.001);
    santa.position.copy(santaStart);
    santa.rotation.y = -0.85;
  };

  const triggerEntranceSequence = (onGreeting: () => void, onMagicReveal: () => void) => {
    if (seqTime >= 0) return;
    seqTime = 0;
    onGreetingCb = onGreeting;
    onMagicCb = onMagicReveal;
  };

  return {
    scene,
    colliders,
    santaPos,
    giftPos,
    spawnPos: { x: 0, z: 4.85, rotY: Math.PI },
    isSequenceStarted: () => seqTime >= 0,
    isGiftReady: () => revealed,
    prepareForEntry,
    triggerEntranceSequence,
    update: (time: number, dt = 0.016) => {
      fireLight.intensity = 3.55 + Math.sin(time * 7.5) * 0.28 + Math.sin(time * 13.2) * 0.12;
      flames.forEach((f, i) => {
        f.scale.y = 0.88 + Math.sin(time * 8 + i * 1.7) * 0.18;
        f.rotation.y = time * 0.8 + i;
      });
      fairyBulbs.forEach((m, i) => {
        m.emissiveIntensity = 1.2 + 0.45 * Math.sin(time * 1.8 + i * 0.7);
      });

      // Choreography: behind tree -> walks warmly to center -> greets -> casts magic -> gift appears!
      if (seqTime >= 0) {
        seqTime += dt;
        if (seqTime < 2.2) {
          // Walk smoothly from behind tree to center fireplace!
          const p = Math.min(1, Math.max(0, (seqTime - 0.35) / 1.85));
          const ease = p * p * (3 - 2 * p);
          santa.position.lerpVectors(santaStart, santaTarget, ease);
          santa.position.y = Math.abs(Math.sin(seqTime * 8.5)) * 0.045 * (1 - p);
          santa.rotation.y = THREE.MathUtils.lerp(-0.95, 0, ease);
        } else {
          santa.position.copy(santaTarget);
          santa.position.y = Math.sin(time * 1.8) * 0.025;
          santa.rotation.y = 0;
          if (!greeted) {
            greeted = true;
            onGreetingCb?.();
          }
          if (seqTime >= 3.8 && !revealed) {
            revealed = true;
            giftGroup.visible = true;
            magicSparkles.forEach((s) => {
              s.mesh.visible = true;
              s.mesh.position.set(giftPos.x, 0.5, giftPos.z);
              s.age = 0;
            });
            onMagicCb?.();
          }
        }
      }

      if (revealed && giftScale < 1) {
        giftScale = Math.min(1, giftScale + dt * 2.8);
        const bounce = giftScale < 1 ? Math.sin(giftScale * Math.PI * 0.5) * 1.08 : 1;
        giftGroup.scale.setScalar(Math.min(1.06, bounce));
      } else if (revealed) {
        giftGroup.scale.setScalar(1);
      }

      for (const s of magicSparkles) {
        if (s.age < 1.35) {
          s.age += dt;
          s.mesh.position.addScaledVector(s.vel, dt);
          s.mesh.rotation.y += dt * 4;
          (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s.age / 1.35);
          if (s.age >= 1.35) s.mesh.visible = false;
        }
      }

      santaPos.copy(santa.position);
      // Warm smooth right-arm wave!
      const isCasting = seqTime >= 3.2 && seqTime < 4.2;
      rightArmPivot.rotation.z = isCasting ? 2.65 + Math.sin(time * 12) * 0.18 : 2.15 + Math.sin(time * 3.2) * 0.22;
      pomPivot.position.y = 0.72 + Math.sin(time * 2.2) * 0.02;
      giftGroup.position.y = Math.sin(time * 2.0) * 0.025;
      giftHalo.scale.setScalar(1 + Math.sin(time * 2.8) * 0.08);
    },
  };
}
