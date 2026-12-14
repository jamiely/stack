import { describe, expect, it } from "vitest";
import { resolvePlacementCelebration } from "../../src/game/logic/placementCelebration";

describe("placement celebration presentation", () => {
  it("does not present a celebration before a placement or after a trim/miss", () => {
    expect(resolvePlacementCelebration(null, 0, false)).toBeNull();
    expect(resolvePlacementCelebration("landed", 0, false)).toBeNull();
    expect(resolvePlacementCelebration("miss", 0, false)).toBeNull();
    expect(resolvePlacementCelebration("miss", 8, true)).toBeNull();
  });

  it("presents a perfect hit and adds streak copy on consecutive perfects", () => {
    expect(resolvePlacementCelebration("perfect", 1, false)).toEqual({
      kind: "perfect",
      primary: "PERFECT!",
      secondary: null,
    });

    expect(resolvePlacementCelebration("perfect", 3, false)).toEqual({
      kind: "perfect",
      primary: "PERFECT!",
      secondary: "3× STREAK",
    });
  });

  it("promotes a recovery milestone to the stronger combo presentation", () => {
    expect(resolvePlacementCelebration("perfect", 8, true)).toEqual({
      kind: "recovery",
      primary: "8× COMBO!",
      secondary: "TOWER RECOVERED",
    });
  });
});
