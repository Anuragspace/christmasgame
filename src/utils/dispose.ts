import * as THREE from 'three';

/**
 * Recursively disposes geometries and materials owned by a Three.js Object3D tree.
 * Skips any geometry or material flagged with `userData.shared === true` so cached
 * environment assets remain intact across scenes and resets.
 */
export function disposeObject3D(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (
      mesh.geometry &&
      typeof mesh.geometry.dispose === 'function' &&
      !mesh.geometry.userData?.shared
    ) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) {
          if (!m.userData?.shared) materials.add(m);
        }
      } else if (!mesh.material.userData?.shared) {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}
