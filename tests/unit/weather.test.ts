import { describe, expect, it } from "vitest";
import { WEATHER_FADE_SECONDS, blendWeather, lightningFlash, weatherForFloor } from "../../src/game/logic/weather";

describe("weather schedule", () => {
  it("opens clear and changes every two or three floors through every kind", () => {
    const run = Array.from({ length: 40 }, (_, floor) => weatherForFloor(floor, false));
    expect(run.slice(0, 3)).toEqual(["clear", "clear", "clear"]);
    const spells: number[] = [];
    let length = 1;
    for (let i = 1; i < run.length; i += 1) {
      if (run[i] === run[i - 1]) length += 1;
      else { spells.push(length); length = 1; }
    }
    spells.forEach((spell) => expect([2, 3]).toContain(spell));
    expect(new Set(run)).toEqual(new Set(["clear", "rain", "wind", "snow", "fog", "storm"]));
  });

  it("shows aurora instead of clear skies at night", () => {
    expect(weatherForFloor(0, true)).toBe("aurora");
    expect(weatherForFloor(3, true)).toBe("rain");
  });

  it("crossfades between weathers", () => {
    expect(blendWeather("clear", "rain", 0).rain).toBe(0);
    const mid = blendWeather("clear", "rain", WEATHER_FADE_SECONDS / 2).rain;
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.7);
    expect(blendWeather("clear", "rain", WEATHER_FADE_SECONDS).rain).toBe(1);
    expect(blendWeather("snow", "storm", WEATHER_FADE_SECONDS)).toMatchObject({ snow: 0, storm: 1, rain: 1 });
    expect(blendWeather("fog", "aurora", WEATHER_FADE_SECONDS)).toMatchObject({ fog: 0, aurora: 1 });
    expect(blendWeather("wind", "clear", WEATHER_FADE_SECONDS).wind).toBe(0);
  });

  it("flashes lightning only in storms", () => {
    expect(lightningFlash(0.02, 0)).toBe(0);
    expect(lightningFlash(0.02, 1)).toBe(1);
    expect(lightningFlash(0.19, 1)).toBeCloseTo(0.6);
    expect(lightningFlash(2, 1)).toBe(0);
  });
});
