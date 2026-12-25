import * as THREE from 'three';

export interface NeighborPalette {
  coat: string;
  scarf: string;
  hat: string;
  hair: string;
  skin: string;
}

export const NEIGHBOR_PALETTES: NeighborPalette[] = [
  { coat: '#3c6e58', scarf: '#d9a441', hat: '#b83c3e', hair: '#4a3222', skin: '#efc4a4' },
  { coat: '#8a5a3c', scarf: '#e5d4b2', hat: '#2c4f63', hair: '#2e221d', skin: '#d9a682' },
  { coat: '#4b5a82', scarf: '#d97254', hat: '#e6dcc8', hair: '#694028', skin: '#f2ccb0' },
  { coat: '#7e3f52', scarf: '#f0dfbe', hat: '#2f5d4c', hair: '#2d2320', skin: '#e8b996' },
  { coat: '#a67b3d', scarf: '#2d5866', hat: '#8c2d34', hair: '#4c3426', skin: '#e5b390' },
];

export interface NeighborActor {
  group: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArmPivot: THREE.Group;
  setWave: (active: boolean, time: number) => void;
  setWalk: (active: boolean, time: number, speed?: number) => void;
  setRide: (speed: number, time: number) => void;
  setIdle: (time: number) => void;
}

export function createNeighborActor(palette: NeighborPalette): NeighborActor {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const coatMat = new THREE.MeshStandardMaterial({ color: palette.coat, roughness: 0.78 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: palette.scarf, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: palette.hat, roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#2b313d', roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#3b281e', roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.7 });

  // Articulated hip pivots so walking & pedaling look completely natural!
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.115, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.4, 8, 10), pantsMat);
    leg.position.y = -0.28;
    leg.castShadow = true;
    pivot.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.125, 0.24), bootMat);
    boot.position.set(0, -0.62, 0.042);
    boot.castShadow = true;
    pivot.add(boot);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Seamless hips & coat hem connecting legs cleanly to torso
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.22, 0.22, 14), pantsMat);
  hips.position.y = 0.76;
  hips.scale.set(1.04, 1.0, 0.84);
  body.add(hips);
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.245, 0.32, 16), coatMat);
  coatHem.position.y = 0.88;
  coatHem.scale.set(1.04, 1.0, 0.86);
  coatHem.castShadow = true;
  body.add(coatHem);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.4, 8, 12), coatMat);
  torso.position.y = 1.12;
  torso.scale.set(1.04, 1.0, 0.84);
  torso.castShadow = true;
  body.add(torso);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.048, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.4;
  body.add(scarf);

  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.255, 1.32, 0.02);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), coatMat);
    pivot.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 8), coatMat);
    arm.position.set(0, -0.22, 0);
    arm.castShadow = true;
    pivot.add(arm);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), scarfMat);
    mitten.position.set(0, -0.42, 0);
    pivot.add(mitten);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Friendly Head with clean hairline & cozy knit hat
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  body.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
  face.castShadow = true;
  head.add(face);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1c1b20' });
  for (const sx of [-0.072, 0.072]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
    eye.position.set(sx, 0.02, 0.185);
    head.add(eye);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#8f4747' })
  );
  smile.position.set(0, -0.055, 0.185);
  smile.rotation.z = Math.PI;
  head.add(smile);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat
  );
  hair.rotation.x = -0.36;
  hair.position.set(0, 0.055, -0.042);
  head.add(hair);

  const hat = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    hatMat
  );
  hat.rotation.x = -0.4;
  hat.position.set(0, 0.082, -0.044);
  head.add(hat);

  return {
    group,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArmPivot,
    setWave: (active: boolean, time: number) => {
      body.rotation.x = 0;
      body.position.z = 0;
      body.position.y = Math.sin(time * 2.2) * 0.015;
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      leftArm.rotation.z = 0.08;
      if (active) {
        rightArmPivot.rotation.z = 2.22 + Math.sin(time * 8.5) * 0.3;
        rightArmPivot.rotation.x = -0.25;
      } else {
        rightArmPivot.rotation.z *= 0.86;
        rightArmPivot.rotation.x *= 0.86;
      }
    },
    setWalk: (active: boolean, time: number, speed = 2.3) => {
      if (!active) {
        leftLeg.rotation.x *= 0.82;
        rightLeg.rotation.x *= 0.82;
        leftArm.rotation.x *= 0.82;
        rightArmPivot.rotation.x *= 0.82;
        rightArmPivot.rotation.z *= 0.82;
        body.position.y = 0;
        body.rotation.x = 0;
        return;
      }
      const freq = 2.6 * speed; // Natural unhurried stride!
      const phase = time * freq;
      const amp = 0.48;
      leftLeg.rotation.x = Math.sin(phase) * amp;
      rightLeg.rotation.x = -Math.sin(phase) * amp;
      leftArm.rotation.x = -Math.sin(phase) * amp * 0.72;
      leftArm.rotation.z = 0.06;
      rightArmPivot.rotation.x = Math.sin(phase) * amp * 0.72;
      rightArmPivot.rotation.z = -0.06;
      body.position.y = Math.abs(Math.sin(phase)) * 0.042;
      body.position.z = 0;
      body.rotation.x = 0.045;
    },
    setRide: (speed: number, time: number) => {
      const phase = time * Math.max(0, speed * 1.45);
      body.position.y = 0.28;
      body.position.z = -0.18;
      body.rotation.x = 0.2;
      leftArm.rotation.x = -1.16;
      leftArm.rotation.z = 0;
      rightArmPivot.rotation.x = -1.16;
      rightArmPivot.rotation.z = 0;
      leftLeg.rotation.x = -0.62 + Math.sin(phase) * 0.46;
      rightLeg.rotation.x = -0.62 - Math.sin(phase) * 0.46;
    },
    setIdle: (time: number) => {
      body.position.y = Math.sin(time * 2.1) * 0.015;
      body.position.z = 0;
      body.rotation.x = 0;
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      rightArmPivot.rotation.x *= 0.85;
      rightArmPivot.rotation.z *= 0.85;
    },
  };
}
