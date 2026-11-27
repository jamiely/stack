import {
  ARP,
  BASS,
  JINGLE_BASS,
  JINGLE_BPM,
  JINGLE_HARMONY,
  JINGLE_LEAD,
  JINGLE_STEPS,
  LEAD,
  LOOP_STEPS,
  drumsAt,
  layersFor,
  musicBpm,
  noteFrequency,
  type ChipNote,
  type DrumHit,
} from "./logic/chiptune";

const MUSIC_VOLUME = 0.16;
const DUCKED_VOLUME = 0.05;
const LOOKAHEAD_SECONDS = 0.15;

/**
 * Square-and-triangle chiptune with noise drums, scheduled on the audio clock with a short lookahead
 * (never frame-timed). Plays the looping background groove and the new-record jingle.
 */
export class ChiptunePlayer {
  private readonly bus: GainNode;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextStepAt = 0;
  private intensity = 0;
  private jingle: { at: number; step: number } | null = null;
  playing = false;

  constructor(private readonly ctx: AudioContext, destination: AudioNode) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(destination);
  }

  setIntensity(intensity: number): void {
    this.intensity = intensity;
  }

  start(): void {
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextStepAt = this.ctx.currentTime + 0.05;
    this.bus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.bus.gain.setTargetAtTime(MUSIC_VOLUME, this.ctx.currentTime, 0.2);
    this.ensureTimer();
  }

  stop(): void {
    this.playing = false;
    this.jingle = null;
    this.bus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Dip under a stinger (the record stamp, a milestone fanfare) and swell back. */
  duck(seconds: number): void {
    if (!this.playing) return;
    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(DUCKED_VOLUME, now, 0.03);
    this.bus.gain.setTargetAtTime(MUSIC_VOLUME, now + seconds, 0.25);
  }

  /** The new-record victory jingle: the loop pauses, the jingle plays at full volume, the loop does not resume. */
  playJingle(): void {
    const now = this.ctx.currentTime;
    this.playing = false;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setValueAtTime(MUSIC_VOLUME * 1.6, now);
    this.jingle = { at: now + 0.05, step: 0 };
    this.ensureTimer();
  }

  get jinglePlaying(): boolean {
    return this.jingle !== null;
  }

  private ensureTimer(): void {
    if (this.timer === null) {
      this.timer = window.setInterval(() => this.schedule(), 25);
    }
    this.schedule();
  }

  private schedule(): void {
    if (this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (this.jingle) {
      this.scheduleJingle(now);
      return;
    }
    if (!this.playing) return;
    // After a stall (tab hidden), skip missed steps instead of bunching them up.
    if (this.nextStepAt < now) this.nextStepAt = now + 0.02;
    const stepSeconds = 60 / musicBpm(this.intensity) / 4;
    const layers = layersFor(this.intensity);
    while (this.nextStepAt < now + LOOKAHEAD_SECONDS) {
      const at = this.nextStepAt;
      const step = this.step;
      this.notesAt(BASS, step).forEach((note) => this.voice("triangle", note, at, stepSeconds, 0.5));
      if (layers.lead) this.notesAt(LEAD, step).forEach((note) => this.voice("square", note, at, stepSeconds, 0.18, 0.5));
      if (layers.arp) this.notesAt(ARP, step).forEach((note) => this.voice("square", note, at, stepSeconds, 0.07, 0.125));
      drumsAt(step, this.intensity).forEach((hit) => this.drum(hit, at));
      this.step = (this.step + 1) % LOOP_STEPS;
      this.nextStepAt += stepSeconds;
    }
  }

  private scheduleJingle(now: number): void {
    const jingle = this.jingle!;
    const stepSeconds = 60 / JINGLE_BPM / 4;
    while (jingle.at + jingle.step * stepSeconds < now + LOOKAHEAD_SECONDS && jingle.step < JINGLE_STEPS) {
      const at = jingle.at + jingle.step * stepSeconds;
      this.notesAt(JINGLE_LEAD, jingle.step).forEach((note) => this.voice("square", note, at, stepSeconds, 0.2, 0.25));
      this.notesAt(JINGLE_HARMONY, jingle.step).forEach((note) => this.voice("square", note, at, stepSeconds, 0.1, 0.5));
      this.notesAt(JINGLE_BASS, jingle.step).forEach((note) => this.voice("triangle", note, at, stepSeconds, 0.5));
      if (jingle.step % 4 === 0) this.drum("kick", at);
      if (jingle.step % 4 === 2) this.drum("snare", at);
      if (jingle.step >= 24) this.drum("hat", at);
      jingle.step += 1;
    }
    if (jingle.step >= JINGLE_STEPS && now > jingle.at + JINGLE_STEPS * stepSeconds) {
      this.jingle = null;
      this.bus.gain.setTargetAtTime(0, now, 0.3);
      if (this.timer !== null) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    }
  }

  private notesAt(track: ChipNote[], step: number): ChipNote[] {
    return track.filter((note) => note.step === step);
  }

  private pulseWaves = new Map<number, PeriodicWave>();

  /** NES-style pulse with a given duty cycle; 0.5 is a plain square. */
  private pulse(duty: number): PeriodicWave {
    let wave = this.pulseWaves.get(duty);
    if (!wave) {
      const harmonics = 32;
      const real = new Float32Array(harmonics);
      const imag = new Float32Array(harmonics);
      for (let n = 1; n < harmonics; n += 1) {
        real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
      }
      wave = this.ctx.createPeriodicWave(real, imag);
      this.pulseWaves.set(duty, wave);
    }
    return wave;
  }

  private voice(type: "square" | "triangle", note: ChipNote, at: number, stepSeconds: number, volume: number, duty = 0.5): void {
    const ctx = this.ctx;
    const end = at + note.length * stepSeconds * 0.92;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (type === "square" && duty !== 0.5) osc.setPeriodicWave(this.pulse(duty));
    else osc.type = type;
    osc.frequency.setValueAtTime(noteFrequency(note.semitone), at);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.setValueAtTime(volume, Math.max(at, end - 0.02));
    gain.gain.linearRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(this.bus);
    osc.start(at);
    osc.stop(end + 0.01);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  private drum(hit: DrumHit, at: number): void {
    const ctx = this.ctx;
    if (hit === "kick") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, at);
      osc.frequency.exponentialRampToValueAtTime(40, at + 0.12);
      gain.gain.setValueAtTime(0.7, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      osc.connect(gain).connect(this.bus);
      osc.start(at);
      osc.stop(at + 0.15);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      return;
    }
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.25), ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      // Short-period LFSR-ish noise for that 8-bit hiss.
      let value = 1;
      for (let i = 0; i < data.length; i += 1) {
        if (i % 4 === 0) value = Math.random() * 2 - 1;
        data[i] = value;
      }
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "highpass";
    filter.frequency.value = hit === "hat" ? 7000 : 1500;
    const length = hit === "hat" ? 0.04 : 0.12;
    gain.gain.setValueAtTime(hit === "hat" ? 0.18 : 0.4, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.bus);
    source.start(at);
    source.stop(at + length + 0.01);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
}
