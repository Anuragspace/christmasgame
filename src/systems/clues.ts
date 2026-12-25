import * as THREE from 'three';
import { CLUES, ClueDef } from '../world/worldData';

export interface ClueSystem {
  foundIds: Set<string>;
  getActiveClue: () => ClueDef | null;
  getNearestInteractableClue: (px: number, pz: number, radius?: number) => ClueDef | null;
  isAllCluesFound: () => boolean;
  collect: (id: string) => ClueDef | null;
  reset: () => void;
  update: (time: number) => void;
}

/**
 * Strict sequential clue manager:
 * ONLY the current active clue (step 1 -> 2 -> 3 -> 4 -> 5 -> 6) is visible
 * and interactable in the world at any moment. Prevents skipping or exploiting clues!
 */
export function createClueSystem(scene: THREE.Scene): ClueSystem {
  const foundIds = new Set<string>();
  const markers = new Map<string, { group: THREE.Group; halo: THREE.Mesh; env: THREE.Mesh; groundRing: THREE.Mesh }>();

  const envMat = new THREE.MeshStandardMaterial({
    color: '#f5ecd7',
    emissive: '#ffd282',
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: '#b82931',
    emissive: '#8d1f26',
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  for (const clue of CLUES) {
    const group = new THREE.Group();
    group.position.set(clue.x, clue.y, clue.z);

    const env = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.055), envMat.clone());
    env.castShadow = true;
    group.add(env);

    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 10), sealMat);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 0, 0.01);
    env.add(seal);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.026, 8, 24),
      new THREE.MeshBasicMaterial({
        color: '#ffcf7d',
        transparent: true,
        opacity: 0.55,
      })
    );
    group.add(halo);

    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.62, 24),
      new THREE.MeshBasicMaterial({
        color: '#ffd27f',
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = -clue.y + 0.13;
    group.add(groundRing);

    // Strictly hide every clue except step 1 initially!
    group.visible = clue.step === 1;
    scene.add(group);
    markers.set(clue.id, { group, halo, env, groundRing });
  }

  const getActiveClue = (): ClueDef | null => {
    for (const c of CLUES) {
      if (!foundIds.has(c.id)) return c;
    }
    return null;
  };

  const syncVisibility = () => {
    const active = getActiveClue();
    for (const c of CLUES) {
      const m = markers.get(c.id);
      if (m) m.group.visible = active?.id === c.id;
    }
  };

  // Strict: player can ONLY interact with the single active clue!
  const getNearestInteractableClue = (px: number, pz: number, radius = 3.1): ClueDef | null => {
    const active = getActiveClue();
    if (!active) return null;
    const d = Math.hypot(active.x - px, active.z - pz);
    return d < radius ? active : null;
  };

  const collect = (id: string): ClueDef | null => {
    const active = getActiveClue();
    if (!active || active.id !== id) return null;
    foundIds.add(active.id);
    syncVisibility();
    return active;
  };

  const reset = () => {
    foundIds.clear();
    syncVisibility();
  };

  const update = (time: number) => {
    const active = getActiveClue();
    if (!active) return;
    const m = markers.get(active.id);
    if (!m || !m.group.visible) return;
    m.env.position.y = Math.sin(time * 2.4) * 0.08;
    m.env.rotation.y = Math.sin(time * 1.25) * 0.55;
    const s = 1.0 + Math.sin(time * 3.1) * 0.14;
    m.halo.scale.setScalar(s);
    (m.halo.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(time * 3.1) * 0.22;
    (m.groundRing.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.sin(time * 2.6) * 0.14;
  };

  return {
    foundIds,
    getActiveClue,
    getNearestInteractableClue,
    isAllCluesFound: () => foundIds.size >= CLUES.length,
    collect,
    reset,
    update,
  };
}
