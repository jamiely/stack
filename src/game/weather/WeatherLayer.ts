import {
  FOG_CLEAR_BAND,
  WEATHER_FADE_SECONDS,
  blendWeather,
  lightningFlash,
  type WeatherKind,
  type WeatherMix,
} from "../logic/weather";

interface Drop { x: number; y: number; speed: number; length: number }
interface Flake { x: number; y: number; speed: number; size: number; drift: number }
interface Leaf { x: number; y: number; speed: number; spin: number; angle: number; hue: number }

const RAIN_COUNT = 220;
const SNOW_COUNT = 140;
const LEAF_COUNT = 34;

/**
 * Screen-space weather drawn on one 2D canvas above the 3D scene: cheap (a few hundred primitives),
 * pointer-transparent, and fog leaves the centre band clear so the slab always reads.
 */
export class WeatherLayer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly drops: Drop[] = [];
  private readonly flakes: Flake[] = [];
  private readonly leaves: Leaf[] = [];
  private from: WeatherKind = "clear";
  private to: WeatherKind = "clear";
  private fadeElapsed = WEATHER_FADE_SECONDS;
  private seconds = 0;
  private width = 0;
  private height = 0;
  private cssWidth = 0;
  private cssHeight = 0;
  mix: WeatherMix = blendWeather("clear", "clear", WEATHER_FADE_SECONDS);
  flash = 0;

  constructor(private readonly random: () => number = Math.random) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "weather-layer";
    this.canvas.dataset.testid = "weather-layer";
    this.ctx = this.canvas.getContext("2d");
    new ResizeObserver(([entry]) => {
      this.cssWidth = entry?.contentRect.width ?? 0;
      this.cssHeight = entry?.contentRect.height ?? 0;
    }).observe(this.canvas);
    for (let i = 0; i < RAIN_COUNT; i += 1) this.drops.push({ x: random(), y: random(), speed: 1.6 + random() * 1.2, length: 0.02 + random() * 0.03 });
    for (let i = 0; i < SNOW_COUNT; i += 1) this.flakes.push({ x: random(), y: random(), speed: 0.06 + random() * 0.1, size: 1.2 + random() * 2.6, drift: random() * Math.PI * 2 });
    for (let i = 0; i < LEAF_COUNT; i += 1) this.leaves.push({ x: random(), y: random(), speed: 0.25 + random() * 0.35, spin: (random() - 0.5) * 8, angle: random() * 6, hue: 20 + random() * 30 });
  }

  get weather(): WeatherKind {
    return this.to;
  }

  /** Change weather; it crossfades from whatever is showing now. */
  setWeather(kind: WeatherKind): void {
    if (kind === this.to) return;
    this.from = this.fadeElapsed >= WEATHER_FADE_SECONDS ? this.to : this.dominant();
    this.to = kind;
    this.fadeElapsed = 0;
  }

  reset(kind: WeatherKind = "clear"): void {
    this.from = kind;
    this.to = kind;
    this.fadeElapsed = WEATHER_FADE_SECONDS;
    this.mix = blendWeather(kind, kind, WEATHER_FADE_SECONDS);
    this.flash = 0;
  }

  private dominant(): WeatherKind {
    return this.fadeElapsed / WEATHER_FADE_SECONDS < 0.5 ? this.from : this.to;
  }

  update(deltaSeconds: number): void {
    const dt = Math.max(0, Math.min(0.1, deltaSeconds));
    this.seconds += dt;
    this.fadeElapsed = Math.min(WEATHER_FADE_SECONDS, this.fadeElapsed + dt);
    this.mix = blendWeather(this.from, this.to, this.fadeElapsed);
    this.flash = lightningFlash(this.seconds, this.mix.storm);
    this.draw(dt);
  }

  private resize(): boolean {
    // The observed size, not getBoundingClientRect: reading layout every frame forced a layout per frame.
    const scale = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(this.cssWidth * scale);
    const h = Math.round(this.cssHeight * scale);
    if (w <= 0 || h <= 0) return false;
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return true;
  }

  private draw(dt: number): void {
    const ctx = this.ctx;
    const m = this.mix;
    const active = m.rain + m.snow + m.fog + m.wind + m.storm + m.aurora + this.flash > 0.01;
    this.canvas.style.opacity = active ? "1" : "0";
    if (!ctx || !active || !this.resize()) return;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);
    const windSlant = 0.25 + m.wind * 0.5 + m.storm * 0.3;

    if (m.aurora > 0.01) {
      // Slow green-violet ribbons across the top of the sky.
      for (let band = 0; band < 3; band += 1) {
        const grad = ctx.createLinearGradient(0, 0, 0, h * 0.45);
        const hue = 130 + band * 40 + Math.sin(this.seconds * 0.3 + band) * 20;
        grad.addColorStop(0, `hsla(${hue}, 90%, 60%, 0)`);
        grad.addColorStop(0.5, `hsla(${hue}, 90%, 60%, ${0.22 * m.aurora})`);
        grad.addColorStop(1, `hsla(${hue}, 90%, 60%, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, h * (0.05 + band * 0.06));
        for (let x = 0; x <= w; x += w / 24) {
          const y = h * (0.12 + band * 0.07) + Math.sin(x / w * 6 + this.seconds * 0.6 + band * 1.7) * h * 0.04;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h * (0.32 + band * 0.05));
        ctx.lineTo(0, h * (0.32 + band * 0.05));
        ctx.closePath();
        ctx.fill();
      }
    }

    if (m.fog > 0.01) {
      // Fog rolls in from the top and bottom, leaving the slab's band clear.
      const clear = FOG_CLEAR_BAND / 2;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      const a = 0.55 * m.fog;
      grad.addColorStop(0, `rgba(214, 224, 236, ${a})`);
      grad.addColorStop(0.5 - clear, `rgba(214, 224, 236, 0)`);
      grad.addColorStop(0.5 + clear, `rgba(214, 224, 236, 0)`);
      grad.addColorStop(1, `rgba(214, 224, 236, ${a * 1.2})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    if (m.rain > 0.01) {
      ctx.strokeStyle = `rgba(190, 215, 255, ${0.45 * m.rain})`;
      ctx.lineWidth = Math.max(1, w / 900);
      ctx.beginPath();
      const count = Math.round(RAIN_COUNT * m.rain);
      for (let i = 0; i < count; i += 1) {
        const d = this.drops[i]!;
        d.y += d.speed * dt;
        d.x += d.speed * dt * windSlant * 0.5;
        if (d.y > 1) { d.y -= 1; d.x = this.random(); }
        if (d.x > 1) d.x -= 1;
        const x = d.x * w;
        const y = d.y * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x - d.length * h * windSlant * 0.5, y - d.length * h);
      }
      ctx.stroke();
    }

    if (m.snow > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * m.snow})`;
      const count = Math.round(SNOW_COUNT * m.snow);
      for (let i = 0; i < count; i += 1) {
        const f = this.flakes[i]!;
        f.y += f.speed * dt;
        f.drift += dt * 1.3;
        f.x += Math.sin(f.drift) * 0.02 * dt + windSlant * 0.03 * dt;
        if (f.y > 1) { f.y -= 1; f.x = this.random(); }
        if (f.x > 1) f.x -= 1;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.size * (w / 1000), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (m.wind > 0.01) {
      const count = Math.round(LEAF_COUNT * m.wind);
      for (let i = 0; i < count; i += 1) {
        const leaf = this.leaves[i]!;
        leaf.x += leaf.speed * dt * (1 + m.storm);
        leaf.y += Math.sin(this.seconds * 2 + i) * 0.08 * dt + 0.03 * dt;
        leaf.angle += leaf.spin * dt;
        if (leaf.x > 1.05) { leaf.x = -0.05; leaf.y = this.random(); }
        if (leaf.y > 1) leaf.y -= 1;
        ctx.save();
        ctx.translate(leaf.x * w, leaf.y * h);
        ctx.rotate(leaf.angle);
        ctx.fillStyle = `hsla(${leaf.hue}, 80%, 48%, ${0.9 * m.wind})`;
        ctx.beginPath();
        const s = w / 120;
        ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Gust streaks.
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.16 * m.wind})`;
      ctx.lineWidth = Math.max(1, w / 700);
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const y = ((i * 0.137 + this.seconds * 0.05) % 1) * h;
        const x = ((i * 0.61 + this.seconds * (0.6 + i * 0.05)) % 1.4 - 0.2) * w;
        ctx.moveTo(x, y);
        ctx.lineTo(x + w * 0.18, y + h * 0.004);
      }
      ctx.stroke();
    }

    if (m.storm > 0.01) {
      ctx.fillStyle = `rgba(10, 14, 30, ${0.25 * m.storm})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(235, 240, 255, ${0.55 * this.flash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
}
