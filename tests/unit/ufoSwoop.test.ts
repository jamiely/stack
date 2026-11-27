import { expect, it } from "vitest";
import { UFO_SWOOP_SECONDS, sampleUfoSwoop } from "../../src/game/logic/ufoSwoop";

it("the UFO swoops in, covers the screen, flashes back, and is done in about a second", () => {
  expect(UFO_SWOOP_SECONDS).toBeLessThanOrEqual(1.2);
  const at = (f: number) => sampleUfoSwoop(UFO_SWOOP_SECONDS * f);
  expect(at(0)).toMatchObject({ approach: 0, cover: 0, flash: 0, obscuring: false, done: false });
  // Accelerates at the lens.
  expect(at(0.25).approach).toBeLessThan(0.15);
  expect(at(0.55).approach).toBe(1);
  // Fully covered mid-way, and only then does the slab hold still.
  expect(at(0.7)).toMatchObject({ cover: 1, obscuring: true, flash: 0 });
  expect(at(0.4).obscuring).toBe(false);
  // The flash wipes back to the game.
  expect(at(0.85).flash).toBeGreaterThan(0.5);
  expect(at(0.95).cover).toBe(0);
  expect(at(0.95).obscuring).toBe(false);
  expect(at(1)).toMatchObject({ done: true, cover: 0, flash: 0, obscuring: false });
});
