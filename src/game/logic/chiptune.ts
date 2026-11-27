/**
 * Original chiptune for Tower Stacker: a looping construction-site groove that climbs with the tower,
 * and a rising level-clear jingle for a new record. Pure note data and arrangement rules; the synth
 * that plays them lives in src/game/chiptunePlayer.ts.
 *
 * Semitones are relative to A3 (220 Hz). Steps are sixteenth notes.
 */

export interface ChipNote {
  step: number;
  semitone: number;
  length: number;
}

export type DrumHit = "kick" | "snare" | "hat";

export const LOOP_STEPS = 64;
export const BASE_BPM = 132;
export const MAX_BPM = 156;

/** Bass: an octave-bouncing walk over A minor → F → C → G (i–VI–III–VII). */
const BASS_ROOTS = [0, -4, 3, -2];
export const BASS: ChipNote[] = BASS_ROOTS.flatMap((root, bar) =>
  [0, 2, 4, 6, 8, 10, 12, 14].map((step, i) => ({
    step: bar * 16 + step,
    semitone: root - 12 + (i % 2 === 1 ? 12 : 0) + (i === 6 ? 7 : 0),
    length: 2,
  })),
);

/** Lead: a hooky stacking motif — short ascending figures, like floors going up. */
export const LEAD: ChipNote[] = [
  // Bar 1 (Am)
  [0, 12, 2], [2, 15, 2], [4, 19, 2], [6, 15, 1], [7, 17, 1], [8, 19, 4], [12, 22, 2], [14, 19, 2],
  // Bar 2 (F)
  [16, 20, 2], [18, 17, 2], [20, 15, 2], [22, 17, 2], [24, 12, 6], [30, 15, 2],
  // Bar 3 (C)
  [32, 15, 2], [34, 19, 2], [36, 22, 2], [38, 19, 1], [39, 22, 1], [40, 24, 4], [44, 27, 2], [46, 24, 2],
  // Bar 4 (G)
  [48, 22, 2], [50, 19, 2], [52, 17, 2], [54, 14, 2], [56, 17, 3], [59, 19, 1], [60, 22, 4],
].map(([step, semitone, length]) => ({ step: step!, semitone: semitone!, length: length! }));

/** Arpeggio layer for higher intensity: chord tones in fast sixteenths. */
const ARP_CHORDS = [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]];
export const ARP: ChipNote[] = ARP_CHORDS.flatMap((chord, bar) =>
  Array.from({ length: 16 }, (_, i) => ({ step: bar * 16 + i, semitone: chord[i % 4]! + 12, length: 1 })),
);

export function drumsAt(step: number, intensity: number): DrumHit[] {
  const beat = step % 16;
  const hits: DrumHit[] = [];
  if (beat % 4 === 0) hits.push("kick");
  if (intensity >= 2 && beat === 10) hits.push("kick");
  if (beat === 4 || beat === 12) hits.push("snare");
  if (intensity >= 1 ? beat % 2 === 1 : beat % 4 === 2) hits.push("hat");
  if (intensity >= 3 && beat % 2 === 0 && beat % 4 !== 0) hits.push("hat");
  return hits;
}

/**
 * How hard the music drives: 0 at the start, up a level every 8 floors, and +1 while a perfect
 * streak of 5 or more is running. Capped at 3.
 */
export function musicIntensity(floors: number, combo: number): 0 | 1 | 2 | 3 {
  const level = Math.floor(Math.max(0, floors) / 8) + (combo >= 5 ? 1 : 0);
  return Math.min(3, level) as 0 | 1 | 2 | 3;
}

/** Tempo climbs gently with intensity. */
export function musicBpm(intensity: number): number {
  return Math.min(MAX_BPM, BASE_BPM + intensity * 8);
}

/** Which layers play: lead from intensity 1, arpeggio from 2. */
export function layersFor(intensity: number): { lead: boolean; arp: boolean } {
  return { lead: intensity >= 1, arp: intensity >= 2 };
}

/**
 * Victory jingle for a new record: a rising run that steps up a key each phrase and ends on a held
 * major chord — a level-clear tune, original to Tower Stacker. Steps are sixteenths at JINGLE_BPM.
 */
export const JINGLE_BPM = 150;
export const JINGLE_LEAD: ChipNote[] = [
  // Phrase 1 in C: climbing stairs.
  [0, 3, 1], [1, 7, 1], [2, 10, 1], [3, 15, 1], [4, 14, 2], [6, 15, 2],
  // Phrase 2 up a tone in D.
  [8, 5, 1], [9, 9, 1], [10, 12, 1], [11, 17, 1], [12, 16, 2], [14, 17, 2],
  // Phrase 3 up to E, faster.
  [16, 7, 1], [17, 11, 1], [18, 14, 1], [19, 19, 1], [20, 18, 1], [21, 19, 1], [22, 23, 2],
  // Top: fanfare hits and the held chord.
  [24, 22, 1], [25, 22, 1], [26, 22, 2], [28, 27, 8],
].map(([step, semitone, length]) => ({ step: step!, semitone: semitone!, length: length! }));
export const JINGLE_HARMONY: ChipNote[] = [[0, -2, 8], [8, 0, 8], [16, 2, 8], [24, 3, 4], [28, 22, 8]]
  .map(([step, semitone, length]) => ({ step: step!, semitone: semitone!, length: length! }));
export const JINGLE_BASS: ChipNote[] = [[0, -21, 4], [4, -14, 4], [8, -19, 4], [12, -12, 4], [16, -17, 4], [20, -10, 4], [24, -14, 4], [28, -9, 8]]
  .map(([step, semitone, length]) => ({ step: step!, semitone: semitone!, length: length! }));
export const JINGLE_STEPS = 36;
export const JINGLE_SECONDS = (JINGLE_STEPS * 60) / JINGLE_BPM / 4;

export function noteFrequency(semitone: number): number {
  return 220 * 2 ** (semitone / 12);
}
