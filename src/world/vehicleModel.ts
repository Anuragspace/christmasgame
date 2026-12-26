import * as THREE from 'three';
import { ParkedCarDef } from './worldData';

export interface CarRig {
  id: string;
  name: string;
  group: THREE.Group;
  chassisPivot: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelSpinMeshes: THREE.Object3D[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  colliderIndex: number;
  baseX: number;
  baseZ: number;
  baseRotY: number;
}

/**
 * Restored Retro European Compact Automobile (1960s-80s vintage meets semi-modern arcade style):
 * - Sculpted curved side-profile body (ExtrudeGeometry with bevels — zero rectangular block!)
 * - Integrated sloped cabin, A/B/C pillars, semi-transparent glass & visible furnished interior
 *   (front bucket seats, headrests, rear bench, dashboard, steering wheel, center console)
 * - Circular chrome-ringed headlights, slatted vintage grille, amber indicators, rounded bumpers
 * - 5-spoke metallic alloy rims inside rounded rubber tyres & dark wheel wells
 * - Preserves exact CarRig API for vehiclePhysics.ts steering, spin, roll, pitch & brake lights!
 */
export function makeRetroEuropeanCar(car: ParkedCarDef, colliderIndex: number): CarRig {
  const g = new THREE.Group();
  g.position.set(car.x, 0.095, car.z);
  g.rotation.y = car.rotY;

  const chassisPivot = new THREE.Group();
  g.add(chassisPivot);

  // Subtle stylized PBR materials
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: car.bodyColor,
    roughness: car.isYellowHero ? 0.24 : 0.3,
    metalness: 0.32,
    clearcoat: 0.88,
    clearcoatRoughness: 0.16,
  });
  const trimRoofMat = new THREE.MeshPhysicalMaterial({
    color: car.isYellowHero ? '#f7f1e3' : car.accentColor,
    roughness: 0.3,
    metalness: 0.22,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#dce3ed',
    roughness: 0.16,
    metalness: 0.92,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#1b1f29',
    roughness: 0.62,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9dbbd9',
    transparent: true,
    opacity: 0.44,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#1d2026',
    roughness: 0.88,
    metalness: 0.04,
  });
  const upholsteryMat = new THREE.MeshStandardMaterial({
    color: '#7c5338',
    roughness: 0.82,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    color: '#252126',
    roughness: 0.72,
  });
  const woodAccentMat = new THREE.MeshStandardMaterial({
    color: '#8e5530',
    roughness: 0.48,
  });

  // ---- 1) Sculpted Lower Body Shell (curved European beltline via beveled ExtrudeGeometry!) ----
  // Profile drawn in (z, y) side-view plane, then rotated so local +Z = FRONT!
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-1.92, 0.32); // rear bottom overhang
  lowerShape.quadraticCurveTo(-2.0, 0.36, -1.98, 0.56); // rounded rear tail
  lowerShape.quadraticCurveTo(-1.96, 0.82, -1.78, 0.9); // curved boot shoulder
  lowerShape.lineTo(0.84, 0.92); // smooth waist beltline
  lowerShape.quadraticCurveTo(1.12, 0.92, 1.56, 0.86); // gentle sloped bonnet
  lowerShape.quadraticCurveTo(1.94, 0.81, 1.98, 0.58); // rounded vintage nose
  lowerShape.quadraticCurveTo(2.0, 0.36, 1.88, 0.32); // lower nose apron
  lowerShape.lineTo(-1.92, 0.32);

  const bodyExtrudeW = 1.54;
  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: bodyExtrudeW,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 18,
  });
  // Map shape X -> +Z (front) and extrusion depth -> X centered at 0
  lowerGeo.translate(0, 0, -bodyExtrudeW / 2);
  lowerGeo.rotateY(-Math.PI / 2);
  lowerGeo.computeVertexNormals();
  const lowerMesh = new THREE.Mesh(lowerGeo, paintMat);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  chassisPivot.add(lowerMesh);

  // Subtle sculpted bonnet power-ridge center contour
  const bonnetRidge = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.055, 0.92),
    paintMat
  );
  bonnetRidge.position.set(0, 0.925, 1.32);
  bonnetRidge.rotation.x = 0.075;
  chassisPivot.add(bonnetRidge);

  // Dark inner chassis underpan + wheel wells so tyres sit snugly in clean arches
  const underpan = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 3.64), darkMetalMat);
  underpan.position.set(0, 0.31, 0);
  chassisPivot.add(underpan);

  const wheelPositions: Array<[number, number]> = [
    [-0.84, 1.2],
    [0.84, 1.2],
    [-0.84, -1.2],
    [0.84, -1.2],
  ];
  for (const [wx, wz] of wheelPositions) {
    // Flared vintage fender lip arch hugging each wheel!
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.395, 0.068, 8, 18, Math.PI),
      paintMat
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(wx > 0 ? wx + 0.02 : wx - 0.02, 0.35, wz);
    chassisPivot.add(arch);

    // Dark recessed wheel well liner
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14, 1, false, 0, Math.PI),
      darkMetalMat
    );
    well.rotation.z = Math.PI / 2;
    well.rotation.x = Math.PI / 2;
    well.position.set(wx > 0 ? 0.72 : -0.72, 0.34, wz);
    chassisPivot.add(well);
  }

  // ---- 2) Contrasting Rounded Vintage Roof & Greenhouse Pillars ----
  const roofCurveShape = new THREE.Shape();
  roofCurveShape.moveTo(-1.26, 1.42);
  roofCurveShape.quadraticCurveTo(-1.05, 1.54, -0.58, 1.55);
  roofCurveShape.lineTo(0.28, 1.54);
  roofCurveShape.quadraticCurveTo(0.6, 1.52, 0.72, 1.42);
  roofCurveShape.lineTo(-1.26, 1.42);
  const roofGeo = new THREE.ExtrudeGeometry(roofCurveShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 14,
  });
  roofGeo.translate(0, 0, -0.66);
  roofGeo.rotateY(-Math.PI / 2);
  roofGeo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeo, trimRoofMat);
  roofMesh.castShadow = true;
  chassisPivot.add(roofMesh);

  // Subtle roof luggage snow dusting (light, never blocks the curved silhouette!)
  const roofSnow = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.035, 1.24),
    new THREE.MeshStandardMaterial({ color: '#d4e0f0', roughness: 0.94 })
  );
  roofSnow.position.set(0, 1.585, -0.2);
  chassisPivot.add(roofSnow);

  // Visible A, B, and C pillars framing transparent windows
  const pillarSpecs: Array<[number, number, number, number]> = [
    [-0.68, 1.17, 0.78, -0.34], // A-pillar left
    [0.68, 1.17, 0.78, -0.34],  // A-pillar right
    [-0.7, 1.19, -0.18, 0.0],   // B-pillar left
    [0.7, 1.19, -0.18, 0.0],    // B-pillar right
    [-0.68, 1.17, -1.24, 0.36], // C-pillar left
    [0.68, 1.17, -1.24, 0.36],  // C-pillar right
  ];
  for (const [px, py, pz, tilt] of pillarSpecs) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.09), trimRoofMat);
    p.position.set(px, py, pz);
    p.rotation.x = tilt;
    chassisPivot.add(p);
  }

  // Semi-transparent glass windscreen, rear window & side windows
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.54), glassMat);
  frontGlass.position.set(0, 1.18, 0.79);
  frontGlass.rotation.x = -0.34;
  chassisPivot.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.52), glassMat);
  rearGlass.position.set(0, 1.18, -1.25);
  rearGlass.rotation.x = Math.PI + 0.36;
  chassisPivot.add(rearGlass);

  for (const sx of [-0.71, 0.71]) {
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.48), glassMat);
    sideWin.position.set(sx, 1.2, -0.22);
    sideWin.rotation.y = Math.PI / 2;
    chassisPivot.add(sideWin);
  }

  // Windshield wipers resting cleanly on bottom of front glass
  for (const wx of [-0.28, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.02), darkMetalMat);
    wiper.position.set(wx, 0.96, 0.9);
    wiper.rotation.z = 0.14;
    chassisPivot.add(wiper);
  }

  // ---- 3) Visible Vintage Passenger Cabin Interior ----
  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 2.05), dashMat);
  cabinFloor.position.set(0, 0.62, -0.22);
  chassisPivot.add(cabinFloor);

  // Dashboard + wooden retro instrument trim
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.26, 0.38), dashMat);
  dash.position.set(0, 0.94, 0.56);
  chassisPivot.add(dash);
  const woodStrip = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.09, 0.04), woodAccentMat);
  woodStrip.position.set(0, 0.96, 0.36);
  chassisPivot.add(woodStrip);

  // Vintage steering wheel (left-hand drive!)
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 18), darkMetalMat);
  wheelRim.position.set(-0.34, 1.02, 0.32);
  wheelRim.rotation.x = 0.45;
  chassisPivot.add(wheelRim);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 8), chromeMat);
  wheelHub.position.set(-0.34, 1.02, 0.32);
  wheelHub.rotation.x = Math.PI / 2 + 0.45;
  chassisPivot.add(wheelHub);

  // Two front bucket seats with headrests + rear bench
  for (const sx of [-0.34, 0.34]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), upholsteryMat);
    seatBase.position.set(sx, 0.72, 0.05);
    chassisPivot.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.12), upholsteryMat);
    seatBack.position.set(sx, 0.98, -0.14);
    seatBack.rotation.x = -0.16;
    chassisPivot.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), upholsteryMat);
    headrest.position.set(sx, 1.24, -0.19);
    chassisPivot.add(headrest);
  }
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.44), upholsteryMat);
  rearBench.position.set(0, 0.76, -0.82);
  chassisPivot.add(rearBench);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.42, 0.14), upholsteryMat);
  rearBack.position.set(0, 1.01, -1.04);
  rearBack.rotation.x = -0.12;
  chassisPivot.add(rearBack);

  // ---- 4) Iconic Retro Front Fascia (Circular Chrome Headlights, Slatted Grille, Bumper) ----
  const hlMat = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: '#ffd58a',
    emissiveIntensity: car.isYellowHero ? 2.0 : 0.85,
    roughness: 0.15,
  });
  for (const sx of [-0.56, 0.56]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 8, 20), chromeMat);
    bezel.position.set(sx, 0.67, 2.03);
    chassisPivot.add(bezel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 18), hlMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.67, 2.01);
    chassisPivot.add(lens);

    // Classic amber front turn indicator
    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.065, 0.05),
      new THREE.MeshStandardMaterial({ color: '#e89030', emissive: '#cc6810', emissiveIntensity: 0.55 })
    );
    ind.position.set(sx, 0.49, 2.02);
    chassisPivot.add(ind);
  }

  // Slatted Chrome Grille + vintage emblem
  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.05), darkMetalMat);
  grilleRecess.position.set(0, 0.63, 2.02);
  chassisPivot.add(grilleRecess);
  const grilleBorder = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.07), chromeMat);
  grilleBorder.position.set(0, 0.76, 2.025);
  chassisPivot.add(grilleBorder);
  const grilleBot = grilleBorder.clone();
  grilleBot.position.y = 0.5;
  chassisPivot.add(grilleBot);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.06), chromeMat);
    slat.position.set(i * 0.14, 0.63, 2.035);
    chassisPivot.add(slat);
  }
  const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), chromeMat);
  emblem.scale.set(1.2, 0.85, 0.4);
  emblem.position.set(0, 0.63, 2.055);
  chassisPivot.add(emblem);

  // Rounded Chrome Front & Rear Bumpers + overriders + registration plates
  const makeChromeBumper = (zPos: number) => {
    const bGroup = new THREE.Group();
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.84, 12), chromeMat);
    main.rotation.z = Math.PI / 2;
    bGroup.add(main);
    for (const sx of [-0.52, 0.52]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.14), chromeMat);
      guard.position.set(sx, 0.01, zPos > 0 ? 0.04 : -0.04);
      bGroup.add(guard);
    }
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.13, 0.03),
      new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.45 })
    );
    plate.position.set(0, zPos > 0 ? -0.1 : 0.14, zPos > 0 ? 0.06 : -0.05);
    bGroup.add(plate);
    bGroup.position.set(0, 0.39, zPos);
    return bGroup;
  };
  chassisPivot.add(makeChromeBumper(2.08));
  chassisPivot.add(makeChromeBumper(-2.06));

  // Vintage Rear Taillights + Exhaust Tailpipe
  const tlMat = new THREE.MeshStandardMaterial({
    color: '#d6363c',
    emissive: '#a61c22',
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  for (const sx of [-0.62, 0.62]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.06), chromeMat);
    bezel.position.set(sx, 0.68, -2.01);
    chassisPivot.add(bezel);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.07), tlMat);
    tl.position.set(sx, 0.71, -2.02);
    chassisPivot.add(tl);
    const tInd = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.045, 0.07),
      new THREE.MeshStandardMaterial({ color: '#e6952e', emissive: '#b86210', emissiveIntensity: 0.45 })
    );
    tInd.position.set(sx, 0.62, -2.02);
    chassisPivot.add(tInd);
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.24, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.52, 0.28, -2.08);
  chassisPivot.add(exhaust);

  // Side Chrome Trim Strip, Door Handles, Side Mirrors & Fuel Cap
  for (const sx of [-1, 1]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 3.2), chromeMat);
    sideTrim.position.set(sx * 0.895, 0.68, -0.02);
    chassisPivot.add(sideTrim);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.16), chromeMat);
    handle.position.set(sx * 0.905, 0.83, -0.18);
    chassisPivot.add(handle);
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), chromeMat);
    mirrorArm.position.set(sx * 0.88, 0.97, 0.56);
    chassisPivot.add(mirrorArm);
    const mirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), chromeMat);
    mirrorHead.rotation.x = Math.PI / 2;
    mirrorHead.position.set(sx * 0.96, 0.98, 0.56);
    chassisPivot.add(mirrorHead);
  }
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), chromeMat);
  fuelCap.rotation.z = Math.PI / 2;
  fuelCap.position.set(0.89, 0.78, -1.25);
  chassisPivot.add(fuelCap);

  // Hero yellow car holiday grille wreath!
  if (car.isYellowHero) {
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.048, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#1d4f38', roughness: 0.86 })
    );
    wreath.position.set(0, 0.64, 2.09);
    chassisPivot.add(wreath);
    const bow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.05),
      new THREE.MeshStandardMaterial({ color: '#c43238', roughness: 0.5 })
    );
    bow.position.set(0, 0.83, 2.11);
    chassisPivot.add(bow);
    const glow = new THREE.PointLight('#ffe09e', 1.4, 10, 1.55);
    glow.position.set(0, 1.85, 2.35);
    chassisPivot.add(glow);
  }

  // ---- 5) Detailed Rounded Rubber Tyres & 5-Spoke Metallic Alloy Rims ----
  const frontWheelPivots: THREE.Group[] = [];
  const wheelSpinMeshes: THREE.Object3D[] = [];
  const tyreTorusGeo = new THREE.TorusGeometry(0.245, 0.082, 10, 22);
  const rimDiscGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.13, 16);
  const spokeGeo = new THREE.BoxGeometry(0.042, 0.175, 0.16);
  const hubGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.18, 12);

  for (const [wx, wz] of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.327, wz);
    g.add(steerPivot);
    if (wz > 0) frontWheelPivots.push(steerPivot);

    const spinGroup = new THREE.Group();
    const tyre = new THREE.Mesh(tyreTorusGeo, rubberMat);
    tyre.rotation.y = Math.PI / 2;
    tyre.castShadow = true;
    spinGroup.add(tyre);

    const innerRim = new THREE.Mesh(rimDiscGeo, darkMetalMat);
    innerRim.rotation.z = Math.PI / 2;
    spinGroup.add(innerRim);

    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = ang;
      spoke.position.set(0, Math.cos(ang) * 0.085, Math.sin(ang) * 0.085);
      spinGroup.add(spoke);
    }

    const hub = new THREE.Mesh(hubGeo, chromeMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    steerPivot.add(spinGroup);
    wheelSpinMeshes.push(spinGroup);
  }

  return {
    id: car.id,
    name: car.name,
    group: g,
    chassisPivot,
    frontWheelPivots,
    wheelSpinMeshes,
    brakeLightMat: tlMat,
    headlightMat: hlMat,
    colliderIndex,
    baseX: car.x,
    baseZ: car.z,
    baseRotY: car.rotY,
  };
}
