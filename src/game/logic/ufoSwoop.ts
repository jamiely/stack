/**
 * The UFO's exit: it swoops at the camera, its underside fills the screen, then a flash wipes back.
 * Pure timeline; positions are blended by the caller from the orbit point to just in front of the lens.
 */

export const UFO_SWOOP_SECONDS = 1.05;
/** Share of the swoop spent flying in (the rest is the screen-filling cover and the flash). */
const APPROACH_END = 0.55;
const COVER_END = 0.82;

export interface UfoSwoopFrame {
  /** 0 at the orbit point, 1 at the lens: eased in hard, like something accelerating at you. */
  approach: number;
  /** Underside overlay: 0 hidden, 1 fills the viewport. */
  cover: number;
  /** White flash at the end that wipes back to the game. */
  flash: number;
  /** The slab must not move while the screen is obscured. */
  obscuring: boolean;
  done: boolean;
}

export function sampleUfoSwoop(elapsed: number): UfoSwoopFrame {
  const t = Math.max(0, elapsed) / UFO_SWOOP_SECONDS;
  if (t >= 1) {
    return { approach: 1, cover: 0, flash: 0, obscuring: false, done: true };
  }
  const approachT = Math.min(1, t / APPROACH_END);
  const approach = approachT ** 3;
  // The underside overlay swells over the last third of the approach and holds through the cover.
  const cover = t < APPROACH_END * 0.8
    ? 0
    : t < APPROACH_END
      ? ((t - APPROACH_END * 0.8) / (APPROACH_END * 0.2)) ** 2
      : t < COVER_END
        ? 1
        : Math.max(0, 1 - (t - COVER_END) / ((1 - COVER_END) * 0.5));
  const flash = t < COVER_END ? 0 : Math.max(0, 1 - (t - COVER_END) / (1 - COVER_END));
  return { approach, cover, flash, obscuring: cover > 0.35, done: false };
}
