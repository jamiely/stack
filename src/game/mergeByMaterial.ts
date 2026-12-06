import { type BufferGeometry, type Material, Mesh, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Bakes every mesh under `root` into one mesh per material, so static decor (a floor's windows) costs
 * one draw call per material instead of one per part. `root` must be unparented; its meshes'
 * geometries are disposed, their materials are reused.
 */
export function mergeByMaterial(root: Object3D): Mesh[] {
  root.updateMatrixWorld(true);
  const byMaterial = new Map<Material, BufferGeometry[]>();
  root.traverse((node) => {
    if (!(node instanceof Mesh) || Array.isArray(node.material)) {
      return;
    }
    const geometries = byMaterial.get(node.material) ?? [];
    geometries.push(node.geometry.clone().applyMatrix4(node.matrixWorld));
    byMaterial.set(node.material, geometries);
    node.geometry.dispose();
  });
  return [...byMaterial].map(([material, geometries]) => {
    const merged = mergeGeometries(geometries);
    geometries.forEach((geometry) => geometry.dispose());
    return new Mesh(merged, material);
  });
}
