import * as THREE from 'three';

function makeSoftCircleTexture(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface ExteriorParticles {
  update: (dt: number, time: number, playerPos: THREE.Vector3, isMoving: boolean, isJogging: boolean) => void;
  dispose: () => void;
}

export function createExteriorParticles(
  scene: THREE.Scene,
  chimneySources: THREE.Vector3[]
): ExteriorParticles {
  const snowTex = makeSoftCircleTexture('rgba(240, 246, 255, 0.92)', 'rgba(210, 224, 248, 0)');
  const smokeTex = makeSoftCircleTexture('rgba(212, 222, 238, 0.32)', 'rgba(180, 194, 218, 0)');

  // ---- Balanced gentle 2-depth snowfall (never obstructive) ----
  const createSnowLayer = (count: number, size: number, spread: number, speed: number, opacity: number) => {
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * 26;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: snowTex,
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      color: '#e5eefc',
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);

    return {
      geo,
      mat,
      pos,
      phases,
      count,
      spread,
      speed,
    };
  };

  const farSnow = createSnowLayer(620, 0.24, 124, 1.35, 0.58);
  const nearSnow = createSnowLayer(240, 0.36, 52, 2.05, 0.62);

  // ---- Soft curling chimney smoke puffs ----
  interface SmokePuff {
    sprite: THREE.Sprite;
    origin: THREE.Vector3;
    age: number;
    life: number;
    drift: number;
  }
  const puffs: SmokePuff[] = [];
  const smokeMat = new THREE.SpriteMaterial({
    map: smokeTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const activeSources = chimneySources.slice(0, 8);
  for (const src of activeSources) {
    for (let i = 0; i < 4; i++) {
      const m = smokeMat.clone();
      const s = new THREE.Sprite(m);
      const life = 4.5 + Math.random() * 2.2;
      const age = (i / 4) * life;
      s.position.copy(src);
      scene.add(s);
      puffs.push({ sprite: s, origin: src, age, life, drift: (Math.random() - 0.5) * 0.6 });
    }
  }

  // ---- Zero-allocation pooled footstep snow puffs (ring buffer of 12 pre-allocated sprites!) ----
  interface StepPuff {
    sprite: THREE.Sprite;
    material: THREE.SpriteMaterial;
    active: boolean;
    age: number;
    life: number;
    vx: number;
    vz: number;
  }
  const POOL_SIZE = 12;
  const stepPool: StepPuff[] = [];
  let poolIdx = 0;
  let stepCooldown = 0;
  for (let i = 0; i < POOL_SIZE; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const s = new THREE.Sprite(mat);
    s.visible = false;
    scene.add(s);
    stepPool.push({ sprite: s, material: mat, active: false, age: 0, life: 0.55, vx: 0, vz: 0 });
  }

  return {
    update: (dt, time, playerPos, isMoving, isJogging) => {
      for (const layer of [farSnow, nearSnow]) {
        const attr = layer.geo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const half = layer.spread / 2;
        for (let i = 0; i < layer.count; i++) {
          const i3 = i * 3;
          arr[i3 + 1] -= layer.speed * dt;
          arr[i3] += Math.sin(time * 0.55 + layer.phases[i]) * 0.35 * dt;
          arr[i3 + 2] += Math.cos(time * 0.42 + layer.phases[i]) * 0.25 * dt;

          if (arr[i3 + 1] < 0) arr[i3 + 1] = 24 + Math.random() * 3;
          if (arr[i3] - playerPos.x > half) arr[i3] -= layer.spread;
          else if (arr[i3] - playerPos.x < -half) arr[i3] += layer.spread;
          if (arr[i3 + 2] - playerPos.z > half) arr[i3 + 2] -= layer.spread;
          else if (arr[i3 + 2] - playerPos.z < -half) arr[i3 + 2] += layer.spread;
        }
        attr.needsUpdate = true;
      }

      for (const p of puffs) {
        p.age += dt;
        if (p.age >= p.life) p.age = 0;
        const t = p.age / p.life;
        p.sprite.position.set(
          p.origin.x + Math.sin(time * 0.5 + t * 4) * 0.45 + t * 1.45,
          p.origin.y + t * 4.6,
          p.origin.z + t * p.drift * 1.8
        );
        const sc = 0.55 + t * 2.1;
        p.sprite.scale.set(sc, sc, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.36;
      }

      // Reuse pooled sprites with zero GC / material allocation churn!
      stepCooldown -= dt;
      if (isMoving && stepCooldown <= 0) {
        stepCooldown = isJogging ? 0.22 : 0.36;
        const slot = stepPool[poolIdx];
        poolIdx = (poolIdx + 1) % POOL_SIZE;
        slot.active = true;
        slot.age = 0;
        slot.vx = (Math.random() - 0.5) * 0.5;
        slot.vz = (Math.random() - 0.5) * 0.5;
        slot.sprite.position.set(
          playerPos.x + (Math.random() - 0.5) * 0.24,
          0.14,
          playerPos.z + (Math.random() - 0.5) * 0.24
        );
        slot.sprite.scale.set(0.26, 0.2, 1);
        slot.material.opacity = 0.28;
        slot.sprite.visible = true;
      }
      for (const sp of stepPool) {
        if (!sp.active) continue;
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.active = false;
          sp.sprite.visible = false;
        } else {
          const t = sp.age / sp.life;
          sp.sprite.position.x += sp.vx * dt;
          sp.sprite.position.y += 0.38 * dt;
          sp.sprite.position.z += sp.vz * dt;
          const sc = 0.26 + t * 0.52;
          sp.sprite.scale.set(sc, sc * 0.72, 1);
          sp.material.opacity = (1 - t) * 0.28;
        }
      }
    },
    dispose: () => {
      snowTex.dispose();
      smokeTex.dispose();
      farSnow.geo.dispose();
      farSnow.mat.dispose();
      nearSnow.geo.dispose();
      nearSnow.mat.dispose();
      smokeMat.dispose();
      for (const p of puffs) (p.sprite.material as THREE.SpriteMaterial).dispose();
      for (const sp of stepPool) sp.material.dispose();
    },
  };
}

export function createInteriorEmbers(scene: THREE.Scene): { update: (dt: number) => void; dispose: () => void } {
  const tex = makeSoftCircleTexture('rgba(255, 200, 110, 0.95)', 'rgba(255, 110, 40, 0)');
  const count = 32;
  const pos = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 1.45;
    pos[i * 3 + 1] = 0.45 + Math.random() * 1.85;
    pos[i * 3 + 2] = -6.28 + (Math.random() - 0.5) * 0.45;
    speeds[i] = 0.38 + Math.random() * 0.52;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: tex,
    size: 0.14,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);

  return {
    update: (dt: number) => {
      const attr = geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        arr[i3 + 1] += speeds[i] * dt;
        arr[i3] += Math.sin(arr[i3 + 1] * 4 + i) * 0.18 * dt;
        if (arr[i3 + 1] > 2.35) {
          arr[i3 + 1] = 0.45;
          arr[i3] = (Math.random() - 0.5) * 1.35;
        }
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      tex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
