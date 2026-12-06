/**
 * Layered synthesized sound effects for the juice pass: drop thunk, perfect chime, overhang crunch,
 * shard shatter, milestone fanfare, tally ticks, UFO whoosh and the collapse rumble. Voice helpers and
 * the voice cap are adapted from Glowfall's src/audio/sound.ts. Music (the chiptune loop and the
 * new-record jingle) lives in ChiptunePlayer.
 */

export type JuiceSoundName = "drop" | "perfect" | "crunch" | "shatter" | "nearMiss" | "milestone" | "grow" | "tally" | "collapse" | "whoosh" | "thunder" | "launch" | "boom";

export class JuiceSound {
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private voiceEnds: number[] = [];
  readonly played: Partial<Record<JuiceSoundName, number>> = {};

  constructor(private readonly ctx: AudioContext) {}

  /** Master bus (with a limiter), shared with the music. */
  out(): GainNode {
    if (!this.master) {
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 12;
      this.master.connect(limiter).connect(this.ctx.destination);
    }
    return this.master;
  }

  private reserve(end: number): boolean {
    const now = this.ctx.currentTime;
    this.voiceEnds = this.voiceEnds.filter((t) => t > now);
    if (this.voiceEnds.length >= 24) return false;
    this.voiceEnds.push(end);
    return true;
  }

  private bend(from: number, to: number, duration: number, volume: number, options: {
    delay?: number; type?: OscillatorType; formant?: [number, number]; vibrato?: number; attack?: number; fm?: boolean;
  } = {}): void {
    const ctx = this.ctx;
    const at = ctx.currentTime + (options.delay ?? 0);
    const end = at + duration;
    if (!this.reserve(end)) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type ?? "sine";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), end);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + (options.attack ?? 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    const nodes: AudioNode[] = [osc, gain];
    if (options.formant) {
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 2;
      filter.frequency.setValueAtTime(options.formant[0], at);
      filter.frequency.exponentialRampToValueAtTime(options.formant[1], end);
      osc.connect(filter).connect(gain);
      nodes.push(filter);
    } else {
      osc.connect(gain);
    }
    if (options.fm) {
      const mod = ctx.createOscillator();
      const depth = ctx.createGain();
      mod.frequency.value = from * 2;
      depth.gain.setValueAtTime(from * 0.7, at);
      depth.gain.exponentialRampToValueAtTime(1, end);
      mod.connect(depth).connect(osc.frequency);
      mod.start(at);
      mod.stop(end);
      nodes.push(mod, depth);
    }
    if (options.vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 7;
      depth.gain.value = options.vibrato;
      lfo.connect(depth).connect(osc.detune);
      lfo.start(at);
      lfo.stop(end);
      nodes.push(lfo, depth);
    }
    gain.connect(this.out());
    osc.start(at);
    osc.stop(end);
    osc.onended = () => nodes.forEach((node) => node.disconnect());
  }

  private noiseBurst(duration: number, volume: number, from: number, peak: number, to: number, delay = 0, attack = 0.004): void {
    const ctx = this.ctx;
    const at = ctx.currentTime + delay;
    const end = at + duration;
    if (!this.reserve(end)) return;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(peak, at + duration * 0.3);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter).connect(gain).connect(this.out());
    source.start(at);
    source.stop(end);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  private count(name: JuiceSoundName): void {
    this.played[name] = (this.played[name] ?? 0) + 1;
  }

  /** The core action: a heavy layered thunk — sub drop, body knock, wood click, dust hiss — pitched up the streak. */
  drop(semitones: number): void {
    this.count("drop");
    const up = 2 ** (semitones / 12);
    this.bend(150 * up, 48 * up, 0.28, 0.42, { attack: 0.003 });
    this.bend(300 * up, 120 * up, 0.12, 0.2, { type: "triangle", attack: 0.002 });
    this.noiseBurst(0.05, 0.22, 2600, 4200, 1400);
    this.noiseBurst(0.3, 0.1, 500, 1600, 220, 0.02, 0.03);
  }

  /** Sparkling major arpeggio on top of the thunk, climbing with the streak. */
  perfect(semitones: number): void {
    this.count("perfect");
    [0, 4, 7, 12].forEach((n, i) => this.bend(784 * 2 ** ((n + semitones) / 12), 784 * 2 ** ((n + semitones) / 12) * 1.01, 0.22, 0.09, { delay: 0.03 + i * 0.045, type: "triangle", fm: true }));
  }

  /** The overhang snapping off: a dry crack and a gravelly rumble. */
  crunch(): void {
    this.count("crunch");
    this.noiseBurst(0.08, 0.28, 3200, 5200, 900);
    this.noiseBurst(0.22, 0.16, 300, 900, 120, 0.03, 0.01);
    this.bend(210, 70, 0.16, 0.16, { type: "sawtooth", formant: [700, 200] });
  }

  /** The cut piece shattering where it lands: bright glassy tinkles. */
  shatter(): void {
    this.count("shatter");
    this.noiseBurst(0.14, 0.18, 4200, 7000, 2500);
    [2900, 3700, 4600].forEach((f, i) => this.bend(f, f * 0.9, 0.09, 0.04, { delay: i * 0.03, type: "triangle" }));
  }

  /** A cartoon yelp when the slab only barely made it. */
  nearMiss(): void {
    this.count("nearMiss");
    this.bend(520, 1100, 0.28, 0.08, { type: "sawtooth", formant: [900, 2400], vibrato: 60 });
  }

  /** Milestone fanfare: a rising brass-ish arpeggio over a gong. */
  milestone(): void {
    this.count("milestone");
    [1, 1.47, 2.09].forEach((ratio, i) => this.bend(98 * ratio, 96 * ratio, 1.8 - i * 0.3, 0.12 / (i + 1)));
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.bend(262 * 2 ** (n / 12), 262 * 2 ** (n / 12), 0.5, 0.11, { delay: i * 0.07, type: "square", formant: [1400, 1800] }));
    for (const detune of [0.97, 1, 1.04]) this.bend(155 * detune, 230 * detune, 0.9, 0.03, { type: "sawtooth", formant: [600, 1700], vibrato: 18 });
  }

  /** Streak reward: the slab swelling back to size, a rising power-up sweep under a bright major run. */
  grow(): void {
    this.count("grow");
    this.bend(180, 720, 0.45, 0.14, { type: "sawtooth", formant: [900, 2200], vibrato: 12 });
    [0, 7, 12, 16, 19].forEach((n, i) => this.bend(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), 0.3, 0.09, { delay: 0.12 + i * 0.06, type: "square", formant: [1600, 2000] }));
  }

  /** Score tally tick, climbing as the number counts up. */
  tally(step: number): void {
    this.count("tally");
    const pitch = 1100 * 2 ** (Math.min(14, step) / 12);
    [1, 1.12, 1.26].forEach((ratio, i) => this.bend(pitch * ratio, pitch * ratio, 0.03, 0.05, { delay: i * 0.012, type: "triangle" }));
  }

  /** The UFO swooping past the lens: a rising noise sweep, a warbling hum and a thump as it passes. */
  whoosh(): void {
    this.count("whoosh");
    this.noiseBurst(0.75, 0.22, 300, 3800, 700, 0, 0.35);
    this.bend(180, 620, 0.6, 0.07, { type: "sawtooth", formant: [500, 1600], vibrato: 120 });
    this.bend(120, 40, 0.3, 0.3, { delay: 0.55 });
  }

  /** Thunder after a lightning flash: a crack, then a long rolling rumble. */
  thunder(): void {
    this.count("thunder");
    this.noiseBurst(0.12, 0.2, 2400, 4200, 800, 0.05);
    this.noiseBurst(2.2, 0.24, 120, 380, 60, 0.12, 0.15);
    this.bend(70, 30, 1.8, 0.2, { delay: 0.12, attack: 0.08 });
  }

  /** A firework shell leaving the tube: a thump and a rising hiss. */
  launch(): void {
    this.count("launch");
    this.bend(110, 50, 0.16, 0.2, { attack: 0.003 });
    this.noiseBurst(0.5, 0.06, 1200, 5000, 2500, 0.02, 0.2);
  }

  /** A shell breaking, heard after its flash (delay = distance): a boom with a crackling tail. */
  boom(delay: number, crackle: boolean): void {
    this.count("boom");
    this.bend(85, 28, 0.9, 0.34, { delay, attack: 0.004 });
    this.noiseBurst(0.6, 0.22, 300, 1800, 120, delay, 0.004);
    if (crackle) {
      for (let i = 0; i < 9; i += 1) this.noiseBurst(0.025, 0.08, 4000, 7000, 3000, delay + 0.25 + i * 0.07);
    }
  }

  /** The tower coming down: a long low rumble with cracks. */
  collapse(): void {
    this.count("collapse");
    this.bend(90, 32, 1.4, 0.38, { attack: 0.01 });
    this.noiseBurst(1.2, 0.2, 200, 900, 80, 0, 0.05);
    [0, 0.18, 0.33, 0.52].forEach((delay) => this.noiseBurst(0.07, 0.16, 2600, 4000, 900, delay));
  }
}
