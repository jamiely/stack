# Tower Stacker Features

This document tracks implemented gameplay features and notable behavior decisions for the browser and Electron desktop implementations.

## Core Gameplay

- Alternating slab movement axes by level (`X` then `Z` then `X`...)
- New active slabs now spawn closer to the top slab footprint: they begin sliding over the previous block when it is wide enough, but still enforce a minimum spawn clearance when the tower top gets thin so timing remains readable
- Stop-and-trim placement logic with three outcomes:
  - `perfect` (within tolerance, preserves target footprint)
  - `landed` (partial overlap, trims active slab)
  - `miss` (no overlap, game over)
- Score pays the streak: a trimmed drop scores 1, a perfect 1 plus its streak (x1 = 2, x2 = 3 … capped at 6); every drop pops its `+N` under the streak counter
- Height display tracks only player-built floors and excludes prebuilt starting stack slabs
- Combo HUD tracks perfect streak progress (`progress/target` toward the next reward, default target `3`)
- Perfect hits increment combo while partial trims/misses reset it
- Recovery reward (`SUPER SIZE!`) triggers at every combo milestone of every streak (default every `3` perfect hits in a row; a broken streak starts counting again), with a wide flash ring, confetti, an edge flash and a rising power-up sound:
  - applies capped slab growth toward base dimensions
  - enables temporary movement slowdown for a configurable number of floors
- Audio + haptics feedback manager emits distinct cues for `perfect`, `landed`, and `miss` outcomes with browser-safe capability gating
- Runs start immediately on load; a brief `Tower stacker` title card appears at boot and eases out left
- Restart-after-failure is handled by direct gameplay input (`Space`/`Enter` release, click, tap) from `game_over` without a dedicated restart button; a restart always builds a fresh tower with score, combo and initials entry reset
- High scores (Glowfall-style): a top-10 table saved in `localStorage` (`tower-stacker-scores`). A qualifying run opens one-button initials entry: tap = next letter, hold 0.35 s = lock it, held-key repeats are ignored, and after 10 s idle the initials lock as shown. The game-over card shows the table (latest entry highlighted), and after 20 s idle it rotates an attract cycle of title, high scores and how-to-play pages. The HUD's `Hi Score` shows max(saved best, current score)
- Juice pass ("Juice it or lose it"): every drop slams with a base-pivoted squash and stretch, a short hit-stop, a downward camera punch, dust puffs along every seam edge and a layered synthesized thunk whose pitch climbs a pentatonic scale with the perfect streak. Trimmed drops crack chips off the cut edge with a crunch; the overhang tumbles away with spin and shatters into shards a couple of floors down. Perfects add a flash ring, a stamp (`PERFECT!`, `AMAZING!` from x5, `UNSTOPPABLE!` from x10), a sparkling chime, a growing and shaking streak counter (x2, x5, x10 tiers), confetti from x5 and a window-light wave down the tower. Near-misses (a quarter or less of the slab survives) stamp `CLOSE ONE!` with a yelp. A trimmed drop or a hard miss wipes any stamp still animating from the previous drop, so a `PERFECT!` never lingers over the drop or collapse that broke the streak. Dancers hop on perfects and shiver on near-misses; the yeti does the same around its feet so it stays grounded. Every tenth floor zooms the camera out with a fanfare, fireworks, a confetti burst and an `N FLOORS!` stamp. A miss collapses the tower in slow motion with a rumble and a heavy camera punch, then the score counts up with rising ticks; a new top score adds a `NEW RECORD!` stamp, a confetti storm, fireworks and the synthesized Ode to Joy choir-and-orchestra finale. Restart clears all of it. Stamps are sized from the narrow side so the longest fits 9:21 portrait
- Big text (boot title, game-over titles, score, initials, table) scales with the narrower viewport side so it fits portrait cabinets (checked at 1050x1680, 720x1280 and 9:21)
- V3 distraction framework runs as a deterministic side-channel (seeded + level-gated) without mutating trim/placement math
- V3.3 actor layer now renders a yeti that stands on real balcony ledges near the top of the tower: its ground point sits on the ledge top (feet measured on the GLB's Idle/Jump/Jump_Land clips), its back keeps a clearance from the facade so windows, sills and eaves never pass through it, and it renders opaque with depth writes once faded in. It drops in from above, idles, and when a higher settled ledge comes into frame leaps up along an eased arc swung out from the facade, planned against the slab bodies, ledge floors and lips with a safety margin, playing Jump → Jump_Idle → Jump_Land; each touchdown triggers a small camera slam. Ledges occupied by dancers or tentacles are skipped. It is backed by the selected Model B Quaternius CC0 animated Yeti/Gorilla-style GLB in the Three.js scene while the original CSS silhouette remains only as a loading/WebGL fallback; a UFO that can complete a full tower orbit and then flies off-screen toward the player in Z instead of popping out when deactivating (with contrast-wash flashes), persistent front-layer cloud cover (including mid-screen occluders) with distraction-driven intensity boosts, intermittent tentacle bursts (now with deterministic purple/green/pink palettes) that persist on previously affected slabs instead of being replaced on each new placement and are resolved once per newly landed slab via deterministic per-placement chance, and simulation-driven fireworks with staged shell launch/primary/secondary/fade lifecycles plus isotropic burst-direction sampling and reduced particle drag/gravity shaping for a more spherical chrysanthemum silhouette; default fireworks morphology/count tuning now ships in a chrysanthemum-biased profile (`primary=48`, `secondary=8`, `ringBias=0.2`, `radialJitter=0.2`, `verticalBias=0.08`, `speedJitter=0.14`)
- Tentacle bursts are decided immediately when each new slab lands (deterministic per-placement chance), spawn only on camera-visible slab faces, and animate with stronger vertical wave undulation as they extend
- UFO orbit altitude follows a raised path above the moving active slab, keeping the full bobbing saucer clear of the block instead of crossing its center plane. The actor uses an optimized low-poly textured `Flying Saucer A` GLB in the Three.js scene, with bounded model width, a tighter world-space orbit, and a capped world-Y lag after its start level so the craft drifts lower on screen as the camera climbs instead of staying pinned to one viewport band. Its textures, lightweight materials, and transparent fade shader are warmed before the model becomes ready to prevent a first-appearance frame hitch. The original CSS saucer remains as a fallback when WebGL, asset loading, or GPU warmup is unavailable, and default UFO start-level tuning remains low enough to appear in normal runs.
- The bat channel uses Quaternius's CC0 `Animated Monsters` bat as a self-contained, texture-free GLB. Its named `Bat_Flying` clip runs through a dedicated mixer while existing deterministic orbit state remains authoritative; runtime normalization now keeps the bat smaller than the UFO, the model yaws toward the camera for a readable silhouette, and its capped world-Y-lagged flight band is projected lower in the foreground below the UFO while keeping the real animated envelope separated from the active moving slab by foreground depth clearance. Transparent fades retain depth testing, and `data-model-state`/`data-model-visible` expose lifecycle state to E2E tests. The prior CSS bat remains visible during loading and after any WebGL/asset warmup failure.
- Structural integrity telemetry computes a deterministic tower center-of-mass approximation and classifies `stable`/`precarious`/`unstable` tiers against tunable thresholds
- Collapse fail sequence triggers on hard misses, applying deterministic fallback toppling visuals, failure camera pullback, and collapse feedback cues
- V5.1 performance layer archives distant slabs into static chunk proxies, applies distraction LOD throttling, and enforces strict debris pooling/active caps through runtime quality controls

## Visual and Camera Behavior

- Placement diagnostics include a read-only overhead inspection camera and exact target-ledge material isolation; switching to that camera preserves the same character pair, transforms, and ledge anchors even on portrait mobile viewports, so side/overhead screenshots prove one unchanged scene.
- Camera follows landed tower height (instead of the just-spawned active slab) with configurable distance/lerp plus a tunable framing offset, frame-rate-independent damping, and a smoothed look target so post-placement climbs feel fluid even during frame-time spikes; startup framing applies a short-lived lift so the initial stack starts lower in the viewport and then eases toward normal framing as floors are added, and `Camera Height` now adjusts eye elevation independently from the focal-point `Camera Y` offset
- Portrait mobile viewports (aspect ratio `<= 0.75`) add six units of camera pullback, using effective distance 18 with the default tuning, while desktop and landscape viewports retain the default distance 12
- Viewports narrower than square (vertical cabinet monitors, phones) widen the vertical field of view so the horizontal view matches a square viewport, keeping the tower and the slab's full travel on both axes in frame; landscape keeps the 50° FOV, and the FOV follows each resize
- The Electron window opens maximized to the primary display, portrait or landscape; `--fullscreen` launches it fullscreen and `F11` toggles fullscreen
- Successful placements trigger a brief impact flash pulse plus a configurable camera shake burst (`Placement Shake` debug control); tremor pulses include a subtle vertical camera component
- Rendering cost: each floor's window decor (frames, glass, sills, shutters, planters) is built as parts and baked into one mesh per material, so a 20-floor tower draws about 200 calls a frame instead of about 900; screen size is read on resize (ResizeObserver) instead of every frame, which forced a layout per frame
- Active distraction channels drive visible actors (gorilla, Three.js UFO and animated bat models with CSS fallbacks, cloud layer, fireworks), contrast wash intensity, and camera tremor pulse effects; cloud rendering is world-projected so vertical cloud position tracks world space instead of appearing pinned to screen coordinates, and the cloud adapter maps deterministic lane/variant metadata to rounded-lobe silhouettes with subtle front/back depth styling.
- The runtime debug panel has an accessible `Hide debug` / `Show debug` control so debug mode remains usable on mobile without permanently covering the playfield.
- Fireworks rendering now uses a simulation-to-DOM adapter (`.distraction-fireworks__entity`) that stamps deterministic metadata (`data-fireworks-kind`, `data-fireworks-entity-id`, `data-fireworks-shell-id`, `data-fireworks-stage`) for shell/particle lifecycle assertions, guarantees expired entities are removed from the layer (each entity keeps its node while it lives instead of the layer being rebuilt every frame, and its trail is one gradient streak rather than stacked blurred shadows), and spawns each launch slightly above the current tower top in world space (captured at launch time)
- Cloud lifecycle is simulation-driven and camera-relative (despawn below threshold, recycle above camera spawn band) with deterministic in-place recycle metadata; by default tuning keeps on-screen coverage while enabled, but cloud count debug controls can intentionally reduce the layer to zero nodes.
- Precarious integrity tier introduces deterministic camera wobble scaled by configurable instability strength
- Active collapse sequence applies deterministic tower tilt/drop presentation and camera pullback progression
- Collapse now also spawns a deterministic voxelized explosion burst from landed tower slabs for game-over presentation plus any still-visible trimmed debris pieces from earlier cuts (excluding the final unplaced missed slab); voxels are generated with more even cube-like sizing, distributed across slab heights so upper blocks remain represented, and capped to slabs within roughly two block-heights outside the current screen bounds
- Trimmed overhang pieces become animated debris and despawn by lifetime/threshold
- Debris pieces inherit the parent slab color, push away from the tower with deterministic lateral motion, tumble over the cut edge with deterministic spin, and shatter into shards with a glassy crunch a few floors below where they were cut
- Landed (non-active) slabs (including the prebuilt starting stack) add procedural 3D window facades with body-framed windows and protruding sills, deterministic per-side window-count variation, one deterministic style per slab (no mixed styles on a single block), and style variants for rectangular, pointed gothic, rounded gothic, planter-box, shuttered, and bay windows while keeping windows vertically centered; window generation skips too-narrow faces, enforces stronger edge clearance (including a minimum edge distance and a half-window edge padding guard) so windows stay away from block edges, clamps pair spacing to avoid excessive gaps while keeping the set horizontally centered, enforces shutter spacing so shutters never overlap, varies shutter colors per slab, and occasionally switches trim/sill palettes to darker slab-hue accents
- Newly landed slabs now also spawn a dedicated lower ledge/balcony strip on a visible face; ledges animate in from narrow to full configured size and deterministically vary from 25% to 100% of the face span, and dancer spawning is gated per ledge by a deterministic 50% chance. Active dancers remain anchored to their current ledge until that ledge leaves the viewport, then reroll onto the next eligible ledge. Character selection advances through `assets/remy_character_t_pose.glb`, `assets/timmy_tiny_webp.glb`, `assets/amy_tiny_webp.glb`, and `assets/aj_tiny_webp.glb` in strict next-up session rotation (full cast coverage before repeats, even across run resets), while animation selection randomizes across `assets/remy_hip_hop_animation_inplace.glb`, `assets/house_dancing_inplace.glb`, `assets/chicken_dance_inplace.glb`, and `assets/ymca_dance_inplace.glb` with immediate-repeat prevention on consecutive appearances. Ledges with width ratio >= `0.75` still place a two-character pair instead of one, and the pair uses the next two entries from that rotation (always different); clip playback retains retarget fallback support, strips animated bone-scale tracks and non-root bone-position tracks before playback to prevent limb-stretch artifacts across mixed-cast clips, ping-pong looping to smooth non-seam boundaries, auto-orientation to the best detected up-axis for non-Y-up model exports, disabled mesh frustum culling for reliability, fallback to top-slab placement only when no ledge anchor exists at all, balcony ledges are deepened enough for the full cast footprint to visibly read as standing on the shelf from front and side orientations, Amy and AJ keep zero model-space horizontal correction so their visible meshes remain centered on the logical lane anchor, placement moves dancers outward from the wall and lowers the contact point onto the balcony top surface, and temporary hide behavior only when tentacle bursts are present on that same ledge face to avoid clipping
- Decorative windows/eaves/weathering and tentacle bursts are all limited to camera-facing sides
- Character loading/normalization/placement helpers are now split out of `Game.ts` into focused `src/game/characters/*` modules so placement, scale, retargeting, and async load-coordination bugs can be debugged without reopening the main runtime monolith
- Character ledge placement keeps each cast member horizontally centered while applying only a shallow outward depth bias across the cast, so even minimum-width balconies retain balanced front/back support instead of visually stranding dancers near the outer edge. Two-character eligibility is resolved from the selected ledge's width metadata before character selection, and two-character lanes use a tighter center spread clamped against the scaled character support footprint; if that ledge cannot safely support both footprints, placement falls back to one centered dancer. Amy's animated pose is grounded every simulation tick against her actual visible foot position, using one precise mesh calibration followed by cached foot-bone anchors, so jump/bob keyframes cannot leave her floating above the balcony without imposing a per-frame full-mesh scan. Narrow mobile viewports ease the camera target toward far-right dancers so the corrected side-ledge position stays fully on-screen. The deterministic mobile placement test now also enforces the apparent ledge-end inset, and the model lab retains an overhead camera plus green-ledge/red-character debug materials for verification.
- Landed slabs can also render scalloped eave trims near top edges for arcade-style architectural variation, on all visible sides, with flush edge spans plus tiny corner seal pieces to close seam gaps while avoiding sharp corner spikes
- Landed slabs can render deterministic randomized bottom-half weathering overlays to add façade wear variation
- Slab color palette varies by slab level (hue progression), and slab facade finish now deterministically alternates between smooth, brick, and siding variants
- A continuous, eased day/night lighting cycle modulates sky and ambient/directional light through gradual phases (night → dawn → early morning → noon → evening → sunset → night) with frame-smoothed background color blending between states, plus a subtle fixed-screen star field (mixed star sizes) that fades in at night and recedes through daylight, and a noon-weighted camera flare overlay that intensifies near midday and tracks near the stack center
- **Color stability rule:** a slab keeps its color when it transitions from active to landed (no post-placement recolor)

## Input

- Keyboard: `Space` / `Enter` on **key release** to place the active slab
- Pointer: click/tap on play area
- While in `game_over`, direct gameplay input (`Space`/`Enter` release or touch/click in the play area) immediately starts a fresh run (no visible restart button)
- Input is blocked when interacting with overlay/debug controls
- Touch input is handled explicitly for mobile `touchstart` and desktop pointer paths
- Electron launches fullscreen; `Escape` exits, `F11` toggles fullscreen, and closing the window quits on every OS

## Debug Controls (`?debug`)

Debug mode also enables developer-facing HUD/overlay diagnostics that are hidden in normal gameplay:

- Top HUD `Status` card (`status-message`)
- Menu overlay descriptive body copy and renderer status line

Runtime tuning panel includes:

- Camera: height, distance, lerp, framing offset, and focal-point Y offset (`Camera Y`)
- Slab dimensions: block width, block length, slab height (default 3.0; runtime range 1.0–5.0 so the default is centered) with immediate visual world rebuild while sliders change
- Motion: range, base speed, speed ramp
- Placement: perfect tolerance, combo target length
- Recovery rewards: growth multiplier, slowdown factor, slowdown floors
- Feedback: audio enable toggle, haptics enable toggle
- Distractions: global enable, per-layer toggles (tentacle/gorilla/tremor/ufo/contrast/cloud/fireworks), deterministic motion speed, level-start thresholds for tentacle/gorilla/ufo/cloud/fireworks gating, fireworks simulation controls (launch interval min/max, shell speed min/max, shell gravity, shell trail ticks min/max, secondary delay min/max, particle lifetime min/max, primary/secondary particle counts, ring bias, radial jitter, vertical bias, speed jitter, and active-particle cap with min/max relationship sanitization), cloud-specific simulation controls (count, horizontal drift speed including explicit zero-drift, spawn-above band, despawn-below band with ordered sanitization and minimum separation), and on-demand launch buttons for each distraction channel
- Integrity: precarious threshold, unstable threshold, and camera wobble strength
- Collapse: fail-sequence duration, tilt strength, camera pullback distance, and drop distance
- Performance: quality preset (`0` low / `1` medium / `2` high), auto-quality toggle, frame-budget target, archival keep-level/chunk sizing, distraction LOD near/far distances, active debris cap, and debris pool limit
- Setup: prebuilt starting levels (default raised so the base extends below the bottom screen edge) plus `Normalize W/L/H` quick action to unify block width/length/height
- Block motion: `Pause Block Motion` / `Resume Block Motion` debug action to freeze the active slab path for close placement inspection
- Dancer placement: runtime rotation controls on all axes (X/Y/Z) plus translation controls on all axes (X/Y/Z) now map directly to the applied transform with per-character normalization defaults (`Remy: Rot Y=-9, Rot X=-7, Rot Z=89`; `Timmy: Rot Y=-180, Rot X=180, Rot Z=180`; `Amy: Rot Y=-180, Rot X=180, Rot Z=180`; `AJ: Rot Y=-180, Rot X=180, Rot Z=180`; all use `Move Y=0` so feet stay anchored to ledges), a `Reset Remy Placement` action for rapid model anchoring/orientation tuning, and model-lab toggles for `Show Spatial Helpers`, `Force Top Placement Lab`, plus `Overhead Ledge View` so manual QA can inspect placement/bounds/contact points without editing code
- Atmosphere: configurable day/night cycle duration
- Effects: debris lifetime and placement camera shake amount
- Scene: grid visibility (off by default)

## Deterministic Test Mode (`?test` or `?testMode`)

- Test mode can start paused by default
- `&paused=0` starts test mode unpaused
- `&seed=<int>` sets deterministic seeded simulation/distraction state (active-slab spawn placement is geometry-driven and seed-independent)
- Fixed-step size is configurable via query (`step`), clamped for safety
- Guarded test API is exposed at `window.__towerStackerTestApi`

### Exposed Test API

- `startGame()`
- `stopActiveSlab()`
- `restartGame()`
- `returnToTitle()`
- `applyDebugConfig(config)` (partial patches supported; in paused deterministic mode, cloud/distraction simulation effects apply on the next `stepSimulation(...)`)
- `applyRemyDebugConfig(config)` for direct placement/rotation patching in tests
- `applyModelLabState(state)` for toggling spatial helpers, forced top-placement lab mode, and overhead ledge inspection camera mode; high-contrast placement inspection colors the character's exact attached ledge green while neutralizing every other ledge and slab (falling back to the highest ledge only when no anchor exists), keeping normal and overhead captures tied to the same support
- `stepSimulation(steps?)`
- `setPaused(paused)`
- `setActiveOffset(offset)`
- `placeAtOffset(offset)`
- `getState()` (includes level, last placement outcome, top slab dimensions, combo state `{ current, best, target, rewardReady }`, recovery state `{ rewardsEarned, slowdownPlacementsRemaining, speedMultiplier }`, feedback state `{ audioEnabled, hapticsEnabled, audioSupported, hapticsSupported, audioUnlocked, eventsTriggered, audioEventsPlayed, hapticEventsPlayed, lastEvent }`, distraction state `{ enabled, level, active, signals, visuals, clouds[], fireworks }` where each cloud diagnostic includes `{ id, x, y, z, lane, recycleCount }` and fireworks diagnostics include lifecycle/cap counters `{ tick, elapsedSeconds, activeShells, activeParticles, launches, primaryBursts, secondaryBursts, cleanupEvents, droppedSecondary, droppedPrimary, maxActiveParticles }`, integrity state `{ tier, normalizedOffset, wobbleStrength, centerOfMass, topCenter, offset }`, collapse state `{ active, trigger, progress, cameraPullback, completed }`, performance state `{ qualityPreset, frameTimeMs, averageFrameTimeMs, activeObjects, visibleSlabs, archivedSlabs, archivedChunks, debrisActive, debrisPooled, distractionLod }`, model-lab state `{ enabled, showSpatialHelpers, forceTopFallback, overheadInspectionView }`, spatial debug snapshots for primary/secondary characters including bounds/helper/node transforms/anchor diagnostics, and test-mode metadata including paused state/seed)

## Automated Verification

- Unit tests cover non-rendering modules (trim/spawn/oscillation/feedback/distraction/integrity/performance/recovery/collapse/ledge/window-layout/decor/remy-appearance/runtime-control logic, character placement math, model normalization/config validation, scene-node wrapper wiring, animation clip resolution/retarget fallback, and character-view transform application, plus non-rendering runtime services such as feedback orchestration)
- Playwright end-to-end tests cover:
  - Title boot autostart flow with intro title-card exit animation
  - Debug-panel and status-surface query gating
  - Test-mode API exposure and deterministic single-step advancement
  - Test-mode paused boot defaults and `paused=0` auto-run override
  - Keyboard keyup + pointer/touch stop input paths
  - Immediate restart from `game_over` using gameplay input (`Space`/touch)
  - Miss transition to game over and restart reset behavior
  - Runtime debug-speed tuning affecting active slab movement
  - Scripted deterministic placement sequences via test API
  - Combo milestone sequence triggering recovery growth + slowdown with HUD + test-state verification
  - Debug streak/recovery tuning changing runtime reward behavior
  - Audio/haptics toggle gating for runtime feedback emission
  - Distraction framework level-gating + runtime global toggle behavior
  - Gorilla/UFO/bat/cloud actor rendering activation, 3D model lifecycle visibility, and continued trim correctness while distractions are active
  - Debug on-demand distraction launch buttons forcing each channel (including bat and fireworks) active for a short runtime window
  - Deterministic integrity telemetry transitions (`stable` → `precarious` → `unstable`) through scripted placements
  - Deterministic collapse trigger from unstable integrity without requiring a hard miss
  - High-start-stack performance smoke with archival/quality toggles and responsive input assertion
  - Deterministic scripted outcomes preserved with optimization toggles enabled
  - Fireworks render adapter regression coverage for metadata staging, expired-node cleanup, 30s cap/degradation stress bounds, and a canonical deterministic chrysanthemum screenshot gate (seed `42`, first primary-burst transition + 2 paused ticks, `threshold: 0.12`, `maxDiffPixels: 180`)
  - Character placement model-lab coverage for top-down red-character/green-ledge support, outward wall clearance, front-edge safety, and per-character ledge-footprint coverage, including every character on both front and right-side ledges from regular game spawning
  - Mobile-sized touch/tap stop input path
- Unit coverage threshold is enforced at 90% for non-rendering code
- Full regression closure command set for this milestone: `npm run test:unit`, `npm run test:e2e`, `npm run coverage`, and `npm run build` (all must pass before merge)

## Desktop Packaging

- Web builds and readable desktop extraResources include canonical `third-party-notices/` texts for THREE, exact Draco 1.5.6, the saucer and Quaternius assets; other character/dance provenance remains explicitly unresolved
- Desktop afterExtract captures both legal files from the extracted target Electron runtime before macOS cleanup; afterPack places them inside app resources, failing on missing files

- Offline desktop assets are served through the local standard/secure `stack://app` protocol, including GLTF models/animations and Draco WASM/blob workers
- Renderer uses sandboxing, context isolation, and no Node integration; new windows, external navigation, and permission requests are denied
- Windows x64 portable executable and NSIS installer are generated by `npm run build:electron:win`; the portable executable can be launched directly by LaunchBox
- `npm run electron:dev` supports Vite hot reload inside the desktop window
- `npm run electron:smoke` exercises normal model/animation loading and WebGL rendering, then existing deterministic-mode keyboard placement and synthesized audio; captures a screenshot under `dist_electron/`
- The Windows release workflow uploads executable artifacts and publishes `latest` prereleases from `main` and versioned releases from `v*` tags
