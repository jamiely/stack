# Tower Stacker

Desktop-first browser and offline Electron versions of the `Tower Stacker` stacking game described in [docs/design.md](docs/design.md) and staged through [plan.md](plan.md).

Feature tracking notes live in [docs/features.md](docs/features.md).

## Current Status

The repo now includes a playable early milestone:

- Vite + TypeScript + Three.js application shell
- Character placement/model prep refactor: `Game.ts` now orchestrates while character-specific loading, async load coordination, normalization, scene-node wiring, and spatial helper math live under `src/game/characters/*` and `src/game/debug/*`
- Offline Electron desktop game with fullscreen launch, bundled model/animation/Draco assets, and Windows portable + NSIS packaging
- Alternating X/Z stack placement with trim-or-miss gameplay
- Combo streak tracking (default target: 8 perfect hits) with live HUD progress
- Recovery rewards at combo milestones: capped slab-growth recovery plus temporary movement slowdown windows
- Lightweight audio + haptics feedback manager (perfect/trim/miss cues) with safe browser capability gating
- V3 distraction framework with deterministic seeded state, level-gated channel activation, runtime toggle/threshold tuning hooks, on-demand debug launch triggers, and V3.3 actor visuals (a yeti that stands on real balcony ledges and leaps between them along collision-checked eased arcs, with a camera slam on each landing, using the selected Model B Quaternius CC0 animated Yeti/Gorilla-style GLB in the Three.js scene with a CSS fallback, UFO full-circuit tower orbit with off-screen fly-off exits toward the player + contrast wash, a lightweight textured Three.js saucer model with bounded world-space sizing/orbit radius plus a CSS fallback if asset loading or WebGL fails, UFO orbit locked to one slab-height above the top floor, an animated CC0 Quaternius bat rendered in the Three.js scene with bounded responsive sizing, camera-readable yaw, a swept orbit envelope kept above the active moving slab, lifecycle observability, and the existing CSS silhouette retained as a loading/WebGL fallback, persistent world-projected rounded-lobe cloud cover with lane-aware depth styling and stack occlusion using camera-relative despawn/recycle lifecycle semantics, tremor pulse, and simulation-driven fireworks with shell launch arcs that now spawn slightly above the current tower top at launch time, primary/secondary burst staging, isotropic burst-direction sampling with reduced particle drag/gravity shaping for a more spherical chrysanthemum silhouette, particle fade/cleanup, and render metadata-backed DOM nodes) plus intermittent tentacle bursts with deterministic purple/green/pink palettes that persist across prior slabs, are resolved once per newly landed slab via deterministic per-placement chance, target camera-visible faces only, and undulate more strongly)
- V4.1 structural integrity telemetry with deterministic center-of-mass approximation, `stable/precarious/unstable` tiering, and precarious camera wobble feedback
- V4.2 collapse fail sequence: hard misses trigger a deterministic tower-topple presentation with failure camera pullback, a finer cube-like voxelized tower explosion burst (including still-visible landed slabs and trimmed debris pieces, with voxel budget distributed so upper slabs are still represented and off-screen slabs culled beyond roughly two block-heights), and collapse feedback cues
- V5.1 performance/scalability pass: distant slab archival into static chunk proxies, distraction LOD throttling, strict debris pooling/caps, and runtime perf diagnostics
- Upward camera follow with frame-rate-independent smoothing + eased look-target tracking + tunable framing offset/focal Y offset (with camera height now independent from focal-point offset), score/player-built-height HUD (excluding prebuilt starter slabs), impact flash + configurable placement shake feedback, tremor pulses with subtle Y-camera shake, slabs spawning near the top footprint (over the previous slab when wide, minimum clearance when thin), vertically centered 3D window façades (body frames, protruding sills, deterministic per-side count variation, one consistent style per slab, rectangular/pointed-gothic/rounded-gothic/planter/shuttered/bay variants), stronger edge clearance (with a minimum edge distance plus half-window edge padding) and centered anti-gapping spacing, deterministic shutter color variation, occasional darker slab-hue trim variants, animated lower ledges that expand in after placement and vary from 25–100% span, dancer spawning gated by a deterministic 50% per-ledge chance, and a dancing character (Remy/Timmy/Amy/AJ) loaded from a cast asset pool (`assets/remy_character_t_pose.glb`, `assets/timmy_tiny_webp.glb`, `assets/amy_tiny_webp.glb`, `assets/aj_tiny_webp.glb`) with an animation clip from (`assets/remy_hip_hop_animation_inplace.glb`, `assets/house_dancing_inplace.glb`, `assets/chicken_dance_inplace.glb`, `assets/ymca_dance_inplace.glb`) rerolled on each new on-screen appearance with immediate-repeat prevention (character picks still advance in strict next-up rotation through the full cast before repeating, even across run resets), (with `SkeletonUtils.retargetClip(...)` fallback when needed) and played in ping-pong loop mode to avoid non-seam loop pops, and anchored to a visible ledge with automatic sizing by slab height (active dancers now stay on their current ledge until that ledge exits the viewport, very wide ledges at 75%+ span still host a two-dancer pair using the next two characters in rotation (always distinct), auto-orients to the best up-axis for non-Y-up exports, disables mesh frustum culling for reliability, falls back to top-slab placement only when no ledge anchor exists at all, and is temporarily hidden only when tentacle bursts are active on that same ledge face to avoid clipping), decorative windows/eaves/weathering constrained to camera-facing sides, always-on scalloped eave trims on all visible sides with seam-sealed corners (flush spans + tiny corner seal pieces) to avoid both corner gaps and spikes, bottom-half weathering on landed slabs (including prebuilt starters), deterministic slab facade styles (smooth/brick/siding), a gradual/eased day-night cycle (night → dawn → early morning → noon → evening → sunset → night) with smoother animated background blending, a subtle nighttime star field, and a noon-weighted camera flare that strengthens toward midday and tracks near the stack center, and falling debris
- Runtime debug panel for gameplay tuning, gated behind `?debug`
- Vitest unit test setup with 90%+ enforced coverage on non-rendering code (logic modules + non-rendering runtime services such as debug config and feedback orchestration)
- Playwright coverage for autostart boot flow, keyboard + pointer stops, miss/restart flow, deterministic test stepping, runtime debug tuning updates, and a canonical deterministic fireworks chrysanthemum screenshot gate
- Deterministic test mode (`?test`) with a guarded `window.__towerStackerTestApi` control surface for stepping, scripted placement setup, combo-state inspection, recovery telemetry, feedback telemetry, distraction-state/actor-visual assertions (including per-cloud diagnostics with id/position/lane/recycle metadata, fireworks lifecycle counters + cap/drop counters, and step-gated updates when paused), integrity telemetry assertions, collapse-state assertions, and performance diagnostics assertions
- Git hooks for unit tests on commit and Playwright on commit/push

## Development

```sh
npm install
npm run dev
```

The dev server runs on `http://127.0.0.1:4173`.

## Scripts

- `npm run dev`: start the Vite dev server
- `npm run build`: type-check and produce a production build
- `npm run check`: run TypeScript type-checking only
- `npm run test`: run Vitest once
- `npm run test:unit`: run the unit suite used by pre-commit
- `npm run coverage`: enforce the non-rendering-code coverage threshold
- `npm run test:e2e`: run the Playwright suite used by pre-commit and pre-push
- `npm run build:electron:web`: type-check and bundle desktop web assets
- `npm run electron:start`: build and launch the offline desktop game
- `npm run electron:dev`: run Vite hot reload inside Electron
- `npm run electron:smoke`: exercise actual WebGL startup, offline model/animation/Draco loading, keyboard placement, and audio; save `dist_electron/electron-smoke.png`
- `npm run build:electron:win`: package Windows x64 portable + NSIS executables
- `node scripts/perf-bench.mjs [--runs 3] [--uncapped] [--profile] [--shots dir]` (after `npm run build`): frame-time benchmark at the cabinet's 1050x1680 over a calm stack, a storm, a UFO orbit and swoop, and the floor-20 fireworks volley; prints frame avg/p95/p99, frames over 20 ms, frame-callback CPU time, draw calls, triangles, textures and DOM size per phase. `?bench` exposes the test API on the real game (no test-mode pause or seed) for it. Benchmark when the machine is quiet: the table prints the 1-minute load
- Static legal texts live only in `third-party-notices/`; Vite copies them to `dist/third-party-notices/` and electron-builder copies them outside ASAR to `resources/third-party-notices/`. The `afterExtract` hook captures both exact target Electron/Chromium notices before electron-builder removes macOS archive-root legal files; `afterPack` places them inside app resources and fails if either is missing. Character/dance provenance remains unresolved; notices do not clear publication.

## Controls

- Runs start automatically on load; the `Tower stacker` title briefly appears centered (sized to fit narrow portrait screens), then eases out to the left
- `Space`/`Enter` on key release, mouse click, or tap while playing: stop the moving slab
- During `game_over`, gameplay input (`Space`/`Enter` release, click, or touch in the play area) immediately restarts the run (no restart button)
- A score that makes the local top 10 opens initials entry first: tap for the next letter, hold 0.35 s to lock it; after 10 s idle the initials save as shown. The table is shown on the game-over card and in the idle attract cycle, and `Hi Score` in the HUD shows the saved best (or your score once it beats it)
- In Electron, the window opens maximized to fill the display it starts on, portrait or landscape; launch with `--fullscreen` to start fullscreen. `F11` toggles fullscreen, `Escape` exits, and closing the window quits the game
- On a tall (portrait) window, such as a cabinet monitor rotated vertically, the camera widens its vertical field of view so the tower and the slab's full travel stay in frame; landscape framing is unchanged
- Visit `/?debug` to expose the runtime tuning panel; use the panel's `Hide debug` / `Show debug` button to collapse it on constrained mobile viewports
- In debug mode, additional diagnostics appear: the top-bar status card plus overlay body/renderer details
- Add `?test` (or `?testMode`) for deterministic test mode; add `&paused=0` to auto-run instead of booting paused; optional `&seed=<int>` drives deterministic seeded distraction/simulation state and is surfaced through test-state snapshots
- Debug panel controls: tune camera (height/distance/lerp + framing offset + focal-point camera Y offset), block dimensions (width/length) plus slab height (default 3.0 with a 1.0–5.0 runtime range so 3.0 sits at slider center; dimension/prebuilt-level edits rebuild the world immediately for live visual feedback) with a `Normalize W/L/H` quick action, a motion control that resumes paused deterministic links (`Resume Simulation`) or toggles live block motion (`Pause Block Motion` / `Resume Block Motion`) for inspecting placements, dancer placement controls (rotation on X/Y/Z and translation on X/Y/Z, now mapped directly so slider values reflect the applied transform, with per-character normalization defaults (`Remy: Rot Y=-9, Rot X=-7, Rot Z=89`; `Timmy: Rot Y=-180, Rot X=180, Rot Z=180`; `Amy: Rot Y=-180, Rot X=180, Rot Z=180`; `AJ: Rot Y=-180, Rot X=180, Rot Z=180`; all use `Move Y=0`) plus `Reset Remy Placement`, model-lab toggles for spatial helpers/top-placement fallback, and `Overhead Ledge View` for green-ledge/red-character top-down placement inspection), movement speed/ramp, perfect tolerance, combo target, recovery growth/slowdown behavior, audio/haptics enablement, distraction toggles/thresholds/speed, fireworks simulation controls (launch interval min/max, shell speed min/max, shell gravity, shell trail ticks min/max, secondary delay min/max, particle lifetime min/max, primary/secondary particle counts, ring bias, radial jitter, vertical bias, speed jitter, and active-particle cap with relationship sanitization), cloud simulation controls (count `0–12`, drift speed with explicit zero-drift support, spawn-above/despawn-below lifecycle bands with sanitization + minimum separation), launch distraction channels on demand (tentacle/gorilla/tremor/ufo/bat/contrast/clouds/fireworks), day/night cycle duration, integrity thresholds/wobble strength, collapse duration/tilt/pullback/drop, quality preset + auto fallback + frame budget, archival/LOD/debris perf knobs, starting stack size (default raised so base extends below screen), debris lifetime, placement shake amount, and grid visibility (now off by default); default fireworks morphology/count values are pre-tuned for the chrysanthemum profile (`41/10` primary/secondary with `ring 0.75`, `radial jitter 0.5`, `vertical bias -0.25`, `speed jitter 0.4`), and fireworks rendering maps simulation shell/particle IDs and stages to DOM metadata for deterministic E2E assertions
- HUD includes a combo card (`current/target`) so perfect streak progress is visible even outside debug mode

## Notes

- The Playwright path supports environments where WebGL is unavailable by degrading to a non-WebGL fallback while preserving the HUD and interaction surface.
- Character loading supports Draco-compressed GLTF assets when present; this repo serves decoders from `public/draco/` and the runtime uses `import.meta.env.BASE_URL + "draco/"` for `DRACOLoader`.
- Fireworks visual-regression workflow: the canonical gate is `fireworks chrysanthemum canonical snapshot remains stable` (seed `42`, first primary burst transition + 2 paused ticks). Run it in isolation with `npm run test:e2e -- tests/e2e/fireworks.spec.ts -g "fireworks chrysanthemum canonical snapshot remains stable"`; refresh the baseline intentionally with `npx playwright test tests/e2e/fireworks.spec.ts -g "fireworks chrysanthemum canonical snapshot remains stable" --update-snapshots`.
- Local hooks can be enabled with `git config core.hooksPath .githooks` if they are not already configured.
- `.github/workflows/deploy-pages.yml` publishes the built site to GitHub Pages from `main` and builds with a repository-name base path so project Pages URLs resolve assets correctly.

## Privacy checks

Run `node scripts/privacy-check.mjs` to check tracked HEAD source for private paths, machine identities, and agent scratch. CI also runs pinned Gitleaks against fetched history. Ignored local files are not audited by the privacy check.

## Desktop Packaging

Run `npm run electron:start` for the offline game or `npm run electron:dev` for hot reload.

On Windows:

```sh
npm ci
npm run build:electron:win
```

Artifacts:

- `dist_electron/Tower-Stacker-0.1.0-win-x64-portable.exe`
- `dist_electron/Tower-Stacker-0.1.0-win-x64-setup.exe`

For LaunchBox, use the portable executable directly, without an emulator, and pass `--fullscreen` as its command-line argument. Without it the game opens as a maximized window sized to the display; `F11` toggles fullscreen, and `Escape` returns to the launcher.

`.github/workflows/release-electron.yml` builds and smokes the Windows app and uploads executables. Publishing is paused pending the public-release audit. After approval, a manual dispatch with `release_approved` enabled can publish a rolling `latest` prerelease from `main` or a versioned release from a selected `v*` tag.

Bundled assets use the local standard/secure `stack://app` protocol so GLTF fetches and Draco workers work offline without enabling Node integration or disabling the renderer sandbox. The smoke checks normal startup before entering deterministic test mode, which intentionally skips character preloading.
