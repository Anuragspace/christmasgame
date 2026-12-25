import * as THREE from 'three';
import { disposeObject3D } from '../utils/dispose';
import { CircleCollider, ColliderBox, GenderChoice, WORLD_HALF_EXTENT } from '../world/worldData';

export interface PlayerController {
  root: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  isMoving: boolean;
  isJogging: boolean;
  isRiding: boolean;
  steerAngle: number;
  currentSpeed: number;
  setGender: (gender: GenderChoice) => void;
  setRiding: (riding: boolean) => void;
  teleport: (x: number, z: number, rotY: number) => void;
  triggerKnock: () => void;
  update: (
    dt: number,
    moveInput: { forward: number; right: number; jog: boolean },
    cameraYaw: number,
    colliders: ColliderBox[],
    circleColliders?: CircleCollider[],
    bounds?: { minX: number; maxX: number; minZ: number; maxZ: number },
    getGroundY?: (x: number, z: number) => number
  ) => void;
}

interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
}

function buildExpressiveFace(
  head: THREE.Group,
  skinMat: THREE.MeshStandardMaterial,
  hairMat: THREE.MeshStandardMaterial,
  isGirl: boolean
) {
  // Smooth sculpted head slightly taller/oval for a warm storybook look
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.225, 24, 20), skinMat);
  face.scale.set(0.96, 1.03, 0.94);
  face.castShadow = true;
  head.add(face);

  // Cute tiny ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    ear.scale.set(0.6, 1.0, 0.65);
    ear.position.set(sx * 0.21, -0.01, 0.0);
    head.add(ear);
  }

  // Expressive eyes cleanly in front of skin surface (z ≈ 0.195..0.215 — zero clipping!)
  const irisColor = isGirl ? '#35221a' : '#262328';
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#fbf9f5', roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.18 });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: isGirl ? '#4a2c20' : '#2b201b', roughness: 0.7 });

  for (const sx of [-1, 1]) {
    const ex = sx * 0.082;
    const ey = 0.015;
    const ez = 0.185;

    // Soft sclera oval
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.042 : 0.036, 12, 10), eyeWhiteMat);
    sclera.scale.set(0.92, 1.06, 0.45);
    sclera.position.set(ex, ey, ez);
    head.add(sclera);

    // Warm dark iris
    const iris = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.03 : 0.026, 12, 10), irisMat);
    iris.scale.set(0.95, 1.08, 0.45);
    iris.position.set(ex, ey, ez + 0.014);
    head.add(iris);

    // Bright sparkling catchlight dot
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), catchMat);
    spark.position.set(ex + sx * 0.008, ey + 0.012, ez + 0.028);
    head.add(spark);

    // Upper eyelash arc (adds delicate charm for the girl!)
    if (isGirl) {
      const lash = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.0085, 6, 12, Math.PI * 0.85),
        browMat
      );
      lash.position.set(ex, ey + 0.016, ez + 0.012);
      lash.rotation.z = Math.PI * 0.08;
      head.add(lash);
    }

    // Soft expressive eyebrows
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.048, 6, 8), browMat);
    brow.rotation.z = Math.PI / 2 - sx * 0.12;
    brow.position.set(ex, ey + (isGirl ? 0.068 : 0.062), ez + 0.005);
    head.add(brow);
  }

  // Cute small button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinMat);
  nose.scale.set(1.0, 0.85, 1.15);
  nose.position.set(0, -0.028, 0.214);
  head.add(nose);

  // Soft warm rosy cheek blush
  const blushMat = new THREE.MeshStandardMaterial({
    color: isGirl ? '#eb9ca4' : '#e09d92',
    roughness: 0.9,
    transparent: true,
    opacity: isGirl ? 0.72 : 0.45,
  });
  for (const sx of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), blushMat);
    blush.scale.set(1.2, 0.62, 0.28);
    blush.position.set(sx * 0.125, -0.038, 0.172);
    head.add(blush);
  }

  // Sweet gentle smiling mouth arc
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.007, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: isGirl ? '#be5d68' : '#8c4c48', roughness: 0.55 })
  );
  smile.position.set(0, -0.068, 0.194);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Hair cap placeholder unused warning prevention handled by caller using hairMat
  void hairMat;
}

function buildGirlModel(): CharacterRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Stylish Winter Lavender-Plum & Cream Chic Palette (completely distinct from Santa's red!)
  const coatMat = new THREE.MeshStandardMaterial({ color: '#7a639c', roughness: 0.72 }); // Dusty royal lavender
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#2b3550', roughness: 0.78 }); // Deep midnight navy
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f3e8d6', roughness: 0.85 }); // Warm ivory knit
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#d88392', roughness: 0.82 }); // Dusty rose cashmere
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6c26e', roughness: 0.25, metalness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f2cab0', roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#4c2f22', roughness: 0.56 }); // Glossy chestnut
  const bootMat = new THREE.MeshStandardMaterial({ color: '#583b2d', roughness: 0.58 }); // Warm cocoa boots
  const tightsMat = new THREE.MeshStandardMaterial({ color: '#282d3a', roughness: 0.88 });

  // Graceful Legs + Cozy Cocoa Boots
  const makeLeg = (sx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx * 0.115, 0.7, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 8, 10), tightsMat);
    leg.position.y = -0.26;
    leg.castShadow = true;
    legPivot.add(leg);
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.28, 12), bootMat);
    bootShaft.position.y = -0.49;
    bootShaft.castShadow = true;
    legPivot.add(bootShaft);
    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.024, 8, 16), creamMat);
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.35;
    legPivot.add(bootCuff);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.12, 0.24), bootMat);
    bootFoot.position.set(0, -0.63, 0.042);
    bootFoot.castShadow = true;
    legPivot.add(bootFoot);
    body.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Stylish pleated midnight-navy dress skirt peeking beneath the tailored coat
  const dressSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.36, 18), skirtMat);
  dressSkirt.position.y = 0.72;
  dressSkirt.castShadow = true;
  body.add(dressSkirt);

  // Tailored A-line lavender wool peacoat
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.32, 0.44, 18), coatMat);
  coatSkirt.position.y = 0.94;
  coatSkirt.castShadow = true;
  body.add(coatSkirt);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.36, 10, 14), coatMat);
  torso.position.y = 1.24;
  torso.scale.set(1.04, 1.0, 0.84);
  torso.castShadow = true;
  body.add(torso);

  // Belted waist with brushed-gold buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.024, 8, 20), skirtMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.05, 0.85, 1);
  belt.position.y = 1.06;
  body.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), goldMat);
  buckle.position.set(0, 1.06, 0.175);
  body.add(buckle);

  // Double-breasted brushed-gold coat buttons
  for (const bx of [-0.055, 0.055]) {
    for (const by of [1.18, 1.31]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
      btn.position.set(bx, by, 0.165);
      body.add(btn);
    }
  }

  // Softly wrapped dusty-rose cashmere scarf (hugs neck cleanly — no stiff plank sticking out!)
  const scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.052, 10, 20), scarfMat);
  scarfWrap.rotation.x = Math.PI / 2;
  scarfWrap.position.y = 1.46;
  body.add(scarfWrap);
  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), scarfMat);
  scarfKnot.position.set(0.08, 1.42, 0.155);
  body.add(scarfKnot);
  const scarfDrape = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.2, 8, 10), scarfMat);
  scarfDrape.position.set(0.09, 1.26, 0.17);
  scarfDrape.rotation.z = -0.16;
  body.add(scarfDrape);

  // Slender tailored sleeves + cream knit cuffs + soft rose mittens
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.255, 1.37, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), coatMat);
    pivot.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.31, 8, 10), coatMat);
    arm.position.y = -0.21;
    arm.castShadow = true;
    pivot.add(arm);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 8, 14), creamMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.37;
    pivot.add(cuff);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), creamMat);
    mitten.position.y = -0.44;
    pivot.add(mitten);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // ---- Pretty Head, Expressive Face & Full Wavy Chestnut Hairstyle ----
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  body.add(head);

  buildExpressiveFace(head, skinMat, hairMat, true);

  // Smooth sculpted crown hair cap strictly above forehead so BOTH eyes & brows stay crystal clear!
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat
  );
  crown.rotation.x = -0.36;
  crown.position.set(0, 0.055, -0.048);
  crown.castShadow = true;
  head.add(crown);

  // Delicate high side-swept bangs framing upper forehead (never crossing eyes or brows!)
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
  bangL.scale.set(1.2, 0.42, 0.56);
  bangL.position.set(-0.072, 0.195, 0.105);
  bangL.rotation.z = 0.28;
  head.add(bangL);
  const bangR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), hairMat);
  bangR.scale.set(1.06, 0.4, 0.54);
  bangR.position.set(0.088, 0.19, 0.1);
  bangR.rotation.z = -0.32;
  head.add(bangR);

  // Flowing layered long chestnut hair down the back (looks lovely from 3rd-person camera!)
  const backHairMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.28, 10, 16), hairMat);
  backHairMain.scale.set(1.06, 1.0, 0.72);
  backHairMain.position.set(0, -0.08, -0.105);
  backHairMain.castShadow = true;
  head.add(backHairMain);

  // Soft wavy lower curl tips
  for (const cx of [-0.12, 0, 0.12]) {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
    curl.position.set(cx, -0.24, -0.115);
    head.add(curl);
  }

  // Face-framing side hair locks
  for (const sx of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.24, 8, 10), hairMat);
    lock.position.set(sx * 0.185, -0.06, 0.05);
    lock.rotation.z = sx * 0.08;
    head.add(lock);
  }

  // Chic plush winter earmuffs (shows off her hair beautifully + subtle festive rose bow!)
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.022, 8, 24, Math.PI),
    scarfMat
  );
  band.position.set(0, 0.04, 0.0);
  head.add(band);
  for (const sx of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), creamMat);
    pad.scale.set(0.68, 1.0, 1.0);
    pad.position.set(sx * 0.245, 0.015, 0.01);
    head.add(pad);
  }
  // Tiny dainty bow on the headband side
  const bowC = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), goldMat);
  bowC.position.set(0.145, 0.215, 0.06);
  head.add(bowC);
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), scarfMat);
    wing.scale.set(1.2, 0.68, 0.55);
    wing.position.set(0.145 + sx * 0.032, 0.215, 0.06);
    head.add(wing);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, body, head };
}

function buildBoyModel(): CharacterRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Refined Slate-Teal & Camel Winter Parka Palette
  const coatMat = new THREE.MeshStandardMaterial({ color: '#245863', roughness: 0.72 });
  const camelMat = new THREE.MeshStandardMaterial({ color: '#d4a66c', roughness: 0.85 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#c85c3a', roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#ecc2a2', roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#2c201b', roughness: 0.64 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#493123', roughness: 0.58 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: '#d9cfc0', roughness: 0.88 });

  const makeLeg = (sx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx * 0.125, 0.74, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.42, 8, 12), pantsMat);
    leg.position.y = -0.29;
    leg.castShadow = true;
    legPivot.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.15, 0.275), bootMat);
    boot.position.set(0, -0.635, 0.046);
    boot.castShadow = true;
    legPivot.add(boot);
    body.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Seamless pelvis / hip bridge so legs connect naturally into the winter parka!
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.228, 0.22, 16), pantsMat);
  hips.position.y = 0.78;
  hips.scale.set(1.04, 1.0, 0.84);
  hips.castShadow = true;
  body.add(hips);

  // Tailored parka lower coat hem overlapping the hips seamlessly
  const parkaHem = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.258, 0.34, 18), coatMat);
  parkaHem.position.y = 0.9;
  parkaHem.scale.set(1.05, 1.0, 0.86);
  parkaHem.castShadow = true;
  body.add(parkaHem);

  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.022, 8, 22), camelMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.scale.set(1.05, 0.86, 1);
  hemTrim.position.y = 0.74;
  body.add(hemTrim);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.228, 0.42, 10, 14), coatMat);
  torso.position.y = 1.15;
  torso.scale.set(1.04, 1.0, 0.84);
  torso.castShadow = true;
  body.add(torso);

  // Subtle camel fleece zipper trim along parka front
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.05), camelMat);
  placket.position.set(0, 1.12, 0.195);
  body.add(placket);

  // Neatly draped amber-terracotta scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.05, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  body.add(scarf);
  const drape = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.2, 8, 10), scarfMat);
  drape.position.set(0.09, 1.24, 0.195);
  drape.rotation.z = -0.14;
  body.add(drape);

  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.275, 1.35, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), coatMat);
    pivot.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 10), coatMat);
    arm.position.y = -0.22;
    arm.castShadow = true;
    pivot.add(arm);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.02, 8, 14), camelMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.39;
    pivot.add(cuff);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), scarfMat);
    mitten.position.y = -0.45;
    pivot.add(mitten);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const head = new THREE.Group();
  head.position.set(0, 1.7, 0);
  body.add(head);

  buildExpressiveFace(head, skinMat, hairMat, false);

  // Clean, cohesive layered hairstyle (no floating smudge!) peeking naturally below beanie cuff
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat
  );
  hairBase.rotation.x = -0.34;
  hairBase.position.set(0, 0.055, -0.042);
  head.add(hairBase);
  const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.16, 8, 12), hairMat);
  backHair.scale.set(1.04, 1.0, 0.72);
  backHair.position.set(0, 0.0, -0.108);
  head.add(backHair);

  // Subtle sideburns framing both temples snugly below the beanie cuff
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 6, 8), hairMat);
    side.position.set(sx * 0.195, 0.055, 0.035);
    side.rotation.z = sx * 0.1;
    head.add(side);
  }

  // Smooth continuous front hairline band tucked neatly under beanie cuff (zero floating oval!)
  const fringe = new THREE.Mesh(
    new THREE.TorusGeometry(0.188, 0.032, 8, 20, Math.PI * 0.72),
    hairMat
  );
  fringe.rotation.x = Math.PI / 2 - 0.16;
  fringe.rotation.z = Math.PI * 0.14;
  fringe.position.set(0, 0.145, -0.002);
  head.add(fringe);

  // Sleek cream-and-teal cuffed beanie snug right above hairline
  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    beanieMat
  );
  beanie.rotation.x = -0.38;
  beanie.position.set(0, 0.088, -0.044);
  head.add(beanie);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.038, 10, 24), coatMat);
  cuff.rotation.x = Math.PI / 2 - 0.36;
  cuff.position.set(0, 0.155, -0.025);
  head.add(cuff);

  return { group, leftLeg, rightLeg, leftArm, rightArm, body, head };
}

function buildCharacterModel(gender: GenderChoice): CharacterRig {
  return gender === 'girl' ? buildGirlModel() : buildBoyModel();
}

function resolveCollisions(pos: THREE.Vector3, radius: number, colliders: ColliderBox[]) {
  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const toLeft = pos.x - box.minX;
        const toRight = box.maxX - pos.x;
        const toTop = pos.z - box.minZ;
        const toBottom = box.maxZ - pos.z;
        const m = Math.min(toLeft, toRight, toTop, toBottom);
        if (m === toLeft) pos.x = box.minX - radius;
        else if (m === toRight) pos.x = box.maxX + radius;
        else if (m === toTop) pos.z = box.minZ - radius;
        else pos.z = box.maxZ + radius;
      }
    }
  }
}

function resolveCircleCollisions(pos: THREE.Vector3, radius: number, circles: CircleCollider[]) {
  for (const c of circles) {
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minDist = radius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = minDist - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        pos.z += minDist;
      }
    }
  }
}

export function createPlayerController(initialGender: GenderChoice): PlayerController {
  const root = new THREE.Group();
  let rig = buildCharacterModel(initialGender);
  root.add(rig.group);

  let walkPhase = 0;
  let knockTimer = 0;
  let yaw = Math.PI;
  let isMoving = false;
  let isJogging = false;
  let isRiding = false;
  let steerAngle = 0;
  let currentSpeed = 0;

  const setGender = (gender: GenderChoice) => {
    root.remove(rig.group);
    disposeObject3D(rig.group);
    rig = buildCharacterModel(gender);
    root.add(rig.group);
  };

  const setRiding = (riding: boolean) => {
    isRiding = riding;
  };

  const teleport = (x: number, z: number, rotY: number) => {
    root.position.set(x, 0, z);
    yaw = rotY;
    root.rotation.y = rotY;
  };

  const triggerKnock = () => {
    knockTimer = 0.65;
  };

  const update = (
    dt: number,
    moveInput: { forward: number; right: number; jog: boolean },
    cameraYaw: number,
    colliders: ColliderBox[],
    circleColliders: CircleCollider[] = [],
    bounds = {
      minX: -WORLD_HALF_EXTENT + 0.5,
      maxX: WORLD_HALF_EXTENT - 0.5,
      minZ: -WORLD_HALF_EXTENT + 0.5,
      maxZ: WORLD_HALF_EXTENT - 0.5,
    },
    getGroundY?: (x: number, z: number) => number
  ) => {
    const sinY = Math.sin(cameraYaw);
    const cosY = Math.cos(cameraYaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    let moveX = fwdX * moveInput.forward + rightX * moveInput.right;
    let moveZ = fwdZ * moveInput.forward + rightZ * moveInput.right;
    const mag = Math.hypot(moveX, moveZ);

    isMoving = mag > 0.05;
    isJogging = isMoving && moveInput.jog;
    steerAngle = 0;
    currentSpeed = 0;

    if (isMoving) {
      moveX /= mag;
      moveZ /= mag;
      const speed = isRiding ? (isJogging ? 7.6 : 5.7) : isJogging ? 6.8 : 4.35;
      currentSpeed = speed;
      root.position.x += moveX * speed * dt;
      root.position.z += moveZ * speed * dt;

      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steerAngle = Math.max(-0.35, Math.min(0.35, diff * 1.1));
      yaw += diff * Math.min(1, dt * (isRiding ? 6.2 : 10.5));
      root.rotation.y = yaw;
    }

    root.position.x = Math.max(bounds.minX, Math.min(bounds.maxX, root.position.x));
    root.position.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, root.position.z));
    const colRadius = isRiding ? 0.62 : 0.44;
    resolveCollisions(root.position, colRadius, colliders);
    resolveCircleCollisions(root.position, colRadius, circleColliders);

    // Smoothly follow actual porch / step / plaza / sidewalk / road surface height (zero submerged legs!)
    const targetGroundY = getGroundY ? getGroundY(root.position.x, root.position.z) : isRiding ? 0.095 : 0.0;
    root.position.y += (targetGroundY - root.position.y) * Math.min(1, dt * 16);

    if (isRiding) {
      walkPhase += dt * (isMoving ? (isJogging ? 9.4 : 6.8) : 0);
      rig.body.position.y = 0.28;
      rig.body.position.z = -0.18;
      rig.body.rotation.x = 0.16;
      rig.body.rotation.z = -steerAngle * 0.14;
      rig.head.rotation.x = -0.22; // Keep face tilted nicely up toward camera while biking!
      rig.head.rotation.y = steerAngle * 0.36;
      rig.leftArm.rotation.x = -1.16;
      rig.rightArm.rotation.x = -1.16;
      rig.leftLeg.rotation.x = -0.62 + Math.sin(walkPhase) * 0.46;
      rig.rightLeg.rotation.x = -0.62 - Math.sin(walkPhase) * 0.46;
    } else if (isMoving) {
      const freq = isJogging ? 11.2 : 7.8;
      walkPhase += dt * freq;
      const amp = isJogging ? 0.62 : 0.44;
      rig.leftLeg.rotation.x = Math.sin(walkPhase) * amp;
      rig.rightLeg.rotation.x = -Math.sin(walkPhase) * amp;
      rig.leftArm.rotation.x = -Math.sin(walkPhase) * amp * 0.8;
      rig.rightArm.rotation.x = Math.sin(walkPhase) * amp * 0.8;
      rig.body.position.y = Math.abs(Math.sin(walkPhase)) * (isJogging ? 0.07 : 0.042);
      rig.body.position.z = 0;
      rig.body.rotation.x = isJogging ? 0.09 : 0.04;
      rig.body.rotation.z = 0;
      rig.head.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.head.rotation.y *= Math.max(0, 1 - dt * 10);
    } else {
      walkPhase += dt * 2.1;
      rig.leftLeg.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.rightLeg.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.leftArm.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.rightArm.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.body.position.y = Math.sin(walkPhase) * 0.015;
      rig.body.position.z = 0;
      rig.body.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.body.rotation.z *= Math.max(0, 1 - dt * 10);
      rig.head.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.head.rotation.y *= Math.max(0, 1 - dt * 10);
    }

    if (knockTimer > 0 && !isRiding) {
      knockTimer = Math.max(0, knockTimer - dt);
      rig.rightArm.rotation.x = -1.4 + Math.sin(knockTimer * 28) * 0.35;
    }
  };

  return {
    root,
    get position() {
      return root.position;
    },
    get yaw() {
      return yaw;
    },
    get isMoving() {
      return isMoving;
    },
    get isJogging() {
      return isJogging;
    },
    get isRiding() {
      return isRiding;
    },
    get steerAngle() {
      return steerAngle;
    },
    get currentSpeed() {
      return currentSpeed;
    },
    setGender,
    setRiding,
    teleport,
    triggerKnock,
    update,
  };
}
