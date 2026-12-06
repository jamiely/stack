import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { mergeByMaterial } from "../../src/game/mergeByMaterial";

describe("mergeByMaterial", () => {
  it("bakes nested meshes into one mesh per material, keeping their world placement", () => {
    const frame = new MeshBasicMaterial();
    const glass = new MeshBasicMaterial();
    const root = new Group();
    const window = new Group();
    window.position.set(10, 0, 0);
    window.rotation.y = Math.PI / 2;
    const left = new Mesh(new BoxGeometry(1, 1, 1), frame);
    left.position.set(0, 0, 2);
    window.add(left, new Mesh(new BoxGeometry(1, 1, 1), frame), new Mesh(new BoxGeometry(1, 1, 1), glass));
    root.add(window);

    const merged = mergeByMaterial(root);

    expect(merged.map((mesh) => mesh.material)).toEqual([frame, glass]);
    const frameMesh = merged[0]!;
    expect(frameMesh.geometry.getAttribute("position").count).toBe(48);
    frameMesh.geometry.computeBoundingBox();
    // The left box sits at local z=2, rotated a quarter turn about y and moved to x=10: world x 11.5..12.5.
    expect(frameMesh.geometry.boundingBox!.max.x).toBeCloseTo(12.5);
    expect(frameMesh.geometry.boundingBox!.min.x).toBeCloseTo(9.5);
  });

  it("returns nothing for an empty group", () => {
    expect(mergeByMaterial(new Group())).toEqual([]);
  });
});
