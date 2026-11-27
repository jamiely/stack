import { ChiptunePlayer } from "./chiptunePlayer";
import { JuiceSound, type JuiceSoundName } from "./juiceSound";

export type MusicCue = "loop" | "jingle" | "duck";

const MUSIC_MUTED_KEY = "tower-stacker-music-muted";

function readMusicMuted(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(MUSIC_MUTED_KEY) === "1";
  } catch {
    return false;
  }
}
import { clampToneGain, type FeedbackEvent, type FeedbackPlan } from "./logic/feedback";

interface AudioContextConstructor {
  new (): AudioContext;
}

export interface FeedbackConfig {
  audioEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface FeedbackSnapshot {
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  audioSupported: boolean;
  hapticsSupported: boolean;
  audioUnlocked: boolean;
  eventsTriggered: number;
  audioEventsPlayed: number;
  hapticEventsPlayed: number;
  lastEvent: FeedbackEvent | null;
  /** Juice sounds requested (counted even when audio is locked or off, so tests can see the cue fired). */
  juiceCues: Partial<Record<JuiceSoundName, number>>;
  /** Music cues requested (counted like juiceCues). */
  musicCues: Partial<Record<MusicCue, number>>;
  musicMuted: boolean;
  musicIntensity: number;
}

export class FeedbackManager {
  private readonly audioContextCtor: AudioContextConstructor | null;
  private readonly hapticSupported: boolean;

  private audioContext: AudioContext | null = null;
  private juiceSound: JuiceSound | null = null;
  private music: ChiptunePlayer | null = null;
  private audioUnlocked = false;
  private config: FeedbackConfig;
  private snapshot: FeedbackSnapshot;

  public constructor(initialConfig: FeedbackConfig) {
    this.audioContextCtor = this.resolveAudioContextCtor();
    this.hapticSupported = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
    this.config = { ...initialConfig };
    this.snapshot = {
      audioEnabled: initialConfig.audioEnabled,
      hapticsEnabled: initialConfig.hapticsEnabled,
      audioSupported: this.audioContextCtor !== null,
      hapticsSupported: this.hapticSupported,
      audioUnlocked: false,
      eventsTriggered: 0,
      audioEventsPlayed: 0,
      hapticEventsPlayed: 0,
      lastEvent: null,
      juiceCues: {},
      musicCues: {},
      musicMuted: readMusicMuted(),
      musicIntensity: 0,
    };
  }

  public updateConfig(nextConfig: FeedbackConfig): void {
    this.config = { ...nextConfig };
    if (!this.config.audioEnabled) {
      this.music?.stop();
    }
    this.snapshot.audioEnabled = this.config.audioEnabled;
    this.snapshot.hapticsEnabled = this.config.hapticsEnabled;
  }

  public primeFromGesture(): void {
    if (!this.config.audioEnabled) {
      return;
    }

    const context = this.ensureAudioContext();
    if (!context) {
      return;
    }

    void context.resume().then(() => {
      this.audioUnlocked = context.state === "running";
      this.snapshot.audioUnlocked = this.audioUnlocked;
    });
  }

  public play(plan: FeedbackPlan | null): void {
    if (!plan) {
      return;
    }

    this.snapshot.eventsTriggered += 1;
    this.snapshot.lastEvent = plan.event;

    this.playAudio(plan);
    this.playHaptics(plan);
  }

  public getSnapshot(): FeedbackSnapshot {
    return { ...this.snapshot, juiceCues: { ...this.snapshot.juiceCues }, musicCues: { ...this.snapshot.musicCues } };
  }

  /** Run a juice sound when audio is on and unlocked; always record that the cue fired. */
  public juice(name: JuiceSoundName, play: (sound: JuiceSound) => void): void {
    this.snapshot.juiceCues[name] = (this.snapshot.juiceCues[name] ?? 0) + 1;
    if (!this.config.audioEnabled || !this.audioContext || this.audioContext.state !== "running") {
      return;
    }
    this.juiceSound ??= new JuiceSound(this.audioContext);
    play(this.juiceSound);
  }

  /** The music only plays when audio is on, unlocked, and the player has not muted it. */
  private musicPlayer(): ChiptunePlayer | null {
    if (!this.config.audioEnabled || this.snapshot.musicMuted || !this.audioContext || this.audioContext.state !== "running") {
      return null;
    }
    this.juiceSound ??= new JuiceSound(this.audioContext);
    this.music ??= new ChiptunePlayer(this.audioContext, this.juiceSound.out());
    return this.music;
  }

  private countMusic(cue: MusicCue): void {
    this.snapshot.musicCues[cue] = (this.snapshot.musicCues[cue] ?? 0) + 1;
  }

  /** Start (or keep) the background loop at an intensity. */
  public playMusic(intensity: number): void {
    this.snapshot.musicIntensity = intensity;
    const player = this.musicPlayer();
    if (!player) return;
    player.setIntensity(intensity);
    if (!player.playing && !player.jinglePlaying) {
      this.countMusic("loop");
      player.start();
    }
  }

  public stopMusic(): void {
    this.music?.stop();
  }

  public duckMusic(seconds: number): void {
    this.countMusic("duck");
    this.music?.duck(seconds);
  }

  /** The new-record victory jingle (replaces the loop until the next run). */
  public playVictoryJingle(): void {
    this.countMusic("jingle");
    this.musicPlayer()?.playJingle();
  }

  public toggleMusicMuted(): boolean {
    this.snapshot.musicMuted = !this.snapshot.musicMuted;
    try {
      localStorage.setItem(MUSIC_MUTED_KEY, this.snapshot.musicMuted ? "1" : "0");
    } catch {
      // Storage may be unavailable; the toggle still applies to this session.
    }
    if (this.snapshot.musicMuted) {
      this.music?.stop();
    }
    return this.snapshot.musicMuted;
  }

  private playAudio(plan: FeedbackPlan): void {
    if (!this.config.audioEnabled || !this.snapshot.audioSupported || plan.audio.length === 0) {
      return;
    }

    const context = this.ensureAudioContext();
    if (!context) {
      return;
    }

    if (context.state !== "running") {
      return;
    }

    const startTime = context.currentTime;

    plan.audio.forEach((tone) => {
      const durationSeconds = Math.max(0.01, tone.durationMs / 1000);
      const offsetSeconds = Math.max(0, tone.offsetMs / 1000);
      const toneStart = startTime + offsetSeconds;
      const toneEnd = toneStart + durationSeconds;

      const oscillator = context.createOscillator();
      const gainNode = context.createGain();

      oscillator.type = tone.type;
      oscillator.frequency.setValueAtTime(tone.frequency, toneStart);
      gainNode.gain.setValueAtTime(0, toneStart);
      gainNode.gain.linearRampToValueAtTime(clampToneGain(tone.gain), toneStart + 0.01);
      gainNode.gain.linearRampToValueAtTime(0.0001, toneEnd);

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);
      oscillator.start(toneStart);
      oscillator.stop(toneEnd + 0.01);
    });

    this.snapshot.audioEventsPlayed += 1;
  }

  private playHaptics(plan: FeedbackPlan): void {
    if (!this.config.hapticsEnabled || !this.snapshot.hapticsSupported || plan.hapticPattern === null) {
      return;
    }

    const result = navigator.vibrate(plan.hapticPattern);
    if (result !== false) {
      this.snapshot.hapticEventsPlayed += 1;
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (!this.audioContextCtor) {
      return null;
    }

    if (this.audioContext) {
      return this.audioContext;
    }

    this.audioContext = new this.audioContextCtor();
    this.audioUnlocked = this.audioContext.state === "running";
    this.snapshot.audioUnlocked = this.audioUnlocked;
    return this.audioContext;
  }

  private resolveAudioContextCtor(): AudioContextConstructor | null {
    if (typeof window === "undefined") {
      return null;
    }

    const ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
    return ctor ?? null;
  }
}
