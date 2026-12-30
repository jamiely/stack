import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

interface E2EState {
  gameState: "idle" | "playing" | "game_over";
  score: number;
  arcade: {
    hiScore: number;
    highScores: Array<{ initials: string; score: number }>;
    initials: { text: string; index: number } | null;
    attractPage: "title" | "scores" | "how" | null;
  };
  height: number;
  level: number;
  activeAxis: "x" | "z" | null;
  activePosition: { x: number; y: number; z: number } | null;
  lastPlacementOutcome: "landed" | "perfect" | "miss" | null;
  topDimensions: { width: number; depth: number; height: number } | null;
  combo: {
    current: number;
    best: number;
    target: number;
    rewardReady: boolean;
  };
  recovery: {
    rewardsEarned: number;
    slowdownPlacementsRemaining: number;
    speedMultiplier: number;
  };
  feedback: {
    audioEnabled: boolean;
    hapticsEnabled: boolean;
    audioSupported: boolean;
    hapticsSupported: boolean;
    audioUnlocked: boolean;
    eventsTriggered: number;
    audioEventsPlayed: number;
    hapticEventsPlayed: number;
    lastEvent: "placement_perfect" | "placement_landed" | "placement_miss" | "collapse_failure" | null;
    juiceCues: Record<string, number>;
  };
  distractions: {
    enabled: boolean;
    level: number;
    active: {
      tentacle: boolean;
      gorilla: boolean;
      tremor: boolean;
      ufo: boolean;
      bat: boolean;
      contrastWash: boolean;
      clouds: boolean;
      fireworks: boolean;
    };
    signals: {
      tentacle: number;
      gorilla: number;
      tremor: number;
      ufo: number;
      contrastWash: number;
      clouds: number;
      fireworks: number;
    };
    yeti: { phase: string; overlapsObstacle: boolean; footGap: number | null };
    visuals: {
      gorillaOpacity: number;
      ufoOpacity: number;
      cloudOpacity: number;
      contrastOpacity: number;
      tremorStrength: number;
      fireworksOpacity: number;
    };
  };
  debugConfig: {
    motionSpeed: number;
    motionRange: number;
    comboTarget: number;
    recoveryGrowthMultiplier: number;
    recoverySlowdownFactor: number;
    recoverySlowdownPlacements: number;
    feedbackAudioEnabled: boolean;
    feedbackHapticsEnabled: boolean;
    distractionsEnabled: boolean;
    distractionTentacleStartLevel: number;
    distractionGorillaStartLevel: number;
    distractionUfoStartLevel: number;
    distractionCloudStartLevel: number;
    integrityPrecariousThreshold: number;
    integrityUnstableThreshold: number;
    integrityWobbleStrength: number;
    collapseDurationSeconds: number;
    collapseTiltStrength: number;
    collapseCameraPullback: number;
    collapseDropDistance: number;
    performanceQualityPreset: number;
    performanceAutoQualityEnabled: boolean;
    archivalKeepRecentLevels: number;
    archivalChunkSize: number;
    lodNearDistance: number;
    lodFarDistance: number;
    maxActiveDebris: number;
    debrisPoolLimit: number;
  };
  integrity: {
    tier: "stable" | "precarious" | "unstable";
    normalizedOffset: number;
    wobbleStrength: number;
    centerOfMass: { x: number; z: number };
    topCenter: { x: number; z: number };
    offset: { x: number; z: number };
  };
  collapse: {
    active: boolean;
    trigger: "miss" | "instability" | null;
    progress: number;
    cameraPullback: number;
    completed: boolean;
  };
  performance: {
    qualityPreset: "low" | "medium" | "high";
    requestedPreset: "low" | "medium" | "high";
    autoQualityEnabled: boolean;
    frameTimeMs: number;
    averageFrameTimeMs: number;
    frameBudgetMs: number;
    activeObjects: number;
    visibleSlabs: number;
    archivedSlabs: number;
    archivedChunks: number;
    debrisActive: number;
    debrisPooled: number;
    distractionLod: {
      gorilla: "high" | "medium" | "low";
      ufo: "high" | "medium" | "low";
      clouds: "high" | "medium" | "low";
      tremor: "high" | "medium" | "low";
    };
  };
  testMode: {
    enabled: boolean;
    paused: boolean;
    fixedStepSeconds: number;
    seed: number | null;
  };
}

async function getTestState(page: Page): Promise<E2EState | null> {
  return page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: { getState: () => E2EState } }).__towerStackerTestApi;
    return api?.getState() ?? null;
  });
}

test("test API is only exposed in test mode and supports deterministic stepping", async ({ page }) => {
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(() =>
        typeof (window as Window & { __towerStackerTestApi?: unknown }).__towerStackerTestApi,
      ),
    )
    .toBe("undefined");

  await page.goto("/?test");
  await expect
    .poll(() =>
      page.evaluate(() =>
        typeof (window as Window & { __towerStackerTestApi?: unknown }).__towerStackerTestApi,
      ),
    )
    .toBe("object");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setPaused(true);
  });

  const beforeStep = await getTestState(page);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void };
    }).__towerStackerTestApi;

    api?.stepSimulation(1);
  });

  const afterStep = await getTestState(page);

  expect(beforeStep).not.toBeNull();
  expect(afterStep).not.toBeNull();
  expect(afterStep?.activeAxis).toBe(beforeStep?.activeAxis);
  expect(afterStep?.activePosition?.x).not.toBe(beforeStep?.activePosition?.x);
});

test("test mode paused boot can be toggled with query params", async ({ page }) => {
  await page.goto("/?test");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { startGame: () => void };
    }).__towerStackerTestApi;

    api?.startGame();
  });

  const pausedStart = await getTestState(page);
  await page.waitForTimeout(150);
  const pausedAfterWait = await getTestState(page);

  expect(pausedStart?.activePosition?.x).toBe(pausedAfterWait?.activePosition?.x);

  await page.goto("/?test&paused=0");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { startGame: () => void };
    }).__towerStackerTestApi;

    api?.startGame();
  });

  const runningStart = await getTestState(page);
  await page.waitForTimeout(150);
  const runningAfterWait = await getTestState(page);

  expect(runningAfterWait?.activePosition?.x).not.toBe(runningStart?.activePosition?.x);
});

test("seeded startup produces stable active-slab spawn states", async ({ page }) => {
  const getSeededStart = async (seed: number) => {
    await page.goto(`/?test&seed=${seed}`);

    return page.evaluate(() => {
      const api = (window as Window & {
        __towerStackerTestApi?: {
          startGame: () => void;
          setPaused: (paused: boolean) => void;
          getState: () => E2EState;
        };
      }).__towerStackerTestApi;

      if (!api) {
        return null;
      }

      api.startGame();
      api.setPaused(true);
      const state = api.getState();

      return {
        activeAxis: state.activeAxis,
        activePosition: state.activePosition,
        seed: state.testMode.seed,
      };
    });
  };

  const firstSeedRunA = await getSeededStart(42);
  const firstSeedRunB = await getSeededStart(42);
  const otherSeedRun = await getSeededStart(7);

  expect(firstSeedRunA).not.toBeNull();
  expect(firstSeedRunB).not.toBeNull();
  expect(otherSeedRun).not.toBeNull();

  expect(firstSeedRunA).toEqual(firstSeedRunB);
  expect(firstSeedRunA?.seed).toBe(42);
  expect(otherSeedRun?.seed).toBe(7);

  // Spawn position is now deterministic from slab geometry (seed-independent).
  expect(firstSeedRunA?.activePosition).toEqual(otherSeedRun?.activePosition);
});

test("scripted placement sequence is deterministic across runs", async ({ page }) => {
  const runScriptedSequence = async () => {
    await page.goto("/?test&paused=0&seed=42");

    return page.evaluate(() => {
      const api = (window as Window & {
        __towerStackerTestApi?: {
          startGame: () => void;
          setPaused: (paused: boolean) => void;
          placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
          getState: () => E2EState;
        };
      }).__towerStackerTestApi;

      if (!api) {
        return null;
      }

      api.startGame();
      api.setPaused(true);

      const outcomes = [api.placeAtOffset(0), api.placeAtOffset(0.35), api.placeAtOffset(-0.2), api.placeAtOffset(0)];
      const state = api.getState();

      return {
        outcomes,
        score: state.score,
        height: state.height,
        level: state.level,
        activeAxis: state.activeAxis,
        activePosition: state.activePosition,
        lastPlacementOutcome: state.lastPlacementOutcome,
        seed: state.testMode.seed,
      };
    });
  };

  const first = await runScriptedSequence();
  const second = await runScriptedSequence();

  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(first).toEqual(second);
});

test("combo milestone triggers recovery reward growth + slowdown", async ({ page }) => {
  await page.goto("/?test&paused=0&seed=42");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);
    api.placeAtOffset(0.3);

    for (let index = 0; index < 3; index += 1) {
      api.placeAtOffset(0);
    }
  });

  await expect.poll(async () => (await getTestState(page))?.combo.current).toBe(3);
  await expect.poll(async () => (await getTestState(page))?.combo.rewardReady).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.recovery.rewardsEarned).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.recovery.slowdownPlacementsRemaining).toBe(3);
  await expect.poll(async () => (await getTestState(page))?.recovery.speedMultiplier).toBeLessThan(1);
  await expect.poll(async () => (await getTestState(page))?.topDimensions?.width).toBe(7);
  await expect(page.getByTestId("combo-value")).toHaveText("3/3");
  await expect(page.getByTestId("juice-stamp")).toHaveText("SUPER SIZE!");
  await expect(page.getByTestId("juice-points")).toHaveText("+4");

  // A broken streak starts over, and the next three in a row pay again.
  await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: { placeAtOffset: (offset: number) => unknown } }).__towerStackerTestApi!;
    api.placeAtOffset(0.3);
    for (let index = 0; index < 3; index += 1) api.placeAtOffset(0);
  });
  await expect.poll(async () => (await getTestState(page))?.recovery.rewardsEarned).toBe(2);
  await expect.poll(async () => (await getTestState(page))?.feedback.juiceCues.grow).toBe(2);
});

test("keyboard and pointer input both stop slabs", async ({ page }) => {
  await page.goto("/?test");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { startGame: () => void; setActiveOffset: (offset: number) => boolean };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setActiveOffset(0);
  });

  await page.keyboard.down("Space");
  await expect.poll(async () => (await getTestState(page))?.score).toBe(0);

  // A perfect scores 1 plus its streak.
  await page.keyboard.up("Space");
  await expect.poll(async () => (await getTestState(page))?.score).toBe(2);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { setActiveOffset: (offset: number) => boolean };
    }).__towerStackerTestApi;

    api?.setActiveOffset(0);
  });

  await page.locator(".game-shell").click({ position: { x: 12, y: 12 } });

  await expect.poll(async () => (await getTestState(page))?.score).toBe(5);
});

test("space or touch input restarts immediately from game over", async ({ page }) => {
  await page.goto("/?test");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setActiveOffset: (offset: number) => boolean;
        stopActiveSlab: () => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setActiveOffset(10);
    api?.stopActiveSlab();
  });

  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("game_over");

  await page.keyboard.press("Space");
  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("playing");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        setActiveOffset: (offset: number) => boolean;
        stopActiveSlab: () => void;
      };
    }).__towerStackerTestApi;

    api?.setActiveOffset(10);
    api?.stopActiveSlab();
  });

  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("game_over");

  await page.locator(".game-shell").click({ position: { x: 18, y: 18 } });
  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("playing");
});

test("miss transitions to game over and restart resets state", async ({ page }) => {
  await page.goto("/?test");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setActiveOffset: (offset: number) => boolean;
        stopActiveSlab: () => void;
        stepSimulation: (steps?: number) => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setActiveOffset(10);
    api?.stopActiveSlab();
    api?.stepSimulation(90);
  });

  await expect(page.getByTestId("overlay-title")).toHaveText("Tower Fell");
  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("game_over");
  await expect.poll(async () => (await getTestState(page))?.score).toBe(0);
  await expect.poll(async () => (await getTestState(page))?.collapse.trigger).toBe("miss");
  await expect.poll(async () => (await getTestState(page))?.collapse.cameraPullback ?? 0).toBeGreaterThan(0);
  await expect.poll(async () => (await getTestState(page))?.feedback.lastEvent).toBe("collapse_failure");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { restartGame: () => void };
    }).__towerStackerTestApi;

    api?.restartGame();
  });

  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("playing");
  await expect.poll(async () => (await getTestState(page))?.score).toBe(0);
  await expect.poll(async () => (await getTestState(page))?.activeAxis).not.toBeNull();
});

test("debug controls can tune movement speed at runtime", async ({ page }) => {
  await page.goto("/?debug&test");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setPaused(true);
  });

  const baseState = await getTestState(page);
  expect(baseState?.activeAxis).toBe("x");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void };
    }).__towerStackerTestApi;

    api?.stepSimulation(1);
  });

  const afterBaseStep = await getTestState(page);
  const baseDelta = Math.abs((afterBaseStep?.activePosition?.x ?? 0) - (baseState?.activePosition?.x ?? 0));

  await page.locator('input[data-debug-key="motionSpeed"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "5";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await expect.poll(async () => (await getTestState(page))?.debugConfig.motionSpeed).toBe(5);

  const beforeTunedStep = await getTestState(page);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        getState: () => { debugConfig: { motionRange: number } };
        setActiveOffset: (offset: number) => boolean;
        stepSimulation: (steps?: number) => void;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    const state = api.getState();
    api.setActiveOffset(-state.debugConfig.motionRange);
    api.stepSimulation(1);
  });

  const afterTunedStep = await getTestState(page);
  const tunedDelta = Math.abs((afterTunedStep?.activePosition?.x ?? 0) - (beforeTunedStep?.activePosition?.x ?? 0));

  expect(baseDelta).toBeGreaterThan(0);
  expect(tunedDelta).toBeGreaterThan(baseDelta);
});

test("debug combo target + growth tuning changes recovery behavior", async ({ page }) => {
  await page.goto("/?debug&test&paused=0&seed=42");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.locator('input[data-debug-key="comboTarget"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="recoveryGrowthMultiplier"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "1.5";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await expect.poll(async () => (await getTestState(page))?.debugConfig.comboTarget).toBe(2);
  await expect.poll(async () => (await getTestState(page))?.debugConfig.recoveryGrowthMultiplier).toBe(1.5);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);
    api.placeAtOffset(0.8);
    api.placeAtOffset(0);
    api.placeAtOffset(0.4);
  });

  await expect.poll(async () => (await getTestState(page))?.recovery.rewardsEarned).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.combo.target).toBe(2);
  await expect.poll(async () => (await getTestState(page))?.topDimensions?.width).toBe(7);
});

test("debug distraction launch buttons can trigger channels on demand", async ({ page }) => {
  await page.goto("/?debug&test");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.locator('input[data-debug-key="distractionTentacleStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "80";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionGorillaStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "80";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionUfoStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "100";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionBatStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "120";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionCloudStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "120";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setPaused(true);
  });

  await expect.poll(async () => (await getTestState(page))?.distractions.active.tentacle).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.gorilla).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.ufo).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.bat).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.clouds).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.fireworks).toBe(false);

  await page.getByTestId("debug-launch-tentacle").click();
  await page.getByTestId("debug-launch-gorilla").click();
  await page.getByTestId("debug-launch-tremor").click();
  await page.getByTestId("debug-launch-ufo").click();
  await page.getByTestId("debug-launch-bat").click();
  await page.getByTestId("debug-launch-contrastWash").click();
  await page.getByTestId("debug-launch-clouds").click();
  await page.getByTestId("debug-launch-fireworks").click();

  await expect.poll(async () => (await getTestState(page))?.distractions.active.tentacle).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.gorilla).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.tremor).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.ufo).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.bat).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.contrastWash).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.clouds).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.fireworks).toBe(true);

  const gorillaActor = page.getByTestId("actor-gorilla");
  await expect(gorillaActor).toHaveAttribute("data-model-state", "ready");
  await expect(gorillaActor).toHaveAttribute("data-model-visible", "true");
  await expect(gorillaActor).toHaveCSS("opacity", "0");

  const ufoActor = page.getByTestId("actor-ufo");
  await expect(ufoActor).toHaveAttribute("data-model-state", "ready");
  await expect(ufoActor).toHaveAttribute("data-model-visible", "true");

  const batActor = page.getByTestId("actor-bat");
  await expect(batActor).toHaveAttribute("data-model-state", "ready");
  await expect(batActor).toHaveAttribute("data-model-visible", "true");

  // The yeti fades in as it drops onto a ledge, which takes simulated time.
  await page.evaluate(() => {
    (window as Window & { __towerStackerTestApi?: { stepSimulation: (steps?: number) => void } }).__towerStackerTestApi?.stepSimulation(30);
  });
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.gorillaOpacity ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.ufoOpacity ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.cloudOpacity ?? 0).toBeGreaterThan(0.1);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.contrastOpacity ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.tremorStrength ?? 0).toBeGreaterThan(0.9);
  await expect.poll(async () => (await getTestState(page))?.distractions.signals.fireworks ?? 0).toBeGreaterThan(0.9);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void };
    }).__towerStackerTestApi;

    api?.stepSimulation(500);
  });

  await expect.poll(async () => (await getTestState(page))?.distractions.active.gorilla).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.ufo).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.clouds).toBe(false);
});

test("gorilla/ufo/cloud actors are level-gated and core placement still works while active", async ({ page }) => {
  await page.goto("/?debug&test&paused=1&seed=42");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.locator('input[data-debug-key="distractionTentacleStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionGorillaStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "4";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionUfoStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "6";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="distractionCloudStartLevel"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "8";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
        stepSimulation: (steps?: number) => void;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);
    for (let index = 0; index < 8; index += 1) {
      api.placeAtOffset(0);
    }
    api.stepSimulation(4);
  });

  await expect.poll(async () => (await getTestState(page))?.distractions.active.gorilla).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.ufo).toBe(true);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.clouds).toBe(true);
  // The yeti waits for a settled balcony ledge (its grow-in animation takes 0.3 s), then drops onto it.
  await page.evaluate(() => {
    (window as Window & { __towerStackerTestApi?: { stepSimulation: (steps?: number) => void } }).__towerStackerTestApi?.stepSimulation(110);
  });
  await expect.poll(async () => (await getTestState(page))?.distractions.yeti.phase).toBe("perched");
  await expect.poll(async () => (await getTestState(page))?.distractions.yeti.overlapsObstacle).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.gorillaOpacity ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.ufoOpacity ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.cloudOpacity ?? 0).toBeGreaterThan(0.1);

  await expect(page.getByTestId("actor-gorilla")).toBeVisible();
  await expect(page.getByTestId("actor-ufo")).toBeVisible();
  await expect(page.getByTestId("actor-clouds")).toBeVisible();

  const gorillaTransformBefore = await page.getByTestId("actor-gorilla").evaluate((node) => {
    const element = node as HTMLElement;
    return element.style.transform;
  });
  const cloudTransformBefore = await page.locator('[data-testid="actor-clouds"] .distraction-cloud').first().evaluate((node) => {
    const element = node as HTMLElement;
    return element.style.transform;
  });

  // New floors raise the camera and offer higher ledges, so the yeti leaps up.
  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void; placeAtOffset: (offset: number) => unknown };
    }).__towerStackerTestApi;

    api?.placeAtOffset(0);
    api?.placeAtOffset(0);
    api?.stepSimulation(80);
  });

  const gorillaTransformAfter = await page.getByTestId("actor-gorilla").evaluate((node) => {
    const element = node as HTMLElement;
    return element.style.transform;
  });
  const cloudTransformAfter = await page.locator('[data-testid="actor-clouds"] .distraction-cloud').first().evaluate((node) => {
    const element = node as HTMLElement;
    return element.style.transform;
  });

  expect(gorillaTransformAfter).not.toBe(gorillaTransformBefore);
  expect(cloudTransformAfter).not.toBe(cloudTransformBefore);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
        stepSimulation: (steps?: number) => void;
      };
    }).__towerStackerTestApi;

    api?.placeAtOffset(0);
    api?.stepSimulation(1);
  });

  // Eleven perfects in a row: 2, 3, 4, 5, then 6 each (capped).
  await expect.poll(async () => (await getTestState(page))?.score).toBe(56);
  await expect.poll(async () => (await getTestState(page))?.lastPlacementOutcome).toBe("perfect");

  await page.locator('input[data-debug-key="distractionsEnabled"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.checked = false;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void };
    }).__towerStackerTestApi;

    api?.stepSimulation(1);
  });

  await expect.poll(async () => (await getTestState(page))?.debugConfig.distractionsEnabled).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.gorilla).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.active.ufo).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.ufoOpacity ?? 0).toBeGreaterThan(0);
  // The yeti fades out over 0.3 s rather than popping (after the placement's hit-stop).
  await page.evaluate(() => {
    (window as Window & { __towerStackerTestApi?: { stepSimulation: (steps?: number) => void } }).__towerStackerTestApi?.stepSimulation(40);
  });
  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.gorillaOpacity ?? 1).toBe(0);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: { stepSimulation: (steps?: number) => void };
    }).__towerStackerTestApi;

    api?.stepSimulation(90);
  });

  await expect.poll(async () => (await getTestState(page))?.distractions.visuals.ufoOpacity ?? 1).toBe(0);
});

test("integrity telemetry reports deterministic stable/precarious/unstable transitions", async ({ page }) => {
  await page.goto("/?debug&test&paused=0&seed=42");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.locator('input[data-debug-key="prebuiltLevels"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "1";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="integrityPrecariousThreshold"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "0.2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="integrityUnstableThreshold"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "0.6";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="integrityWobbleStrength"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "0.4";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);
    api.placeAtOffset(3.0);
  });

  await expect.poll(async () => (await getTestState(page))?.integrity.tier).toBe("precarious");
  await expect.poll(async () => (await getTestState(page))?.integrity.normalizedOffset ?? 0).toBeGreaterThan(0.2);
  await expect.poll(async () => (await getTestState(page))?.integrity.wobbleStrength ?? 0).toBeGreaterThan(0);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    api?.placeAtOffset(3.8);
  });

  await expect.poll(async () => (await getTestState(page))?.integrity.tier).toBe("unstable");
  await expect.poll(async () => (await getTestState(page))?.integrity.normalizedOffset ?? 0).toBeGreaterThan(0.6);
  await expect.poll(async () => (await getTestState(page))?.integrity.wobbleStrength).toBeCloseTo(0.4, 5);
});

test("unstable integrity no longer ends the run without a hard miss", async ({ page }) => {
  await page.goto("/?debug&test");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
      };
    }).__towerStackerTestApi;

    api?.startGame();
    api?.setPaused(true);
  });

  await page.locator('input[data-debug-key="prebuiltLevels"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "1";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="integrityPrecariousThreshold"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "0.2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="integrityUnstableThreshold"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "0.6";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  const scripted = await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
        stepSimulation: (steps?: number) => void;
        getState: () => E2EState;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return null;
    }

    const outcomes = [api.placeAtOffset(3.0), api.placeAtOffset(3.8)];
    api.stepSimulation(30);
    return {
      outcomes,
      state: api.getState(),
    };
  });

  expect(scripted).not.toBeNull();
  expect(scripted?.outcomes.filter((outcome) => outcome === "miss")).toHaveLength(0);

  await expect.poll(async () => (await getTestState(page))?.integrity.tier).toBe("unstable");
  await expect.poll(async () => (await getTestState(page))?.gameState).toBe("playing");
  await expect.poll(async () => (await getTestState(page))?.collapse.trigger).toBeNull();
});

test("audio/haptics toggles gate runtime feedback emission", async ({ page }) => {
  await page.addInitScript(() => {
    class FakeAudioContext {
      public state: AudioContextState = "running";
      public currentTime = 0;
      public destination = {} as AudioNode;

      public resume(): Promise<void> {
        this.state = "running";
        return Promise.resolve();
      }

      public sampleRate = 44100;

      // Every audio node the synth uses: params accept any automation call, nodes chain through connect().
      private node(): Record<string, unknown> {
        const param = () => new Proxy({}, { get: (_target, key) => (key === "value" ? 0 : () => undefined), set: () => true });
        const node: Record<string, unknown> = {};
        return new Proxy(node, {
          get: (target, key) => {
            if (key in target) return target[key as string];
            if (key === "connect") return (next: unknown) => next;
            if (["frequency", "gain", "detune", "Q", "threshold", "ratio"].includes(String(key))) {
              target[key as string] = param();
              return target[key as string];
            }
            return () => undefined;
          },
          set: (target, key, value) => {
            target[key as string] = value;
            return true;
          },
        });
      }

      public createOscillator() { return this.node(); }
      public createGain() { return this.node(); }
      public createBiquadFilter() { return this.node(); }
      public createDynamicsCompressor() { return this.node(); }
      public createBufferSource() { return this.node(); }
      public createBuffer(_channels: number, length: number) {
        const data = new Float32Array(length);
        return { getChannelData: () => data };
      }
    }

    Object.defineProperty(window, "AudioContext", {
      value: FakeAudioContext,
      configurable: true,
    });

    Object.defineProperty(navigator, "vibrate", {
      value: () => true,
      configurable: true,
    });
  });

  await page.goto("/?debug&test&paused=0");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);
    api.placeAtOffset(0);
  });

  await expect.poll(async () => (await getTestState(page))?.feedback.eventsTriggered).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.feedback.audioEventsPlayed).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.feedback.hapticEventsPlayed).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.feedback.lastEvent).toBe("placement_perfect");

  await page.locator('input[data-debug-key="feedbackAudioEnabled"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.checked = false;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await page.locator('input[data-debug-key="feedbackHapticsEnabled"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.checked = false;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await expect.poll(async () => (await getTestState(page))?.debugConfig.feedbackAudioEnabled).toBe(false);
  await expect.poll(async () => (await getTestState(page))?.debugConfig.feedbackHapticsEnabled).toBe(false);

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
      };
    }).__towerStackerTestApi;

    api?.placeAtOffset(0.4);
  });

  await expect.poll(async () => (await getTestState(page))?.feedback.eventsTriggered).toBe(2);
  await expect.poll(async () => (await getTestState(page))?.feedback.audioEventsPlayed).toBe(1);
  await expect.poll(async () => (await getTestState(page))?.feedback.hapticEventsPlayed).toBe(1);
});

test("high-start-stack perf profile keeps input responsive with archival + quality controls", async ({ page }) => {
  await page.goto("/?debug&test&paused=0&seed=42");
  await expect(page.getByTestId("debug-panel")).toBeVisible();

  const applyRange = async (key: string, value: string) => {
    await page.locator(`input[data-debug-key="${key}"]`).evaluate((node, next) => {
      const input = node as HTMLInputElement;
      input.value = String(next);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
  };

  await applyRange("prebuiltLevels", "8");
  await applyRange("performanceQualityPreset", "0");
  await applyRange("archivalKeepRecentLevels", "4");
  await applyRange("archivalChunkSize", "3");
  await applyRange("maxActiveDebris", "6");
  await applyRange("debrisPoolLimit", "12");

  await page.evaluate(() => {
    const api = (window as Window & {
      __towerStackerTestApi?: {
        startGame: () => void;
        setPaused: (paused: boolean) => void;
        placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
        stepSimulation: (steps?: number) => void;
      };
    }).__towerStackerTestApi;

    if (!api) {
      return;
    }

    api.startGame();
    api.setPaused(true);

    for (let index = 0; index < 12; index += 1) {
      api.placeAtOffset(index % 2 === 0 ? 0.9 : -0.9);
      api.stepSimulation(2);
    }

    api.setPaused(false);
  });

  await page.locator(".game-shell").click({ position: { x: 16, y: 16 } });

  await expect.poll(async () => (await getTestState(page))?.score ?? 0).toBeGreaterThan(0);
  await expect.poll(async () => (await getTestState(page))?.performance.qualityPreset).toBe("low");
  await expect.poll(async () => (await getTestState(page))?.performance.archivedSlabs ?? 0).toBeGreaterThan(0);
  await expect.poll(async () => (await getTestState(page))?.performance.archivedChunks ?? 0).toBeGreaterThan(0);
  await expect.poll(async () => (await getTestState(page))?.performance.activeObjects ?? 0).toBeLessThan(80);
});

test("optimization toggles preserve deterministic scripted outcomes", async ({ page }) => {
  const runScript = async () => {
    await page.goto("/?debug&test&paused=0&seed=99");

    return page.evaluate(() => {
      const api = (window as Window & {
        __towerStackerTestApi?: {
          startGame: () => void;
          setPaused: (paused: boolean) => void;
          applyDebugConfig: (config: E2EState["debugConfig"]) => void;
          placeAtOffset: (offset: number) => "landed" | "perfect" | "miss" | null;
          stepSimulation: (steps?: number) => void;
          getState: () => E2EState;
        };
      }).__towerStackerTestApi;

      if (!api) {
        return null;
      }

      api.startGame();
      api.setPaused(true);
      const base = api.getState();
      api.applyDebugConfig({
        ...base.debugConfig,
        performanceQualityPreset: 0,
        performanceAutoQualityEnabled: true,
        archivalKeepRecentLevels: 5,
        archivalChunkSize: 3,
        lodNearDistance: 4,
        lodFarDistance: 10,
        maxActiveDebris: 8,
        debrisPoolLimit: 16,
      });

      const outcomes = [0.8, -0.6, 0, 0.65, -0.5, 0].map((offset) => api.placeAtOffset(offset));
      api.stepSimulation(24);
      const state = api.getState();

      return {
        outcomes,
        score: state.score,
        level: state.level,
        integrityTier: state.integrity.tier,
        collapseTrigger: state.collapse.trigger,
        qualityPreset: state.performance.qualityPreset,
        archivedSlabs: state.performance.archivedSlabs,
      };
    });
  };

  const first = await runScript();
  const second = await runScript();

  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(first).toEqual(second);
});

test.describe("mobile touch pass", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  test("tap input on a mobile-sized viewport stops the active slab", async ({ page }) => {
    await page.goto("/?test");

    await page.evaluate(() => {
      const api = (window as Window & {
        __towerStackerTestApi?: { startGame: () => void; setActiveOffset: (offset: number) => boolean };
      }).__towerStackerTestApi;

      api?.startGame();
      api?.setActiveOffset(0);
    });

    await page.locator(".game-shell").tap({ position: { x: 20, y: 20 } });

    await expect.poll(async () => (await getTestState(page))?.score).toBe(2);
  });
});

test("a qualifying run enters initials with one button, saves the top-ten table, and restart starts fresh", async ({ page }) => {
  await page.goto("/?test&seed=3");
  await page.evaluate(() => localStorage.setItem("tower-stacker-scores", JSON.stringify([{ initials: "JLY", score: 40 }])));
  await page.reload();
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; setActiveOffset: (offset: number) => boolean; stopActiveSlab: () => void; stepSimulation: (steps?: number) => void };
  await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.startGame();
    for (let index = 0; index < 4; index += 1) api.placeAtOffset(0);
  });
  await expect(page.getByTestId("hi-score-value")).toHaveText("40");

  await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.setActiveOffset(10);
    api.stopActiveSlab();
    api.stepSimulation(30);
  });
  await expect(page.getByTestId("overlay-title")).toHaveText("New High Score");
  await expect.poll(async () => (await getTestState(page))?.arcade.initials).toEqual({ text: "AAA", index: 0 });

  // Tap = next letter; a held key's repeats neither advance nor reset the 0.35 s hold that locks it.
  await page.keyboard.down("Space");
  await page.keyboard.up("Space");
  await expect.poll(async () => (await getTestState(page))?.arcade.initials?.text).toBe("BAA");
  await page.keyboard.down("Space");
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", repeat: true })));
  await expect.poll(async () => (await getTestState(page))?.arcade.initials?.index).toBe(1);
  await page.keyboard.up("Space");
  // Tapping the initials card itself advances the letter too.
  await page.getByTestId("initials").click();
  await expect.poll(async () => (await getTestState(page))?.arcade.initials?.text).toBe("BBA");
  await page.keyboard.down("Space");
  await expect.poll(async () => (await getTestState(page))?.arcade.initials?.index).toBe(2);
  await page.keyboard.up("Space");
  // Holding the final lock long past the restart grace, then releasing, must not start a new run.
  await page.keyboard.down("Space");
  await expect.poll(async () => (await getTestState(page))?.arcade.initials).toBeNull();
  await page.waitForTimeout(1200);
  await page.keyboard.up("Space");
  await page.waitForTimeout(100);
  expect((await getTestState(page))?.gameState).toBe("game_over");
  await expect.poll(async () => (await getTestState(page))?.arcade.highScores).toEqual([
    { initials: "JLY", score: 40 },
    { initials: "BBA", score: 14 },
  ]);
  await expect(page.getByTestId("high-scores")).toContainText("BBA");
  expect(await page.evaluate(() => localStorage.getItem("tower-stacker-scores"))).toContain('"BBA"');

  // Restart: a fresh tower, score and combo, with the table kept.
  await expect.poll(async () => {
    await page.keyboard.press("Space");
    return (await getTestState(page))?.gameState;
  }).toBe("playing");
  const fresh = await getTestState(page);
  expect(fresh?.score).toBe(0);
  expect(fresh?.height).toBe(0);
  expect(fresh?.combo.current).toBe(0);
  expect(fresh?.arcade.initials).toBeNull();
  expect(fresh?.arcade.hiScore).toBe(40);
  await expect(page.getByTestId("menu-overlay")).toHaveClass(/overlay--hidden/);
});

test("juice: drops slam with dust and cues, perfects stamp and escalate, the game over tallies, and restart clears it all", async ({ page }) => {
  await page.goto("/?test&seed=7");
  await page.evaluate(() => localStorage.removeItem("tower-stacker-scores"));
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; setActiveOffset: (offset: number) => boolean; stopActiveSlab: () => void; stepSimulation: (steps?: number) => void; getState: () => E2EState & { juice: Record<string, unknown> } };
  const run = <T>(fn: (api: Api) => T) => page.evaluate(`(${fn.toString()})(window.__towerStackerTestApi)`) as Promise<T>;

  const afterPerfect = await run((api) => {
    api.startGame();
    api.placeAtOffset(0);
    const s = api.getState();
    return { juice: s.juice, cues: s.feedback.juiceCues };
  });
  expect(afterPerfect.cues.drop).toBe(1);
  expect(afterPerfect.cues.perfect).toBe(1);
  expect(afterPerfect.juice.slamming).toBe(true);
  expect(afterPerfect.juice.hitStop as number).toBeGreaterThan(0);
  expect(afterPerfect.juice.particles as number).toBeGreaterThan(10);
  expect(afterPerfect.juice.lastStamp).toBe("PERFECT!");
  expect(afterPerfect.juice.rings).toBe(1);

  // Five perfects in a row reach the x5 tier; a trimmed drop then cracks off an overhang and breaks the streak.
  const streak = await run((api) => {
    for (let i = 0; i < 4; i += 1) api.placeAtOffset(0);
    const atFive = { stamp: api.getState().juice.lastStamp, combo: document.querySelector("[data-testid=juice-combo]")!.textContent };
    api.placeAtOffset(1.2);
    return { atFive, cues: api.getState().feedback.juiceCues };
  });
  expect(streak.atFive).toEqual({ stamp: "AMAZING!", combo: "x5" });
  expect(streak.cues.crunch).toBe(1);
  await expect(page.getByTestId("juice-combo")).toHaveText("");

  // A miss: slow-motion collapse, then the score counts up to its final value.
  await run((api) => { api.setActiveOffset(12); api.stopActiveSlab(); });
  await expect.poll(async () => (await getTestState(page) as unknown as { juice: { gameOverElapsed: number | null } }).juice.gameOverElapsed).not.toBeNull();
  await run((api) => api.stepSimulation(240));
  await expect.poll(async () => (await getTestState(page))?.feedback.juiceCues).toMatchObject({ collapse: 1 });
  // A new top score ends on Tower Stacker's own chiptune victory jingle.
  await expect.poll(async () => (await getTestState(page) as unknown as { feedback: { musicCues: Record<string, number> } }).feedback.musicCues.jingle).toBe(1);
  // Five perfects (2+3+4+5+6) and one trimmed drop (1).
  await expect(page.getByTestId("score-value")).toHaveText("21");

  // Restart: no leftover particles, stamp, slow motion or tally.
  await run((api) => api.startGame());
  const fresh = await run((api) => api.getState().juice);
  expect(fresh).toMatchObject({ particles: 0, stamps: 0, lastStamp: "", hitStop: 0, slamming: false, gameOverElapsed: null, tallyShown: -1 });
  await expect(page.getByTestId("score-value")).toHaveText("0");
});

test("juice: a second drop inside the squash restores the first slab exactly, and restart mid-reaction leaves no distortion", async ({ page }) => {
  await page.goto("/?test&seed=7");
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; stepSimulation: (steps?: number) => void };
  await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.startGame();
    api.placeAtOffset(0);
    api.stepSimulation(3);
    api.placeAtOffset(0);
  });
  const slabs = await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api & { getSlabTransforms: () => Array<{ level: number; scaleY: number; y: number; expectedY: number }> } }).__towerStackerTestApi!;
    return api.getSlabTransforms();
  });
  const previous = slabs[slabs.length - 2]!;
  expect(previous.scaleY).toBe(1);
  expect(previous.y).toBeCloseTo(previous.expectedY, 6);

  // Restart while the yeti and dancers react: nothing keeps a squashed scale.
  const scales = await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api & { getReactionScales: () => number[]; forceReactions: () => void } }).__towerStackerTestApi!;
    api.forceReactions();
    api.stepSimulation(10);
    const during = api.getReactionScales();
    api.startGame();
    return { during, after: api.getReactionScales() };
  });
  // Headless runs without WebGL load no models; where they load, the reaction must have been visible.
  if (scales.during.length > 0) expect(scales.during.some((value) => value !== 1)).toBe(true);
  expect(scales.after.every((value) => value === 1)).toBe(true);
});

test("juice: a trimmed drop right after a perfect clears the lingering streak stamp", async ({ page }) => {
  await page.goto("/?test&seed=7");
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; getState: () => E2EState };
  const outcomes = await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.startGame();
    api.placeAtOffset(0);
    const first = api.getState().lastPlacementOutcome;
    // A quick second drop lands inside the 1.1 s stamp animation and trims (not a near miss).
    api.placeAtOffset(1.2);
    const after = api.getState();
    return { first, second: after.lastPlacementOutcome, combo: after.combo.current, lastStamp: after.juice.lastStamp };
  });
  // The test state must agree with the DOM: no stale "PERFECT!" left in lastStamp either.
  expect(outcomes).toEqual({ first: "perfect", second: "landed", combo: 0, lastStamp: "" });
  // The streak just broke: "PERFECT!" must not keep praising the trimmed drop.
  await expect(page.getByTestId("juice-stamp")).toHaveText("");
  await expect(page.getByTestId("juice-stamp")).not.toHaveClass(/juice-stamp--show/);
  await expect(page.getByTestId("juice-points")).toHaveText("+1");
});

test("juice: a near miss right after a perfect still stamps CLOSE ONE!", async ({ page }) => {
  await page.goto("/?test&seed=7");
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; getState: () => E2EState };
  const outcomes = await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.startGame();
    api.placeAtOffset(0);
    const first = { outcome: api.getState().lastPlacementOutcome, stamp: api.getState().juice.lastStamp };
    // Keeps 1.4 of the 7-wide slab (20%), inside the near-miss ratio: clearing the stale PERFECT! must not eat it.
    api.placeAtOffset(5.6);
    const after = api.getState();
    return { first, second: after.lastPlacementOutcome, combo: after.combo.current, lastStamp: after.juice.lastStamp };
  });
  expect(outcomes).toEqual({ first: { outcome: "perfect", stamp: "PERFECT!" }, second: "landed", combo: 0, lastStamp: "CLOSE ONE!" });
  await expect(page.getByTestId("juice-stamp")).toHaveText("CLOSE ONE!");
  await expect(page.getByTestId("juice-stamp")).toHaveClass(/juice-stamp--show/);
});

test("juice: a hard miss right after a perfect clears the lingering streak stamp", async ({ page }) => {
  await page.goto("/?test&seed=7");
  type Api = { startGame: () => void; placeAtOffset: (offset: number) => unknown; stepSimulation: (steps?: number) => void; getState: () => E2EState };
  const outcomes = await page.evaluate(() => {
    const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
    api.startGame();
    api.placeAtOffset(0);
    const first = { outcome: api.getState().lastPlacementOutcome, stamp: api.getState().juice.lastStamp };
    // A full miss (beyond the whole slab) collapses the tower while the streak stamp is still animating.
    api.placeAtOffset(9);
    const after = api.getState();
    return {
      first,
      second: after.lastPlacementOutcome,
      gameState: after.gameState,
      lastStamp: after.juice.lastStamp,
    };
  });
  expect(outcomes).toEqual({
    first: { outcome: "perfect", stamp: "PERFECT!" },
    second: "miss",
    gameState: "game_over",
    lastStamp: "",
  });
  // The collapse must not play under a still-praising stamp from the streak it ended.
  await expect(page.getByTestId("juice-stamp")).toHaveText("");
  await expect(page.getByTestId("juice-stamp")).not.toHaveClass(/juice-stamp--show/);
  // Clearing the streak stamp must not swallow the record finale stamp once the tally lands.
  await page.evaluate(() => {
    (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!.stepSimulation(240);
  });
  await expect.poll(async () => {
    return await page.evaluate(() => (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!.getState().juice.lastStamp);
  }).toBe("NEW RECORD!");
});
