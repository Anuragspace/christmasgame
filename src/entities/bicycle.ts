import * as THREE from 'three';

export interface BicycleEntity {
  group: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  isMounted: boolean;
  setSpin: (speed: number, dt: number, steerAngle: number) => void;
  placeAt: (x: number, z: number, yaw: number) => void;
}

export function createBicycleEntity(x: number, z: number, yaw: number): BicycleEntity {
  const group = new THREE.Group();
  // Lift cleanly above ground/road so tires kiss the surface without sinking!
  const GROUND_Y = 0.095;
  group.position.set(x, GROUND_Y, z);
  group.rotation.y = yaw;

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: '#b8323c',
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#d8e0eb',
    roughness: 0.22,
    metalness: 0.88,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#5c3824',
    roughness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#1b1f26',
    roughness: 0.88,
  });
  const basketMat = new THREE.MeshStandardMaterial({
    color: '#b88b58',
    roughness: 0.9,
  });

  const makeWheel = (wz: number) => {
    const wg = new THREE.Group();
    // Exact center = tire radius (0.33 + 0.042 = 0.372) so bottom rests flush at y = 0 in bike local space!
    wg.position.set(0, 0.374, wz);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.042, 10, 24), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.015, 8, 22), chromeMat);
    rim.rotation.y = Math.PI / 2;
    wg.add(rim);

    // Spokes
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 6), chromeMat);
      sp.rotation.x = (i / 6) * Math.PI;
      wg.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    return wg;
  };

  const rearWheel = makeWheel(-0.56);
  group.add(rearWheel);

  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0, 0.52);
  const frontWheel = makeWheel(0.04);
  frontFork.add(frontWheel);

  // Fork legs
  for (const sx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), frameMat);
    leg.position.set(sx, 0.65, 0.02);
    leg.rotation.x = -0.1;
    frontFork.add(leg);
  }
  const steerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 8), chromeMat);
  steerPost.position.set(0, 0.98, -0.02);
  frontFork.add(steerPost);

  // Curved handlebars + leather grips + brass bell
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.15, -0.04);
  frontFork.add(bar);
  for (const sx of [-0.31, 0.31]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), leatherMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 1.15, -0.04);
    frontFork.add(grip);
  }

  // Lush festive winter flower bouquet decorating the front woven basket!
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.3), basketMat);
  basket.position.set(0, 0.96, 0.19);
  basket.castShadow = true;
  frontFork.add(basket);

  // Evergreen foliage base inside basket
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#1f5a40', roughness: 0.85 });
  for (const [fx, fy, fz, fr] of [
    [-0.1, 1.09, 0.19, 0.08],
    [0.0, 1.11, 0.2, 0.09],
    [0.11, 1.09, 0.19, 0.075],
    [-0.04, 1.08, 0.26, 0.068],
    [0.07, 1.08, 0.26, 0.065],
  ]) {
    const sprig = new THREE.Mesh(new THREE.SphereGeometry(fr, 8, 8), foliageMat);
    sprig.position.set(fx, fy, fz);
    frontFork.add(sprig);
  }

  // Winter flowers: crimson poinsettia, ivory roses, dusty-pink buds & golden berries!
  const flowerSpecs: Array<[number, number, number, string, number]> = [
    [0.0, 1.17, 0.21, '#d63644', 0.058], // Hero crimson poinsettia center
    [-0.11, 1.15, 0.23, '#f7eee0', 0.046], // Ivory winter rose
    [0.11, 1.15, 0.22, '#e68fa0', 0.044], // Blush rose
    [-0.05, 1.16, 0.27, '#f5c65c', 0.032], // Golden berry cluster
    [0.06, 1.16, 0.27, '#f7eee0', 0.036], // White blossom
    [0.0, 1.14, 0.13, '#e895a2', 0.038], // Rear pink bloom
    [0.14, 1.12, 0.25, '#f5c65c', 0.025], // Gold berry accent
  ];
  for (const [fx, fy, fz, col, r] of flowerSpecs) {
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(r, 9, 9),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: col === '#f5c65c' ? 0.35 : 0.12,
        roughness: 0.48,
      })
    );
    bloom.scale.set(1.15, 0.8, 1.15);
    bloom.position.set(fx, fy, fz);
    frontFork.add(bloom);
  }

  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10),
    new THREE.MeshStandardMaterial({
      color: '#ffefcc',
      emissive: '#ffcf7d',
      emissiveIntensity: 1.8,
    })
  );
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 0.82, 0.28);
  frontFork.add(headlamp);

  group.add(frontFork);

  // Main bicycle frame tubes
  const makeTube = (a: THREE.Vector3, b: THREE.Vector3, r = 0.024) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), frameMat);
    cyl.position.copy(a).addScaledVector(dir, 0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    cyl.castShadow = true;
    return cyl;
  };
  const bb = new THREE.Vector3(0, 0.34, -0.08);
  const seatTop = new THREE.Vector3(0, 0.86, -0.22);
  const headTop = new THREE.Vector3(0, 0.92, 0.48);
  const rearHub = new THREE.Vector3(0, 0.36, -0.56);
  group.add(makeTube(bb, seatTop));
  group.add(makeTube(bb, headTop));
  group.add(makeTube(seatTop, headTop, 0.021));
  group.add(makeTube(rearHub, bb, 0.018));
  group.add(makeTube(rearHub, seatTop, 0.018));

  // Vintage leather saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.29), leatherMat);
  saddle.position.set(0, 0.94, -0.24);
  saddle.castShadow = true;
  group.add(saddle);

  // Tail light
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#e04242', emissive: '#b52222', emissiveIntensity: 1.4 })
  );
  tail.position.set(0, 0.64, -0.68);
  group.add(tail);

  let currentYaw = yaw;
  let isMounted = false;

  return {
    group,
    get position() {
      return group.position;
    },
    get yaw() {
      return currentYaw;
    },
    get isMounted() {
      return isMounted;
    },
    set isMounted(v: boolean) {
      isMounted = v;
    },
    setSpin: (speed: number, dt: number, steerAngle: number) => {
      const wheelRot = (speed / 0.33) * dt;
      rearWheel.rotation.x += wheelRot;
      frontWheel.rotation.x += wheelRot;
      frontFork.rotation.y += (steerAngle - frontFork.rotation.y) * Math.min(1, dt * 10);
    },
    placeAt: (nx: number, nz: number, nyaw: number) => {
      group.position.set(nx, GROUND_Y, nz);
      currentYaw = nyaw;
      group.rotation.y = nyaw;
    },
  };
}
