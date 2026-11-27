/**
 * Weather that changes every couple of floors. Pure schedule: which weather a floor has, and how the
 * crossfade between two weathers blends. The renderer (src/game/weather/WeatherLayer.ts) draws it.
 */

export type WeatherKind = "clear" | "rain" | "snow" | "fog" | "wind" | "storm" | "aurora";

export const WEATHER_KINDS: WeatherKind[] = ["clear", "rain", "snow", "fog", "wind", "storm", "aurora"];
export const WEATHER_FADE_SECONDS = 2.2;

/**
 * The run's weather, one spell per entry: it opens clear for 3 floors, then turns every 2 or 3
 * floors, and the whole sequence repeats.
 */
const SPELLS: Array<[WeatherKind, number]> = [
  ["clear", 3], ["rain", 2], ["wind", 3], ["snow", 2], ["fog", 2], ["storm", 3], ["clear", 2], ["snow", 3], ["rain", 2],
];
const CYCLE_FLOORS = SPELLS.reduce((sum, [, floors]) => sum + floors, 0);

/** Weather for a floor count. Aurora replaces clear skies at night (the day/night cycle says when). */
export function weatherForFloor(floors: number, night: boolean): WeatherKind {
  let floor = Math.max(0, Math.floor(floors)) % CYCLE_FLOORS;
  for (const [kind, length] of SPELLS) {
    if (floor < length) {
      return kind === "clear" && night ? "aurora" : kind;
    }
    floor -= length;
  }
  return "clear";
}

/** Per-weather knobs the renderer reads. All 0..1. */
export interface WeatherMix {
  rain: number;
  snow: number;
  fog: number;
  wind: number;
  storm: number;
  aurora: number;
}

const EMPTY: WeatherMix = { rain: 0, snow: 0, fog: 0, wind: 0, storm: 0, aurora: 0 };

function mixOf(kind: WeatherKind): WeatherMix {
  switch (kind) {
    case "rain": return { ...EMPTY, rain: 1, fog: 0.15 };
    case "snow": return { ...EMPTY, snow: 1, fog: 0.1 };
    case "fog": return { ...EMPTY, fog: 1 };
    case "wind": return { ...EMPTY, wind: 1 };
    case "storm": return { ...EMPTY, rain: 1, storm: 1, wind: 0.4, fog: 0.25 };
    case "aurora": return { ...EMPTY, aurora: 1 };
    default: return { ...EMPTY };
  }
}

/** Blend from one weather to the next, eased, over WEATHER_FADE_SECONDS. */
export function blendWeather(from: WeatherKind, to: WeatherKind, elapsed: number): WeatherMix {
  const t = Math.min(1, Math.max(0, elapsed / WEATHER_FADE_SECONDS));
  const e = t * t * (3 - 2 * t);
  const a = mixOf(from);
  const b = mixOf(to);
  return {
    rain: a.rain + (b.rain - a.rain) * e,
    snow: a.snow + (b.snow - a.snow) * e,
    fog: a.fog + (b.fog - a.fog) * e,
    wind: a.wind + (b.wind - a.wind) * e,
    storm: a.storm + (b.storm - a.storm) * e,
    aurora: a.aurora + (b.aurora - a.aurora) * e,
  };
}

/**
 * Fog never covers the middle band where the slab moves: the renderer fades it to clear across the
 * centre. This is the share of the viewport height kept clear.
 */
export const FOG_CLEAR_BAND = 0.5;

/** Deterministic lightning: a flash every few seconds in a storm, as a 0..1 brightness. */
export function lightningFlash(seconds: number, storm: number): number {
  if (storm <= 0) return 0;
  const period = 4.2;
  const phase = seconds % period;
  const flash = phase < 0.08 ? 1 : phase > 0.16 && phase < 0.22 ? 0.6 : 0;
  return flash * storm;
}
