import type { ModelLabState, ModelLabStatePatch } from "./debug/modelLabState";
import type { CharacterSpatialSnapshot } from "./debug/spatialDebug";
import type { DistractionChannel } from "./logic/distractions";

export type GameState = "idle" | "playing" | "game_over";

export type Axis = "x" | "z";

export interface Vector2Position {
  x: number;
  z: number;
}

export interface SlabDimensions {
  width: number;
  depth: number;
  height: number;
}

export interface SlabData {
  level: number;
  axis: Axis;
  position: Vector2Position & { y: number };
  dimensions: SlabDimensions;
  direction: 1 | -1;
}

export interface TrimResult {
  outcome: "landed" | "perfect" | "miss";
  landedSlab: SlabData | null;
  debrisSlab: SlabData | null;
  overlap: number;
  trimmedSize: number;
}

export interface DebugConfig {
  cameraHeight: number;
  cameraDistance: number;
  cameraLerp: number;
  cameraFramingOffset: number;
  cameraYOffset: number;
  baseWidth: number;
  baseDepth: number;
  slabHeight: number;
  motionRange: number;
  motionSpeed: number;
  speedRamp: number;
  perfectTolerance: number;
  comboTarget: number;
  recoveryGrowthMultiplier: number;
  recoverySlowdownFactor: number;
  recoverySlowdownPlacements: number;
  feedbackAudioEnabled: boolean;
  feedbackHapticsEnabled: boolean;
  distractionsEnabled: boolean;
  distractionMotionSpeed: number;
  distractionTentacleEnabled: boolean;
  distractionTentacleStartLevel: number;
  distractionGorillaEnabled: boolean;
  distractionGorillaStartLevel: number;
  distractionTremorEnabled: boolean;
  distractionUfoEnabled: boolean;
  distractionUfoStartLevel: number;
  distractionBatEnabled: boolean;
  distractionBatStartLevel: number;
  distractionContrastEnabled: boolean;
  distractionCloudEnabled: boolean;
  distractionCloudStartLevel: number;
  distractionCloudCount: number;
  distractionCloudDriftSpeed: number;
  distractionCloudSpawnBandAbove: number;
  distractionCloudDespawnBandBelow: number;
  distractionFireworksEnabled: boolean;
  distractionFireworksStartLevel: number;
  distractionFireworksLaunchIntervalMinSeconds: number;
  distractionFireworksLaunchIntervalMaxSeconds: number;
  distractionFireworksShellSpeedMin: number;
  distractionFireworksShellSpeedMax: number;
  distractionFireworksShellGravity: number;
  distractionFireworksShellTrailTicksMin: number;
  distractionFireworksShellTrailTicksMax: number;
  distractionFireworksSecondaryDelayMinSeconds: number;
  distractionFireworksSecondaryDelayMaxSeconds: number;
  distractionFireworksParticleLifetimeMinSeconds: number;
  distractionFireworksParticleLifetimeMaxSeconds: number;
  distractionFireworksMaxActiveParticles: number;
  distractionFireworksPrimaryParticleCount: number;
  distractionFireworksSecondaryParticleCount: number;
  distractionFireworksRingBias: number;
  distractionFireworksRadialJitter: number;
  distractionFireworksVerticalBias: number;
  distractionFireworksSpeedJitter: number;
  dayNightCycleBlocks: number;
  integrityPrecariousThreshold: number;
  integrityUnstableThreshold: number;
  integrityWobbleStrength: number;
  collapseDurationSeconds: number;
  collapseTiltStrength: number;
  collapseCameraPullback: number;
  collapseDropDistance: number;
  performanceQualityPreset: number;
  performanceAutoQualityEnabled: boolean;
  performanceFrameBudgetMs: number;
  archivalKeepRecentLevels: number;
  archivalChunkSize: number;
  lodNearDistance: number;
  lodFarDistance: number;
  maxActiveDebris: number;
  debrisPoolLimit: number;
  prebuiltLevels: number;
  debrisLifetime: number;
  debrisTumbleSpeed: number;
  placementShakeAmount: number;
  tremorShakeAmount: number;
  gridVisible: boolean;
}

export interface TestModeOptions {
  enabled: boolean;
  startPaused: boolean;
  fixedStepSeconds: number;
  seed: number | null;
}

export interface PublicGameState {
  gameState: GameState;
  score: number;
  arcade: {
    hiScore: number;
    highScores: Array<{ initials: string; score: number }>;
    /** Letters being entered, or null when initials entry is closed. */
    initials: { text: string; index: number } | null;
    attractPage: "title" | "scores" | "how" | null;
  };
  height: number;
  level: number;
  activeAxis: Axis | null;
  activePosition: { x: number; y: number; z: number } | null;
  /** Active slab's projected box corners in normalized device coordinates (-1..1 is on screen). */
  activeScreenBounds: { minX: number; maxX: number; minY: number; maxY: number } | null;
  lastPlacementOutcome: TrimResult["outcome"] | null;
  topDimensions: SlabDimensions | null;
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
    juiceCues: Partial<Record<"drop" | "perfect" | "crunch" | "shatter" | "nearMiss" | "milestone" | "tally" | "collapse" | "whoosh" | "thunder" | "launch" | "boom", number>>;
    musicCues: Partial<Record<"loop" | "jingle" | "duck", number>>;
    musicMuted: boolean;
    musicIntensity: number;
  };
  juice: {
    particles: number;
    stamps: number;
    rings: number;
    lastStamp: string;
    hitStop: number;
    slamming: boolean;
    swaying: boolean;
    weather: "clear" | "rain" | "snow" | "fog" | "wind" | "storm" | "aurora";
    edgeFlashes: number;
    /** Seconds since the game over began; null while playing. */
    gameOverElapsed: number | null;
    tallyShown: number;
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
      bat: number;
      contrastWash: number;
      clouds: number;
      fireworks: number;
    };
    yeti: {
      phase: "hidden" | "perched" | "takeoff" | "air" | "landing" | "leaving";
      height: number;
      /** Rendered mesh bottom minus the ledge top while perched; null otherwise or before the model loads. */
      footGap: number | null;
      overlapsObstacle: boolean;
      x: number;
      y: number;
      z: number;
    };
    visuals: {
      gorillaOpacity: number;
      ufoOpacity: number;
      batOpacity: number;
      cloudOpacity: number;
      contrastOpacity: number;
      tremorStrength: number;
      fireworksOpacity: number;
    };
    clouds: Array<{
      id: string;
      x: number;
      y: number;
      z: number;
      lane: "front" | "back";
      recycleCount: number;
    }>;
    fireworks: {
      tick: number;
      elapsedSeconds: number;
      activeShells: number;
      activeParticles: number;
      launches: number;
      primaryBursts: number;
      secondaryBursts: number;
      cleanupEvents: number;
      droppedSecondary: number;
      droppedPrimary: number;
      maxActiveParticles: number;
    };
  };
  integrity: {
    tier: "stable" | "precarious" | "unstable";
    normalizedOffset: number;
    wobbleStrength: number;
    centerOfMass: {
      x: number;
      z: number;
    };
    topCenter: {
      x: number;
      z: number;
    };
    offset: {
      x: number;
      z: number;
    };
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
      bat: "high" | "medium" | "low";
      clouds: "high" | "medium" | "low";
      tremor: "high" | "medium" | "low";
    };
  };
  debugConfig: DebugConfig;
  modelLab: ModelLabState;
  spatialDebug: {
    primaryCharacter: CharacterSpatialSnapshot | null;
    secondaryCharacter: CharacterSpatialSnapshot | null;
  };
  testMode: {
    enabled: boolean;
    paused: boolean;
    fixedStepSeconds: number;
    seed: number | null;
  };
}

export interface TestApi {
  startGame(): void;
  stopActiveSlab(): void;
  restartGame(): void;
  returnToTitle(): void;
  applyDebugConfig(config: Partial<DebugConfig>): void;
  applyRemyDebugConfig(config: Partial<{
    yawDegrees: number;
    pitchDegrees: number;
    rollDegrees: number;
    translateX: number;
    translateY: number;
    translateZ: number;
  }>): void;
  applyModelLabState(state: ModelLabStatePatch): void;
  stepSimulation(steps?: number): void;
  setPaused(paused: boolean): void;
  setActiveOffset(offset: number): boolean;
  placeAtOffset(offset: number): TrimResult["outcome"] | null;
  applyPlacementDebugMaterials(): void;
  loadCharacterPair(primaryCharacterId: string, secondaryCharacterId?: string | null): Promise<void>;
  autoPlayUntilCharacter(options?: {
    maxPlacements?: number;
    stepsPerPlacement?: number;
    placementOffset?: number;
  }): Promise<PublicGameState>;
  getState(): PublicGameState;
  /** Landed slabs' rendered scale.y and y next to their placed y (squash and stretch must settle back exactly). */
  getSlabTransforms(): Array<{ level: number; scaleY: number; y: number; expectedY: number }>;
  /** Start a cheer on the yeti and the dancers, as a perfect does. */
  forceReactions(): void;
  /** Y scales of the loaded yeti model and dancer roots (empty when none are loaded). */
  getReactionScales(): number[];
  /** Launch a distraction as the debug panel's buttons do. */
  triggerDistraction(channel: DistractionChannel): void;
  /** Last frame's renderer.info and the shell's DOM size, for scripts/perf-bench.mjs. */
  getRenderStats(): {
    calls: number;
    triangles: number;
    textures: number;
    geometries: number;
    domNodes: number;
    fireworksParticles: number;
    weather: string;
  };
}
