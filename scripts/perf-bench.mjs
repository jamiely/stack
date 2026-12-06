// Tower Stacker frame-time benchmark: a scripted run at the cabinet's 1050x1680 portrait size.
//
//   npm run build && node scripts/perf-bench.mjs [--runs 3] [--uncapped] [--profile] [--dist dist]
//     [--shots dir] [--css 'rule'] [--timeout seconds] [--verbose]
//
// Serves the built game with ?bench (the real game, with the test API exposed), stacks perfect drops
// through its phases and records, per phase, the rAF interval (what the player sees), the CPU time of
// each frame callback, renderer.info and the game shell's DOM size:
//   calm      the first floors, clear sky, a drop every 2.4 s
//   weather   a storm (rain, wind, fog and lightning)
//   ufo       a forced UFO orbit and its swoop at the camera
//   fireworks the floor-20 milestone volley, with a drop every 0.8 s
// --uncapped turns off vsync so the interval shows the real cost instead of rounding up to the display's rate.
// --profile prints the top self-time functions of the last run's fireworks phase.
// --css injects a stylesheet rule, to try a CSS change (say, dropping a blend mode) without a rebuild.
import { spawn } from "node:child_process";
import os from "node:os";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
};
const runs = Number(option("--runs", 3));
const uncapped = args.includes("--uncapped");
const profile = args.includes("--profile");
const shots = option("--shots", null);
const port = Number(option("--port", 4185));
const outDir = option("--dist", "dist");
const width = 1050;
const height = 1680;

const server = spawn("npx", ["vite", "preview", "--outDir", outDir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
});
// npx forks vite; stop the whole group however this script ends.
const stopServer = () => {
  try {
    process.kill(-server.pid);
  } catch {
    // already gone
  }
};
process.on("exit", stopServer);
process.on("SIGINT", () => process.exit(130));
// A run never hangs: give up after --timeout seconds (default 60 per run plus startup).
const limitSeconds = Number(option("--timeout", 60 + runs * 60));
setTimeout(() => {
  console.error(`perf-bench: gave up after ${limitSeconds} s`);
  process.exit(124);
}, limitSeconds * 1000).unref();

// Times every rAF callback (the game loop is the only one) and the interval between frames.
const recorder = () => {
  const raf = window.requestAnimationFrame.bind(window);
  const bench = { recording: false, intervals: [], work: [], last: 0 };
  window.__perfBench = bench;
  window.requestAnimationFrame = (callback) =>
    raf((now) => {
      const start = performance.now();
      callback(now);
      if (!bench.recording) {
        bench.last = now;
        return;
      }
      bench.work.push(performance.now() - start);
      if (bench.last) bench.intervals.push(now - bench.last);
      bench.last = now;
    });
};

const summarize = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  return {
    n: values.length,
    avg: values.reduce((sum, v) => sum + v, 0) / (values.length || 1),
    p95: pick(0.95),
    p99: pick(0.99),
    max: sorted.at(-1) ?? 0,
    over20: values.filter((v) => v > 20).length,
  };
};

const printProfile = ({ nodes, samples, timeDeltas }) => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const parent = new Map();
  for (const node of nodes) for (const child of node.children ?? []) parent.set(child, node);
  const name = ({ callFrame: { functionName, url, lineNumber } }) => `${functionName || "(anon)"} ${url.split("/").pop()}:${lineNumber + 1}`;
  const self = new Map();
  samples.forEach((id, index) => {
    const node = byId.get(id);
    // Native calls are named by their JS caller.
    const caller = node.callFrame.url ? null : parent.get(node.id);
    const key = caller ? `${name(node)} < ${name(caller)}` : name(node);
    self.set(key, (self.get(key) ?? 0) + (timeDeltas[index] ?? 0) / 1000);
  });
  const total = [...self.values()].reduce((sum, v) => sum + v, 0);
  console.log("Top self time during fireworks (ms, % of samples):");
  for (const [key, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) {
    console.log(`${ms.toFixed(0).padStart(7)} ${((100 * ms) / total).toFixed(1).padStart(5)}%  ${key}`);
  }
};

const runOnce = async (page, cdp) => {
  const api = "window.__towerStackerTestApi";
  // Perfect drops keep the tower centred, so a drop at offset 0 is always perfect.
  const dropPerfect = `${api}.placeAtOffset(0)`;
  const stackTo = (floors) =>
    page.evaluate(
      ([target]) => {
        const api = window.__towerStackerTestApi;
        while (api.getState().height < target && api.getState().gameState === "playing") api.placeAtOffset(0);
      },
      [floors],
    );
  const record = async (name, seconds, { every = 0, drive = null } = {}) => {
    if (args.includes("--verbose")) console.error(`[perf-bench] ${name}`);
    await page.evaluate(() => Object.assign(window.__perfBench, { recording: true, intervals: [], work: [], last: 0 }));
    const stats = [];
    const end = Date.now() + seconds * 1000;
    let nextDrive = every ? Date.now() + every : Infinity;
    while (Date.now() < end) {
      if (Date.now() >= nextDrive) {
        await page.evaluate(drive);
        nextDrive += every;
      }
      await page.waitForTimeout(200);
      stats.push(await page.evaluate(() => window.__towerStackerTestApi.getRenderStats()));
    }
    const { intervals, work } = await page.evaluate(() => {
      const b = window.__perfBench;
      b.recording = false;
      return { intervals: b.intervals, work: b.work };
    });
    // --shots <dir>: the last frame of each phase of the first run, for before/after comparisons.
    if (shots && !results.length) await page.screenshot({ path: `${shots}/${name}.png` });
    const max = (key) => Math.max(...stats.map((s) => s[key] ?? 0));
    return {
      name,
      frame: summarize(intervals),
      cpu: summarize(work),
      calls: max("calls"),
      triangles: max("triangles"),
      textures: max("textures"),
      dom: max("domNodes"),
      fireworks: max("fireworksParticles"),
      weather: stats.at(-1)?.weather,
    };
  };

  await page.evaluate(() => window.__towerStackerTestApi.startGame());
  await page.waitForTimeout(1500);
  const calm = await record("calm", 5, { every: 2400, drive: dropPerfect });

  // Floors 12-14 are a storm; wait out the floor-10 milestone volley and the weather crossfade.
  await page.evaluate(() => window.__towerStackerTestApi.startGame());
  await stackTo(12);
  await page.waitForFunction(
    () => {
      const fireworks = window.__towerStackerTestApi.getState().distractions.fireworks;
      return fireworks.activeShells + fireworks.activeParticles === 0;
    },
    null,
    { timeout: 30000, polling: 250 },
  );
  await page.waitForTimeout(2500);
  const weather = await record("weather", 5);

  await page.evaluate(() => window.__towerStackerTestApi.triggerDistraction("ufo"));
  // The forced orbit lasts one revolution (~6.6 s), then the swoop at the camera (~1 s).
  const ufo = await record("ufo", 8.5);

  await stackTo(19);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__towerStackerTestApi.placeAtOffset(0)); // floor 20: milestone volley
  if (cdp) await cdp.send("Profiler.start");
  const fireworks = await record("fireworks", 6, { every: 800, drive: dropPerfect });
  if (cdp) printProfile((await cdp.send("Profiler.stop")).profile);
  return [calm, weather, ufo, fireworks];
};

const results = [];
let gpu = "unknown";
let browser;
try {
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk) => {
      if (String(chunk).includes(String(port))) resolve();
    });
    server.on("exit", (code) => reject(new Error(`preview exited ${code}`)));
  });
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--autoplay-policy=no-user-gesture-required",
      ...(uncapped ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : []),
    ],
  });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(recorder);
  await page.goto(`http://127.0.0.1:${port}/?bench`);
  if (option("--css", null)) await page.addStyleTag({ content: option("--css", null) });
  await page.waitForFunction(() => !!window.__towerStackerTestApi?.getRenderStats);
  gpu = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  // Let the models load and shaders warm up.
  await page.waitForTimeout(3000);
  for (let run = 0; run < runs; run += 1) {
    const cdp = profile && run === runs - 1 ? await context.newCDPSession(page) : null;
    if (cdp) await cdp.send("Profiler.enable");
    const load = os.loadavg()[0];
    results.push({ load, phases: await runOnce(page, cdp) });
  }
} finally {
  await browser?.close();
  stopServer();
}

const fmt = (v) => v.toFixed(2).padStart(6);
console.log(`GPU: ${gpu}  viewport ${width}x${height}  ${uncapped ? "uncapped" : "vsync"}`);
console.log("run load phase     | frame avg   p95    p99    max  >20ms | cpu avg   p95    p99 | calls   tris  tex   dom  fw  weather");
for (const [index, { load, phases }] of results.entries()) {
  for (const p of phases) {
    console.log(
      `${String(index + 1).padStart(3)} ${load.toFixed(1).padStart(4)} ${p.name.padEnd(9)} | ${fmt(p.frame.avg)} ${fmt(p.frame.p95)} ${fmt(p.frame.p99)} ${fmt(p.frame.max)} ${String(p.frame.over20).padStart(5)} | ${fmt(p.cpu.avg)} ${fmt(p.cpu.p95)} ${fmt(p.cpu.p99)} | ${String(p.calls).padStart(5)} ${String(p.triangles).padStart(6)} ${String(p.textures).padStart(4)} ${String(p.dom).padStart(5)} ${String(p.fireworks).padStart(3)}  ${p.weather}`,
    );
  }
}
if (args.includes("--json")) console.log(JSON.stringify({ gpu, results }));
