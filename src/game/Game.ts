import {
  AmbientLight,
  type AnimationAction,
  AnimationMixer,
  Box3,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  GridHelper,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Scene,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
} from "three";
import { clampDebugConfig, defaultDebugConfig } from "./debugConfig";
import { FeedbackManager } from "./FeedbackManager";
import { getFailureFeedbackPlan, getPlacementFeedbackPlan } from "./logic/feedback";
import {
  FACE_ROTATION,
  filterFacesByVisibility,
  resolveEaveCornerSealSize,
  resolveEaveWidth,
  resolveSlabHue,
  resolveTentaclePalette,
  resolveTentacleSegmentOffset,
  resolveWindowCountNoise,
  resolveWindowMetrics,
  resolveWindowShutterPalette,
  sampleDecorNoise,
  shouldRenderWeathering,
  shouldUseDarkWindowTrim,
} from "./logic/decor";
import { advanceOscillation } from "./logic/oscillation";
import {
  resolveCharacterFramingLookAtX,
  resolveResponsiveCameraDistance,
  resolveResponsiveCameraFov,
  samplePlacementCameraShake,
  sampleTremorCameraShake,
} from "./logic/cameraEffects";
import { sampleDayNightFrame } from "./logic/dayNight";
import { createDistractionState, updateDistractionState } from "./logic/distractions";
import {
  advanceCollapseSequence,
  createCollapseSequence,
  resolveSupplementalCollapseBurstSlabs,
  sampleCollapseFrame,
} from "./logic/collapse";
import { createCollapseVoxelSeeds, isProjectedSlabNearViewport } from "./logic/collapseVoxels";
import {
  collectArchivableLevels,
  getQualityScalars,
  resolveAdaptiveQualityPreset,
  selectDistractionLodTier,
  shouldUpdateForLod,
  toQualityPreset,
} from "./logic/performance";
import { resolveIntegrityTelemetry } from "./logic/integrity";
import { LEDGE_ANIMATION_DURATION_SECONDS, resolveLedgeDimensions, resolveLedgeFaceIndex, resolveLedgeLipPlacement, sampleLedgeAnimationScaleX } from "./logic/ledges";
import {
  getWindowHorizontalOffsets,
  resolveTentacleOutDepth,
  resolveWindowCountForFace,
  resolveWindowOutDepth,
  resolveWindowStyle,
  shouldRenderWindowsForFace,
} from "./logic/windows";
import {
  UFO_ORBIT_ANGULAR_SPEED,
  canForceDistractionChannel,
  createDistractionTimerRecord,
  getUfoOrbitDurationSeconds,
  readTestModeOptions,
  tickDistractionTimerRecord,
} from "./logic/runtime";
import { resolveFacadeStyle } from "./logic/facade";
import { JuiceLayer } from "./juice/JuiceLayer";
import { mergeByMaterial } from "./mergeByMaterial";
import { UFO_SWOOP_SECONDS, sampleUfoSwoop } from "./logic/ufoSwoop";
import { musicIntensity } from "./logic/chiptune";
import { weatherForFloor } from "./logic/weather";
import { WeatherLayer } from "./weather/WeatherLayer";
import {
  SLAM_SECONDS,
  TOWER_SWAY_SECONDS,
  sampleTowerSway,
  TALLY_DELAY_SECONDS,
  WINDOW_GLOW_SECONDS,
  WINDOW_WAVE_STEP_SECONDS,
  comboProgress,
  comboSemitones,
  comboTier,
  hitStopSeconds,
  isNearMiss,
  milestoneReached,
  placementPoints,
  sampleSlam,
  slowMoScale,
  tallyDuration,
  tallyValue,
  windowGlow,
} from "./logic/juice";
import {
  AttractCycle,
  ButtonLatch,
  INITIALS_IDLE_SECONDS,
  InitialsEntry,
  LOCK_SECONDS,
  addHighScore,
  hiScore,
  highScores,
  qualifies,
  type HighScore,
} from "./logic/arcade";
import {
  YetiMotion,
  bodyHits,
  fitYetiHeight,
  resolvePerchOffset,
  type Box as YetiObstacle,
  type Perch as YetiPerch,
  type YetiPose,
} from "./logic/yeti";
import { initializeCloudState, stepCloudState } from "./logic/clouds";
import { fireworkShellType, initializeFireworksState, stepFireworksState, type FireworksConfig, type FireworksState } from "./logic/fireworks";
import {
  loadBatModel,
  precompileBatModel,
  resolveBatModelSpan,
  sampleBatOrbitPosition,
  setBatModelOpacity,
} from "./distractions/batModel";
import {
  GORILLA_CLIP_NAMES,
  loadGorillaModel,
  precompileGorillaModel,
  resolveGorillaModelHeight,
  setGorillaModelOpacity,
  type GorillaClipName,
} from "./distractions/gorillaModel";
import {
  loadUfoModel,
  precompileUfoModel,
  resolveUfoModelWidth,
  resolveUfoOrbitAltitude,
  resolveUfoOrbitRadius,
  setUfoModelOpacity,
} from "./distractions/ufoModel";
import { createSeededRandom } from "./logic/random";
import { resolveDistractionOrbitAnchorY } from "./distractions/orbitAnchor";
import { CharacterAnimationManager, createCharacterAnimationCallbackBridge } from "./logic/characterAnimationManager";
import {
  loadCharacterCoordinatorResult,
} from "./characters/characterLoadCoordinator";
import {
  createResetCharacterRuntimeState,
  prepareLoadedCharacterRuntimeState,
  type LoadedCharacterRuntimeState,
} from "./characters/characterLoadRuntimeState";
import { buildNextRemyCharacterSelection } from "./characters/characterSelection";
import {
  applyRemyDebugConfigPatch,
  resolveBaseRemyDebugConfig,
  resolveStoredRemyDebugConfig,
  syncRemyDebugInputValues,
  syncRemyDebugValueLabels,
} from "./characters/characterDebugControls";
import {
  attachCharacterViewsToResolvedPlacement,
  createCharacterSpatialAnchorContext,
  resolveCharacterLedgePlacementFromMetadata,
  resolveCharacterTopFallbackPlacement,
  shouldUseDualCharacterLedgeMetadata,
} from "./characters/characterPlacementController";
import {
  REMY_ANIMATION_ASSETS,
  REMY_CHARACTER_ASSETS,
  REMY_DEBUG_RANGES,
  getRemyDebugDefaults,
  getRemyModelConfig,
} from "./characters/modelConfigs";
import { applyModelLabStatePatch, createModelLabState, type ModelLabStatePatch } from "./debug/modelLabState";
import { createCharacterSpatialSnapshot, createSpatialDebugSurface } from "./debug/spatialDebug";
import {
  REMY_LEDGE_SPAWN_CHANCE,
  hasRecentTentacleBurstOnFace,
  shouldKeepCurrentRemyAnchor,
  shouldSpawnDualRemyCharacters,
  shouldSpawnRemyOnLedge,
  shouldSpawnTentacleBurst,
  type TentacleBurstMarker,
} from "./logic/remy";
import { applyPlacementRecoveryTick, createRecoveryState, getRecoverySpeedMultiplier, resolveRecoveryReward } from "./logic/recovery";
import { createComboState, updateComboState } from "./logic/streak";
import { createInitialStack, getTravelSpeed, resolvePlacement, spawnActiveSlab } from "./logic/stack";
import type { RecoveryState } from "./logic/recovery";
import type { ComboState } from "./logic/streak";
import type { CharacterView, RemyCharacterId, RemyDebugConfig, RemyDebugKey } from "./characters/contracts";
import type { DistractionChannel, DistractionSnapshot, DistractionState } from "./logic/distractions";
import type { CollapseSequenceState, CollapseTrigger } from "./logic/collapse";
import type { IntegrityTelemetry } from "./logic/integrity";
import type { OscillationState } from "./logic/oscillation";
import type { DistractionLodTier, QualityPreset } from "./logic/performance";
import type { WindowStyle } from "./logic/windows";
import type { CloudCameraFrame, CloudSimulationConfig, CloudState } from "./logic/clouds";
import type { DebugConfig, GameState, PublicGameState, SlabData, TestApi, TestModeOptions, TrimResult } from "./types";

type DebugToggleKey =
  | "gridVisible"
  | "feedbackAudioEnabled"
  | "feedbackHapticsEnabled"
  | "distractionsEnabled"
  | "distractionTentacleEnabled"
  | "distractionGorillaEnabled"
  | "distractionTremorEnabled"
  | "distractionUfoEnabled"
  | "distractionBatEnabled"
  | "distractionContrastEnabled"
  | "distractionCloudEnabled"
  | "distractionFireworksEnabled"
  | "performanceAutoQualityEnabled";
type DebugNumberKey = Exclude<keyof DebugConfig, DebugToggleKey>;

interface DebrisPiece {
  mesh: Mesh;
  velocity: { x: number; y: number; z: number };
  angularVelocity: { x: number; y: number; z: number };
  remainingLifetime: number;
  /** Shatters into shards once it has fallen this far below where it was cut. */
  shatterBelowY?: number;
}

interface CollapseVoxel {
  mesh: Mesh;
  velocity: { x: number; y: number; z: number };
  angularVelocity: { x: number; y: number; z: number };
  remainingLifetime: number;
}

interface LedgeAnimation {
  mesh: Mesh;
  elapsedSeconds: number;
  durationSeconds: number;
  targetScaleX: number;
}

type FaceId = "posX" | "negX" | "posZ" | "negZ";

interface WindowFaceDescriptor {
  id: FaceId;
  span: number;
  createPosition: (offset: number, outDepth: number) => { x: number; y: number; z: number };
  rotationY: number;
  noiseSalt: number;
}

interface LedgeAnchor {
  slab: SlabData;
  slabMesh: Mesh;
  ledgeMesh: Mesh;
  faceNoiseSalt: number;
}

interface RemyAnchor {
  level: number;
  faceNoiseSalt: number;
}

interface PerformanceSnapshot {
  qualityPreset: QualityPreset;
  requestedPreset: QualityPreset;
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
    gorilla: DistractionLodTier;
    ufo: DistractionLodTier;
    bat: DistractionLodTier;
    clouds: DistractionLodTier;
    tremor: DistractionLodTier;
  };
}

const DEBUG_RANGES: Record<DebugNumberKey, { min: number; max: number; step: number; label: string }> = {
  cameraHeight: { min: 4, max: 20, step: 0.25, label: "Camera Height" },
  cameraDistance: { min: 7, max: 24, step: 0.25, label: "Camera Distance" },
  cameraLerp: { min: 0.02, max: 0.25, step: 0.01, label: "Camera Lerp" },
  cameraFramingOffset: { min: -1.5, max: 4, step: 0.05, label: "Camera Framing Offset" },
  cameraYOffset: { min: -6, max: 6, step: 0.1, label: "Camera Y" },
  baseWidth: { min: 2, max: 8, step: 0.25, label: "Block Width" },
  baseDepth: { min: 2, max: 8, step: 0.25, label: "Block Length" },
  slabHeight: { min: 1, max: 5, step: 0.1, label: "Slab Height" },
  motionRange: { min: 1, max: 10, step: 0.25, label: "Motion Range" },
  motionSpeed: { min: 0.4, max: 5, step: 0.05, label: "Move Speed" },
  speedRamp: { min: 0, max: 0.8, step: 0.02, label: "Speed Ramp" },
  perfectTolerance: { min: 0, max: 0.5, step: 0.01, label: "Perfect Window" },
  comboTarget: { min: 2, max: 12, step: 1, label: "Combo Target" },
  recoveryGrowthMultiplier: { min: 1, max: 1.5, step: 0.01, label: "Recovery Growth" },
  recoverySlowdownFactor: { min: 0.25, max: 1, step: 0.01, label: "Recovery Slowdown" },
  recoverySlowdownPlacements: { min: 0, max: 8, step: 1, label: "Slowdown Floors" },
  distractionMotionSpeed: { min: 0.2, max: 3, step: 0.05, label: "Distraction Speed" },
  distractionTentacleStartLevel: { min: 0, max: 80, step: 1, label: "Tentacle Start" },
  distractionGorillaStartLevel: { min: 0, max: 80, step: 1, label: "Gorilla Start" },
  distractionUfoStartLevel: { min: 0, max: 100, step: 1, label: "UFO Start" },
  distractionBatStartLevel: { min: 0, max: 120, step: 1, label: "Bat Start" },
  distractionCloudStartLevel: { min: 0, max: 120, step: 1, label: "Cloud Start" },
  distractionCloudCount: { min: 0, max: 12, step: 1, label: "Cloud Count" },
  distractionCloudDriftSpeed: { min: -4, max: 4, step: 0.05, label: "Cloud Drift" },
  distractionCloudSpawnBandAbove: { min: 0, max: 30, step: 0.1, label: "Cloud Spawn Above" },
  distractionCloudDespawnBandBelow: { min: 0, max: 29.5, step: 0.1, label: "Cloud Despawn Below" },
  distractionFireworksStartLevel: { min: 0, max: 120, step: 1, label: "Fireworks Start" },
  distractionFireworksLaunchIntervalMinSeconds: { min: 0.2, max: 6, step: 0.05, label: "Fireworks Launch Min" },
  distractionFireworksLaunchIntervalMaxSeconds: { min: 0.2, max: 6, step: 0.05, label: "Fireworks Launch Max" },
  distractionFireworksShellSpeedMin: { min: 1, max: 120, step: 1, label: "Fireworks Shell Speed Min" },
  distractionFireworksShellSpeedMax: { min: 1, max: 120, step: 1, label: "Fireworks Shell Speed Max" },
  distractionFireworksShellGravity: { min: 0, max: 200, step: 1, label: "Fireworks Gravity" },
  distractionFireworksShellTrailTicksMin: { min: 1, max: 240, step: 1, label: "Fireworks Trail Ticks Min" },
  distractionFireworksShellTrailTicksMax: { min: 1, max: 240, step: 1, label: "Fireworks Trail Ticks Max" },
  distractionFireworksSecondaryDelayMinSeconds: { min: 0, max: 4, step: 0.01, label: "Fireworks Secondary Delay Min" },
  distractionFireworksSecondaryDelayMaxSeconds: { min: 0, max: 4, step: 0.01, label: "Fireworks Secondary Delay Max" },
  distractionFireworksParticleLifetimeMinSeconds: { min: 0.1, max: 8, step: 0.05, label: "Fireworks Lifetime Min" },
  distractionFireworksParticleLifetimeMaxSeconds: { min: 0.1, max: 8, step: 0.05, label: "Fireworks Lifetime Max" },
  distractionFireworksMaxActiveParticles: { min: 32, max: 10000, step: 1, label: "Fireworks Max Particles" },
  distractionFireworksPrimaryParticleCount: { min: 1, max: 120, step: 1, label: "Fireworks Primary Count" },
  distractionFireworksSecondaryParticleCount: { min: 1, max: 120, step: 1, label: "Fireworks Secondary Count" },
  distractionFireworksRingBias: { min: 0, max: 1, step: 0.01, label: "Fireworks Ring Bias" },
  distractionFireworksRadialJitter: { min: 0, max: 1, step: 0.01, label: "Fireworks Radial Jitter" },
  distractionFireworksVerticalBias: { min: -1, max: 1, step: 0.01, label: "Fireworks Vertical Bias" },
  distractionFireworksSpeedJitter: { min: 0, max: 1, step: 0.01, label: "Fireworks Speed Jitter" },
  dayNightCycleBlocks: { min: 4, max: 80, step: 1, label: "Day/Night Blocks" },
  integrityPrecariousThreshold: { min: 0.35, max: 0.85, step: 0.01, label: "Precarious Threshold" },
  integrityUnstableThreshold: { min: 0.45, max: 1.2, step: 0.01, label: "Unstable Threshold" },
  integrityWobbleStrength: { min: 0, max: 1.5, step: 0.01, label: "Integrity Wobble" },
  collapseDurationSeconds: { min: 0.6, max: 3, step: 0.05, label: "Collapse Duration" },
  collapseTiltStrength: { min: 0.1, max: 1.3, step: 0.01, label: "Collapse Tilt" },
  collapseCameraPullback: { min: 0, max: 12, step: 0.1, label: "Collapse Pullback" },
  collapseDropDistance: { min: 0.5, max: 8, step: 0.1, label: "Collapse Drop" },
  performanceQualityPreset: { min: 0, max: 2, step: 1, label: "Quality Preset (0-2)" },
  performanceFrameBudgetMs: { min: 10, max: 40, step: 0.1, label: "Frame Budget ms" },
  archivalKeepRecentLevels: { min: 4, max: 40, step: 1, label: "Archive Keep Levels" },
  archivalChunkSize: { min: 2, max: 16, step: 1, label: "Archive Chunk Size" },
  lodNearDistance: { min: 2, max: 24, step: 1, label: "LOD Near Distance" },
  lodFarDistance: { min: 4, max: 48, step: 1, label: "LOD Far Distance" },
  maxActiveDebris: { min: 2, max: 80, step: 1, label: "Max Active Debris" },
  debrisPoolLimit: { min: 0, max: 120, step: 1, label: "Debris Pool Limit" },
  prebuiltLevels: { min: 1, max: 12, step: 1, label: "Starting Stack" },
  debrisLifetime: { min: 0.4, max: 4, step: 0.05, label: "Debris Lifetime" },
  debrisTumbleSpeed: { min: 0.2, max: 3, step: 0.05, label: "Debris Tumble" },
  placementShakeAmount: { min: 0, max: 1.5, step: 0.01, label: "Placement Shake" },
  tremorShakeAmount: { min: 0, max: 3, step: 0.05, label: "Tremor Y Shake" },
};

const CAMERA_X = 8;
const DEBUG_TOGGLE_META: Record<DebugToggleKey, { label: string }> = {
  gridVisible: { label: "Grid Visible" },
  feedbackAudioEnabled: { label: "Audio Feedback" },
  feedbackHapticsEnabled: { label: "Haptics Feedback" },
  distractionsEnabled: { label: "Distractions Enabled" },
  distractionTentacleEnabled: { label: "Tentacle Layer" },
  distractionGorillaEnabled: { label: "Gorilla Layer" },
  distractionTremorEnabled: { label: "Tremor Pulse" },
  distractionUfoEnabled: { label: "UFO Layer" },
  distractionBatEnabled: { label: "Bat Layer" },
  distractionContrastEnabled: { label: "Contrast Wash" },
  distractionCloudEnabled: { label: "Cloud Occlusion" },
  distractionFireworksEnabled: { label: "Fireworks" },
  performanceAutoQualityEnabled: { label: "Auto Quality" },
};

const DEBUG_DISTRACTION_CHANNELS: DistractionChannel[] = [
  "tentacle",
  "gorilla",
  "tremor",
  "ufo",
  "bat",
  "contrastWash",
  "clouds",
  "fireworks",
];
const DEBUG_DISTRACTION_LAUNCH_DURATION_SECONDS = 6;
/** Only the top few floors offer the yeti a perch, and only ledges this far inside the frame. */
const YETI_PERCH_LEVEL_WINDOW = 6;
const HIGH_SCORES_STORAGE_KEY = "tower-stacker-scores";
/** The perfect-placement window wave runs down this many floors below the new top. */
const WINDOW_WAVE_FLOORS = 12;
/** After the initials lock, the button is ignored this long so the locking hold does not restart the run. */
const GAME_OVER_INPUT_GRACE_SECONDS = 0.6;
const YETI_PERCH_SCREEN_MARGIN = 0.92;
/** Windows, sills and eaves protrude this far from a slab face. */
const YETI_FACADE_DECOR_DEPTH = 0.15;
const GORILLA_SLAM_DURATION_SECONDS = 0.2;
const STACK_LOOK_AHEAD_Y = 1.05;
const STARTUP_CAMERA_LIFT = 2.2;
const DAY_NIGHT_COLOR_LERP_SPEED = 3.2;
const DAY_NIGHT_STAR_LERP_SPEED = 4.2;
const DAY_NIGHT_NOON_FLARE_LERP_SPEED = 3.8;
const DAY_NIGHT_STAR_MAX_OPACITY = 1;
const DAY_NIGHT_NOON_FLARE_MAX_OPACITY = 0.92;
const STARTUP_CAMERA_LIFT_FADE_FLOORS = 10;
const PLACEMENT_SHAKE_DURATION_SECONDS = 0.24;
const COLLAPSE_VOXEL_SIZE = 0.38;
const COLLAPSE_VOXEL_LIFETIME_SECONDS = 2.2;
const COLLAPSE_VOXEL_MAX_COUNT = 2200;
const TENTACLE_BURST_CHANCE = 0.12;
const REMY_TENTACLE_SUPPRESSION_WINDOW_SECONDS = 0.45;
const TENTACLE_EXTENSION_MULTIPLIER = 1.75;
const TENTACLE_MAX_PERSISTED_BURSTS = 32;
const TENTACLE_WAVE_SPEED = 5.8;
const CLOUD_DEFAULT_COUNT = defaultDebugConfig.distractionCloudCount;
const REMY_DUAL_SPAWN_SPREAD_RATIO = 0.18;
const REMY_DUAL_SPAWN_MIN_SPREAD = 0.08;
const REMY_DUAL_SPAWN_EDGE_PADDING = 0.04;
const REMY_LEDGE_SPAWN_NOISE_LEVEL_MULTIPLIER = 1.53;
const REMY_LEDGE_SPAWN_NOISE_LEVEL_OFFSET = 9.41;
const REMY_LEDGE_SPAWN_NOISE_SALT_BASE = 13.73;
const DEBUG_DISTRACTION_BUTTON_META: Record<DistractionChannel, { label: string }> = {
  tentacle: { label: "Tentacle" },
  gorilla: { label: "Gorilla" },
  tremor: { label: "Tremor" },
  ufo: { label: "UFO" },
  bat: { label: "Bat" },
  contrastWash: { label: "Contrast" },
  clouds: { label: "Clouds" },
  fireworks: { label: "Fireworks" },
};

declare global {
  interface Window {
    __towerStackerTestApi?: TestApi;
  }
}

export class Game {
  private readonly debugEnabled: boolean;
  private readonly testMode: TestModeOptions;
  private simulationPaused = false;

  private readonly container: HTMLDivElement;
  /** The container's size, kept by updateMetrics on resize. */
  private viewWidth = 0;
  private viewHeight = 0;
  private readonly resizeObserver = new ResizeObserver(() => this.updateMetrics());
  private readonly shell: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly hud: HTMLDivElement;
  private readonly scoreValue: HTMLSpanElement;
  private readonly hiScoreValue: HTMLSpanElement;
  private readonly arcadePanel: HTMLDivElement;
  private readonly musicButton: HTMLButtonElement;
  private readonly heightValue: HTMLSpanElement;
  private readonly comboValue: HTMLSpanElement;
  private readonly messageValue: HTMLSpanElement;
  private readonly perfValue: HTMLSpanElement;
  private readonly overlayTitle: HTMLHeadingElement;
  private readonly overlayBody: HTMLParagraphElement;
  private readonly primaryButton: HTMLButtonElement;
  private readonly introTitle: HTMLDivElement;
  private readonly debugPanel: HTMLDivElement;
  private readonly rendererStatus: HTMLParagraphElement;
  private readonly distractionLayer: HTMLDivElement;
  private readonly gorillaActor: HTMLDivElement;
  private readonly ufoActor: HTMLDivElement;
  private readonly batActor: HTMLDivElement;
  private readonly cloudLayer: HTMLDivElement;
  private readonly fireworksActor: HTMLDivElement;
  /** Fireworks DOM nodes by entity id, reused while the entity lives. */
  private readonly fireworkNodes = new Map<string, HTMLSpanElement>();
  private readonly tremorPulse: HTMLDivElement;
  private readonly noonFlare: HTMLDivElement;

  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(50, 1, 0.1, 100);
  private readonly renderer: WebGLRenderer | null;
  private readonly stackGroup = new Group();
  private readonly archivedGroup = new Group();
  private readonly debrisGroup = new Group();
  private readonly collapseVoxelGroup = new Group();
  private readonly tentacleGroup = new Group();
  private readonly gridHelper = new GridHelper(28, 28, 0xd8b162, 0x28425f);
  private readonly ambientLight = new AmbientLight(0xffffff, 1.8);
  private readonly directionalLight = new DirectionalLight(0xfff0c8, 2.2);

  private debugConfig: DebugConfig = defaultDebugConfig;
  private readonly feedbackManager = new FeedbackManager({
    audioEnabled: defaultDebugConfig.feedbackAudioEnabled,
    hapticsEnabled: defaultDebugConfig.feedbackHapticsEnabled,
  });
  private readonly characterAnimationManager = new CharacterAnimationManager(
    createCharacterAnimationCallbackBridge({
      preload: () => this.loadRemyCharacter(),
      spawnLedgeCharacter: () => this.loadRemyCharacter(),
      update: (deltaSeconds: number) => this.updateRemyAnimation(deltaSeconds),
      release: () => this.detachRemyCharacter(),
      disposeAll: () => this.detachRemyCharacter(),
    }),
  );
  private landedSlabs: SlabData[] = [];
  private slabMeshes = new Map<number, Mesh>();
  private activeSlab: SlabData | null = null;
  private activeMesh: Mesh | null = null;
  private debrisPieces: DebrisPiece[] = [];
  private debrisPool: Mesh[] = [];
  private collapseVoxels: CollapseVoxel[] = [];
  private ledgeAnimations: LedgeAnimation[] = [];
  private oscillation: OscillationState | null = null;
  private lastFrameTime = 0;
  private gameState: GameState = "idle";
  private score = 0;
  private startingStackLevels = 0;
  private combo: ComboState = createComboState(defaultDebugConfig.comboTarget);
  private recovery: RecoveryState = createRecoveryState();
  private lastPlacementOutcome: TrimResult["outcome"] | null = null;
  private impactPulseRemaining = 0;
  private seededRandom: (() => number) | null = null;
  private distractionState: DistractionState = createDistractionState(0x53a9c321);
  private forcedDistractionTimers: Record<DistractionChannel, number> = createDistractionTimerRecord(0);
  private ufoWasActive = false;
  private ufoExitSecondsRemaining = 0;
  private ufoSwoopElapsed = 0;
  private ufoSwoopModelGone = false;
  private readonly ufoSwoopStart = new Vector3();
  /** True while the UFO's underside covers the screen: the moving slab holds still. */
  private ufoObscuring = false;
  private readonly ufoSwoopOverlay: HTMLDivElement = document.createElement("div");
  private readonly edgeFlash: HTMLDivElement = document.createElement("div");
  private readonly weather = new WeatherLayer();
  /** Off in deterministic test mode (keeps snapshots stable) unless `?weather` asks for it. */
  private readonly weatherEnabled: boolean;
  private weatherThunderArmed = false;
  private ufoOrbitWorldPosition = new Vector3();
  private readonly ufoModelRoot = new Group();
  private ufoModel: Group | null = null;
  private readonly gorillaModelRoot = new Group();
  private gorillaModel: Group | null = null;
  private gorillaMixer: AnimationMixer | null = null;
  private gorillaActions: Record<GorillaClipName, AnimationAction> | null = null;
  private readonly yetiMotion = new YetiMotion();
  private yetiPose: YetiPose | null = null;
  private yetiHeight = 0;
  private yetiObstacles: YetiObstacle[] = [];
  private readonly batModelRoot = new Group();
  private batModel: Group | null = null;
  private batMixer: AnimationMixer | null = null;
  private gorillaSlamRemaining = 0;
  private integrityTelemetry: IntegrityTelemetry = resolveIntegrityTelemetry(
    [],
    {
      precarious: defaultDebugConfig.integrityPrecariousThreshold,
      unstable: defaultDebugConfig.integrityUnstableThreshold,
    },
    defaultDebugConfig.integrityWobbleStrength,
  );
  private collapseSequence: CollapseSequenceState | null = null;
  private collapseProgress = 0;
  private collapseCameraPullback = 0;
  private simulationElapsedSeconds = 0;
  private frameCounter = 0;
  private frameTimeMs = 0;
  private placementShakeRemaining = 0;
  private averageFrameTimeMs = 0;
  private cameraLookAtX = 0;
  private cameraLookAtY = STACK_LOOK_AHEAD_Y;
  private readonly cameraCharacterWorldPosition = new Vector3();
  private readonly cameraTargetPosition = new Vector3(
    CAMERA_X,
    defaultDebugConfig.cameraHeight + defaultDebugConfig.cameraFramingOffset + defaultDebugConfig.cameraYOffset,
    defaultDebugConfig.cameraDistance,
  );
  private readonly dayNightTargetSkyColor = new Color("#07101c");
  private readonly dayNightStarSmallMaterial = new PointsMaterial({
    color: "#f6fbff",
    vertexColors: true,
    transparent: true,
    opacity: 0,
    size: 1.6,
    sizeAttenuation: false,
    depthWrite: false,
  });
  private readonly dayNightStarMediumMaterial = new PointsMaterial({
    color: "#f6fbff",
    vertexColors: true,
    transparent: true,
    opacity: 0,
    size: 2.4,
    sizeAttenuation: false,
    depthWrite: false,
  });
  private readonly dayNightStarLargeMaterial = new PointsMaterial({
    color: "#f6fbff",
    vertexColors: true,
    transparent: true,
    opacity: 0,
    size: 3.4,
    sizeAttenuation: false,
    depthWrite: false,
  });
  private readonly starFieldSmall = this.createStarField(220, this.dayNightStarSmallMaterial, -34, -10);
  private readonly starFieldMedium = this.createStarField(130, this.dayNightStarMediumMaterial, -30, -8);
  private readonly starFieldLarge = this.createStarField(65, this.dayNightStarLargeMaterial, -26, -6);
  private activeQualityPreset: QualityPreset = toQualityPreset(defaultDebugConfig.performanceQualityPreset);
  private archivedLevelSet = new Set<number>();
  private archivedChunkCount = 0;
  private distractionLod: PerformanceSnapshot["distractionLod"] = {
    gorilla: "high",
    ufo: "high",
    bat: "high",
    clouds: "high",
    tremor: "high",
  };
  private statusMessage = "Line up the moving slab and keep the tower alive.";
  private highScoreTable: HighScore[] = this.loadHighScores();
  private initials: InitialsEntry | null = null;
  private readonly attract = new AttractCycle(this.arcadeNow());
  private readonly mainButton = new ButtonLatch();
  /** The current press began during initials entry: its release (and nothing else) belongs to that entry. */
  private pressOwnedByInitials = false;
  private restartBlockedUntil = 0;
  private arcadePanelHtml = "";
  private readonly juice = new JuiceLayer();
  /** Landed slab squash/stretch: the mesh and how long it has been settling. */
  private slam: { mesh: Mesh; elapsed: number; strength: number; baseY: number; height: number } | null = null;
  private hitStopRemaining = 0;
  /** The tower rocks on its base after each hit. */
  private towerSway: { elapsed: number; strength: number; axis: "x" | "z" } | null = null;
  private cameraKick = 0;
  /** Milestone zoom-out: extra camera distance that eases back. */
  private milestoneZoom = 0;
  private windowWave: { elapsed: number; topLevel: number } | null = null;
  /** Seconds since the game over began (drives slow motion and the score tally); null while playing. */
  private gameOverElapsed: number | null = null;
  private tallyShown = -1;
  private gameOverFinaleQueued = false;
  /** Dancer reactions: squash-hop on perfects, shiver on near misses. */
  private dancerReaction: { kind: "cheer" | "panic"; elapsed: number } | null = null;
  private yetiReaction: { kind: "cheer" | "panic"; elapsed: number } | null = null;
  private readonly windowGlassMaterials = new Map<number, MeshStandardMaterial>();
  private introExitTimeoutId: number | null = null;
  private introHideTimeoutId: number | null = null;
  private readonly windowTexture = this.createWindowTexture();
  private readonly eavesTexture = this.createEavesTexture();
  private readonly weatheringTexture = this.createWeatheringTexture();
  private readonly brickTexture = this.createBrickTexture();
  private readonly sidingTexture = this.createSidingTexture();
  private cloudState: CloudState | null = null;
  private cloudSimulationSeed = 0;
  private fireworksState: FireworksState | null = null;
  private fireworksSimulationSeed = 0;
  private fireworksVolleyRemaining = 0;
  private tentacleBurstKeys: string[] = [];
  private remyView: CharacterView | null = null;
  private remyMixer: AnimationMixer | null = null;
  private remySecondaryView: CharacterView | null = null;
  private remySecondaryMixer: AnimationMixer | null = null;
  private remyDebugConfig: RemyDebugConfig = getRemyDebugDefaults("remy");
  private activeRemyCharacterId: RemyCharacterId | null = null;
  private activeRemySecondaryCharacterId: RemyCharacterId | null = null;
  private readonly remyCharacterDebugConfigs = new Map<RemyCharacterId, RemyDebugConfig>();
  private remyAnchor: RemyAnchor | null = null;
  private remySuppressedByTentacles = false;
  private remyLoadGeneration = 0;
  private remySelectionSerial = 0;
  private remyCharacterRotationIndex = 0;
  private remyLastAnimationIndex: number | null = null;
  private remyIsLoading = false;
  private remyRefreshPending = false;
  private remyAppearanceRefreshPending = false;
  private activeBlockMotionPaused = false;
  private pauseBlockMotionButton: HTMLButtonElement | null = null;
  private readonly modelLabState = createModelLabState(false);
  private readonly spatialDebugSurface = createSpatialDebugSurface();

  public constructor(container: HTMLDivElement) {
    this.container = container;
    const query = window.location.search;
    this.debugEnabled = new URLSearchParams(query).has("debug");
    this.testMode = readTestModeOptions(query);
    this.weatherEnabled = !this.testMode.enabled || new URLSearchParams(query).has("weather");
    this.simulationPaused = this.testMode.enabled && this.testMode.startPaused;
    this.remyDebugConfig = resolveStoredRemyDebugConfig({
      characterId: this.activeRemyCharacterId,
      storedConfigs: this.remyCharacterDebugConfigs,
      testMode: this.testMode.enabled,
    });
    const modelLabEnabled = this.debugEnabled || this.testMode.enabled;
    this.modelLabState.enabled = modelLabEnabled;

    this.shell = document.createElement("div");
    this.shell.className = "game-shell";
    this.shell.dataset.testMode = this.testMode.enabled ? "on" : "off";
    this.shell.addEventListener("pointerdown", this.handlePointerStop);
    this.shell.addEventListener("touchstart", this.handleTouchStart, { passive: false });
    this.shell.addEventListener("touchend", this.handleButtonRelease);
    this.shell.addEventListener("touchcancel", this.handleButtonRelease);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "game-canvas";

    this.hud = document.createElement("div");
    this.hud.className = "hud";

    this.scoreValue = document.createElement("span");
    this.scoreValue.className = "hud__value";
    this.scoreValue.dataset.testid = "score-value";

    this.hiScoreValue = document.createElement("span");
    this.hiScoreValue.className = "hud__value";
    this.hiScoreValue.dataset.testid = "hi-score-value";

    this.musicButton = document.createElement("button");
    this.musicButton.type = "button";
    this.musicButton.className = "music-toggle";
    this.musicButton.dataset.testid = "music-toggle";
    this.musicButton.addEventListener("click", () => this.toggleMusic());

    this.arcadePanel = document.createElement("div");
    this.arcadePanel.className = "arcade-panel";
    this.arcadePanel.dataset.testid = "arcade-panel";

    this.heightValue = document.createElement("span");
    this.heightValue.className = "hud__value";
    this.heightValue.dataset.testid = "height-value";

    this.comboValue = document.createElement("span");
    this.comboValue.className = "hud__value";
    this.comboValue.dataset.testid = "combo-value";

    this.messageValue = document.createElement("span");
    this.messageValue.className = "hud__message";
    this.messageValue.dataset.testid = "status-message";

    this.perfValue = document.createElement("span");
    this.perfValue.className = "hud__message hud__message--compact";
    this.perfValue.dataset.testid = "perf-message";

    this.overlayTitle = document.createElement("h1");
    this.overlayTitle.dataset.testid = "overlay-title";
    this.overlayBody = document.createElement("p");
    this.overlayBody.dataset.testid = "overlay-body";
    this.primaryButton = document.createElement("button");
    this.introTitle = document.createElement("div");
    this.debugPanel = document.createElement("div");
    this.rendererStatus = document.createElement("p");
    this.distractionLayer = document.createElement("div");
    this.gorillaActor = document.createElement("div");
    this.ufoActor = document.createElement("div");
    this.batActor = document.createElement("div");
    this.cloudLayer = document.createElement("div");
    this.fireworksActor = document.createElement("div");
    this.tremorPulse = document.createElement("div");
    this.noonFlare = document.createElement("div");
    this.renderer = this.createRenderer();

    this.scene.background = new Color("#07101c");
    this.updateMetrics();
    this.buildScene();
    this.buildHud();
    this.buildDistractionOverlay();
    this.loadGorillaModelAsset();
    this.loadUfoModelAsset();
    this.loadBatModelAsset();
    this.resetWorld();
  }

  public mount(): void {
    this.container.replaceChildren(this.shell);
    this.ufoSwoopOverlay.className = "ufo-swoop";
    this.ufoSwoopOverlay.dataset.testid = "ufo-swoop";
    this.ufoSwoopOverlay.innerHTML = `<div class="ufo-swoop__hull"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div><div class="ufo-swoop__flash"></div>`;
    this.edgeFlash.className = "edge-flash";
    this.edgeFlash.dataset.testid = "edge-flash";
    this.shell.append(this.canvas, this.weather.canvas, this.distractionLayer, this.juice.overlay, this.edgeFlash, this.ufoSwoopOverlay, this.hud, this.introTitle);
    this.updateMetrics();
    this.applyDebugConfig(this.debugConfig);
    this.startGame();
    this.showIntroTitle();
    window.requestAnimationFrame(this.tick);
    window.addEventListener("resize", this.handleResize);
    this.resizeObserver.observe(this.container);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("pointerup", this.handleButtonRelease);
    window.addEventListener("pointercancel", this.handleButtonRelease);
    window.addEventListener("blur", this.handleButtonRelease);

    // ?bench exposes the API on the real game (scripts/perf-bench.mjs) without test mode's pauses and fixed seed.
    if (this.testMode.enabled || new URLSearchParams(window.location.search).has("bench")) {
      window.__towerStackerTestApi = this.createTestApi();
    }
  }

  private buildScene(): void {
    this.camera.position.set(
      CAMERA_X,
      this.debugConfig.cameraHeight + this.debugConfig.cameraFramingOffset + this.debugConfig.cameraYOffset,
      resolveResponsiveCameraDistance(this.debugConfig.cameraDistance, this.camera.aspect),
    );
    this.gridHelper.position.y = -12;
    this.starFieldSmall.position.set(0, 0, -64);
    this.starFieldMedium.position.set(0, 0, -64);
    this.starFieldLarge.position.set(0, 0, -64);
    this.camera.add(this.starFieldSmall, this.starFieldMedium, this.starFieldLarge);
    this.scene.add(this.camera);
    this.gorillaModelRoot.visible = false;
    this.ufoModelRoot.visible = false;
    this.batModelRoot.visible = false;
    this.scene.add(
      this.stackGroup,
      this.archivedGroup,
      this.debrisGroup,
      this.collapseVoxelGroup,
      this.tentacleGroup,
      this.gorillaModelRoot,
      this.ufoModelRoot,
      this.batModelRoot,
      this.spatialDebugSurface.root,
      this.gridHelper,
      this.juice.root,
    );

    this.directionalLight.position.set(10, 18, 12);
    this.scene.add(this.ambientLight, this.directionalLight);
  }

  private buildHud(): void {
    const topbar = document.createElement("div");
    topbar.className = "hud__topbar";
    topbar.innerHTML = this.debugEnabled
      ? `
      <div class="hud__card">
        <span class="hud__label">Score</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Hi Score</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Height</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Combo</span>
      </div>
      <div class="hud__card hud__card--wide" data-testid="status-card">
        <span class="hud__label">Status</span>
      </div>
      <div class="hud__card hud__card--wide" data-testid="perf-card">
        <span class="hud__label">Perf</span>
      </div>
    `
      : `
      <div class="hud__card">
        <span class="hud__label">Score</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Hi Score</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Height</span>
      </div>
      <div class="hud__card">
        <span class="hud__label">Combo</span>
      </div>
    `;

    const cards = topbar.querySelectorAll(".hud__card");
    cards[0]?.append(this.scoreValue);
    cards[1]?.append(this.hiScoreValue);
    cards[2]?.append(this.heightValue);
    cards[3]?.append(this.comboValue);
    if (this.debugEnabled) {
      cards[4]?.append(this.messageValue);
      cards[5]?.append(this.perfValue);
    }

    const overlay = document.createElement("section");
    overlay.className = "overlay";
    overlay.dataset.testid = "menu-overlay";

    this.primaryButton.className = "button button--primary";
    this.primaryButton.type = "button";
    this.primaryButton.addEventListener("click", this.handlePrimaryAction);

    const actions = document.createElement("div");
    actions.className = "overlay__actions";
    actions.append(this.primaryButton);

    this.rendererStatus.className = "overlay__status";

    overlay.append(this.overlayTitle, this.arcadePanel);
    if (this.debugEnabled) {
      overlay.append(this.overlayBody, this.rendererStatus);
    }
    overlay.append(actions);

    this.introTitle.className = "intro-title";
    this.introTitle.dataset.testid = "intro-title";
    this.introTitle.textContent = "Tower stacker";

    this.debugPanel.className = "debug-panel";
    this.debugPanel.dataset.testid = "debug-panel";
    this.debugPanel.append(this.createDebugControls());

    const musicMuted = this.feedbackManager.getSnapshot().musicMuted;
    this.musicButton.textContent = musicMuted ? "M · MUSIC OFF" : "M · MUSIC ON";
    this.musicButton.setAttribute("aria-pressed", String(!musicMuted));
    this.hud.append(topbar, overlay, this.musicButton);
    if (this.debugEnabled) {
      this.hud.append(this.debugPanel);
    }
  }

  private buildDistractionOverlay(): void {
    this.distractionLayer.className = "distraction-layer";

    this.gorillaActor.className = "distraction-actor distraction-actor--gorilla";
    this.gorillaActor.dataset.testid = "actor-gorilla";
    this.gorillaActor.dataset.modelState = "loading";
    this.gorillaActor.dataset.modelVisible = "false";

    this.ufoActor.className = "distraction-actor distraction-actor--ufo";
    this.ufoActor.dataset.testid = "actor-ufo";
    this.ufoActor.dataset.modelState = "loading";
    this.ufoActor.dataset.modelVisible = "false";

    this.batActor.className = "distraction-actor distraction-actor--bat";
    this.batActor.dataset.testid = "actor-bat";
    this.batActor.dataset.modelState = "loading";
    this.batActor.dataset.modelVisible = "false";

    this.cloudLayer.className = "distraction-clouds";
    this.cloudLayer.dataset.testid = "actor-clouds";
    for (let index = 0; index < CLOUD_DEFAULT_COUNT; index += 1) {
      this.cloudLayer.append(this.createCloudNode());
    }

    this.fireworksActor.className = "distraction-fireworks";
    this.fireworksActor.dataset.testid = "actor-fireworks";

    this.tremorPulse.className = "distraction-tremor";
    this.tremorPulse.dataset.testid = "actor-tremor";

    this.noonFlare.className = "distraction-noon-flare";
    this.noonFlare.dataset.testid = "actor-noon-flare";

    this.distractionLayer.append(
      this.noonFlare,
      this.gorillaActor,
      this.ufoActor,
      this.batActor,
      this.cloudLayer,
      this.fireworksActor,
      this.tremorPulse,
    );
  }

  private loadGorillaModelAsset(): void {
    if (!this.renderer) {
      this.gorillaActor.dataset.modelState = "fallback";
      return;
    }

    const targetHeight = resolveGorillaModelHeight(this.debugConfig.slabHeight, this.camera.aspect);
    void loadGorillaModel(targetHeight)
      .then(async ({ model, mixer, actions }) => {
        this.gorillaModelRoot.clear();
        this.gorillaModelRoot.add(model);
        this.gorillaActor.dataset.modelState = "warming";
        await precompileGorillaModel(this.renderer!, this.scene, this.camera, this.gorillaModelRoot);
        this.gorillaModel = model;
        this.gorillaMixer = mixer;
        this.gorillaActions = actions;
        this.gorillaActor.dataset.modelState = "ready";
        this.gorillaActor.classList.add("distraction-actor--gorilla-model-ready");
      })
      .catch((error: unknown) => {
        this.gorillaModelRoot.clear();
        this.gorillaModel = null;
        this.gorillaMixer = null;
        this.gorillaActions = null;
        this.gorillaActor.dataset.modelState = "fallback";
        this.gorillaActor.classList.remove("distraction-actor--gorilla-model-ready");
        console.warn("Failed to load and precompile the gorilla model; keeping the CSS fallback.", error);
      });
  }

  private loadUfoModelAsset(): void {
    if (!this.renderer) {
      this.ufoActor.dataset.modelState = "fallback";
      return;
    }

    const targetWidth = resolveUfoModelWidth(this.debugConfig.slabHeight, this.camera.aspect);
    void loadUfoModel(targetWidth)
      .then(async (model) => {
        this.ufoModelRoot.clear();
        this.ufoModelRoot.add(model);
        this.ufoActor.dataset.modelState = "warming";
        await precompileUfoModel(this.renderer!, this.scene, this.camera, this.ufoModelRoot);
        this.ufoModel = model;
        this.ufoActor.dataset.modelState = "ready";
        this.ufoActor.classList.add("distraction-actor--ufo-model-ready");
      })
      .catch((error: unknown) => {
        this.ufoModelRoot.clear();
        this.ufoModel = null;
        this.ufoActor.dataset.modelState = "fallback";
        this.ufoActor.classList.remove("distraction-actor--ufo-model-ready");
        console.warn("Failed to load and precompile the UFO model; keeping the CSS fallback.", error);
      });
  }

  private loadBatModelAsset(): void {
    if (!this.renderer) {
      this.batActor.dataset.modelState = "fallback";
      return;
    }

    const targetSpan = resolveBatModelSpan(this.debugConfig.slabHeight, this.camera.aspect);
    void loadBatModel(targetSpan)
      .then(async ({ model, mixer }) => {
        this.batModelRoot.clear();
        this.batModelRoot.add(model);
        this.batActor.dataset.modelState = "warming";
        await precompileBatModel(this.renderer!, this.scene, this.camera, this.batModelRoot);
        this.batModel = model;
        this.batMixer = mixer;
        this.batActor.dataset.modelState = "ready";
        this.batActor.classList.add("distraction-actor--bat-model-ready");
      })
      .catch((error: unknown) => {
        this.batModelRoot.clear();
        this.batModel = null;
        this.batMixer = null;
        this.batActor.dataset.modelState = "fallback";
        this.batActor.classList.remove("distraction-actor--bat-model-ready");
        console.warn("Failed to load and precompile the bat model; keeping the CSS fallback.", error);
      });
  }

  private createDebugControls(): DocumentFragment {
    const fragment = document.createDocumentFragment();
    const header = document.createElement("div");
    header.className = "debug-panel__header";

    const title = document.createElement("h2");
    title.textContent = "Runtime Debug";

    const body = document.createElement("div");
    body.className = "debug-panel__body";
    body.dataset.testid = "debug-panel-body";
    body.id = "tower-stacker-debug-panel-body";

    const collapseButton = document.createElement("button");
    collapseButton.type = "button";
    collapseButton.className = "button button--secondary debug-panel__collapse";
    collapseButton.dataset.testid = "debug-panel-toggle";
    collapseButton.setAttribute("aria-controls", body.id);
    collapseButton.setAttribute("aria-expanded", "true");
    collapseButton.textContent = "Hide debug";
    collapseButton.addEventListener("click", () => {
      const collapsed = !this.debugPanel.classList.contains("debug-panel--collapsed");
      this.debugPanel.classList.toggle("debug-panel--collapsed", collapsed);
      body.hidden = collapsed;
      collapseButton.setAttribute("aria-expanded", String(!collapsed));
      collapseButton.textContent = collapsed ? "Show debug" : "Hide debug";
    });

    header.append(title, collapseButton);
    body.append(
      this.createDistractionLaunchControls(),
      this.createNormalizeBlockControl(),
      this.createBlockMotionControl(),
      this.createRemyPlacementControls(),
    );
    fragment.append(header, body);

    (Object.entries(DEBUG_RANGES) as [DebugNumberKey, (typeof DEBUG_RANGES)[DebugNumberKey]][]).forEach(
      ([key, meta]) => {
        const label = document.createElement("label");
        const row = document.createElement("div");
        row.className = "debug-panel__row";

        const value = document.createElement("span");
        value.dataset.debugValue = key;

        const name = document.createElement("span");
        name.textContent = meta.label;
        row.append(name, value);

        const input = document.createElement("input");
        input.type = "range";
        input.min = String(meta.min);
        input.max = String(meta.max);
        input.step = String(meta.step);
        input.value = String(this.debugConfig[key]);
        input.dataset.debugKey = key;
        input.addEventListener("input", () => {
          const integerKeys: DebugNumberKey[] = [
            "comboTarget",
            "recoverySlowdownPlacements",
            "prebuiltLevels",
            "performanceQualityPreset",
            "archivalKeepRecentLevels",
            "archivalChunkSize",
            "lodNearDistance",
            "lodFarDistance",
            "maxActiveDebris",
            "debrisPoolLimit",
            "distractionBatStartLevel",
            "distractionCloudCount",
            "distractionFireworksStartLevel",
            "distractionFireworksShellSpeedMin",
            "distractionFireworksShellSpeedMax",
            "distractionFireworksShellTrailTicksMin",
            "distractionFireworksShellTrailTicksMax",
            "distractionFireworksMaxActiveParticles",
            "distractionFireworksPrimaryParticleCount",
            "distractionFireworksSecondaryParticleCount",
            "dayNightCycleBlocks",
          ];
          const rawValue = Number(input.value);
          const nextConfig = {
            ...this.debugConfig,
            [key]: integerKeys.includes(key) ? Math.round(rawValue) : rawValue,
          };
          this.applyDebugConfig(nextConfig);
          this.renderHud();
        });

        label.append(row, input);
        body.append(label);
      },
    );

    (Object.entries(DEBUG_TOGGLE_META) as [DebugToggleKey, { label: string }][]).forEach(([key, meta]) => {
      const toggleLabel = document.createElement("label");
      toggleLabel.textContent = meta.label;

      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.checked = this.debugConfig[key];
      toggle.dataset.debugKey = key;
      toggle.addEventListener("change", () => {
        this.applyDebugConfig({
          ...this.debugConfig,
          [key]: toggle.checked,
        });
        this.renderHud();
      });

      toggleLabel.append(toggle);
      body.append(toggleLabel);
    });

    return fragment;
  }

  private createDistractionLaunchControls(): HTMLElement {
    const distractionLaunch = document.createElement("section");
    distractionLaunch.className = "debug-panel__actions";

    const distractionLaunchTitle = document.createElement("h3");
    distractionLaunchTitle.className = "debug-panel__actions-title";
    distractionLaunchTitle.textContent = "Launch Distractions";
    distractionLaunch.append(distractionLaunchTitle);

    const launchGrid = document.createElement("div");
    launchGrid.className = "debug-panel__actions-grid";

    DEBUG_DISTRACTION_CHANNELS.forEach((channel) => {
      const launchButton = document.createElement("button");
      launchButton.type = "button";
      launchButton.className = "button button--secondary debug-panel__action";
      launchButton.dataset.testid = `debug-launch-${channel}`;
      launchButton.textContent = DEBUG_DISTRACTION_BUTTON_META[channel].label;
      launchButton.addEventListener("click", () => {
        this.triggerDebugDistraction(channel);
      });
      launchGrid.append(launchButton);
    });

    distractionLaunch.append(launchGrid);
    return distractionLaunch;
  }

  private createNormalizeBlockControl(): HTMLElement {
    const section = document.createElement("section");
    section.className = "debug-panel__actions";

    const title = document.createElement("h3");
    title.className = "debug-panel__actions-title";
    title.textContent = "Block Dimensions";

    const normalizeButton = document.createElement("button");
    normalizeButton.type = "button";
    normalizeButton.className = "button button--secondary debug-panel__action";
    normalizeButton.dataset.testid = "debug-normalize-block";
    normalizeButton.textContent = "Normalize W/L/H";
    normalizeButton.addEventListener("click", () => {
      const averageDimension = Number(
        ((this.debugConfig.baseWidth + this.debugConfig.baseDepth + this.debugConfig.slabHeight) / 3).toFixed(2),
      );
      this.applyDebugConfig({
        ...this.debugConfig,
        baseWidth: averageDimension,
        baseDepth: averageDimension,
        slabHeight: averageDimension,
      });
      this.renderHud();
    });

    section.append(title, normalizeButton);
    return section;
  }

  private createBlockMotionControl(): HTMLElement {
    const section = document.createElement("section");
    section.className = "debug-panel__actions";

    const title = document.createElement("h3");
    title.className = "debug-panel__actions-title";
    title.textContent = "Block Motion";

    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.className = "button button--secondary debug-panel__action";
    toggleButton.dataset.testid = "debug-toggle-block-motion";
    toggleButton.addEventListener("click", () => {
      if (this.simulationPaused) {
        this.simulationPaused = false;
        this.activeBlockMotionPaused = false;
        this.renderHud();
        this.updateBlockMotionButtonLabel();
        return;
      }

      this.activeBlockMotionPaused = !this.activeBlockMotionPaused;
      this.updateBlockMotionButtonLabel();
    });

    this.pauseBlockMotionButton = toggleButton;
    this.updateBlockMotionButtonLabel();

    section.append(title, toggleButton);
    return section;
  }

  private updateBlockMotionButtonLabel(): void {
    if (!this.pauseBlockMotionButton) {
      return;
    }

    if (this.simulationPaused) {
      this.pauseBlockMotionButton.textContent = "Resume Simulation";
      return;
    }

    this.pauseBlockMotionButton.textContent = this.activeBlockMotionPaused ? "Resume Block Motion" : "Pause Block Motion";
  }

  private createRemyPlacementControls(): HTMLElement {
    const section = document.createElement("section");
    section.className = "debug-panel__actions";

    const title = document.createElement("h3");
    title.className = "debug-panel__actions-title";
    title.textContent = "Remy Placement";
    section.append(title);

    (Object.entries(REMY_DEBUG_RANGES) as [RemyDebugKey, (typeof REMY_DEBUG_RANGES)[RemyDebugKey]][]).forEach(
      ([key, meta]) => {
        const label = document.createElement("label");
        const row = document.createElement("div");
        row.className = "debug-panel__row";

        const value = document.createElement("span");
        value.dataset.remyDebugValue = key;

        const name = document.createElement("span");
        name.textContent = meta.label;
        row.append(name, value);

        const input = document.createElement("input");
        input.type = "range";
        input.min = String(meta.min);
        input.max = String(meta.max);
        input.step = String(meta.step);
        input.value = String(this.remyDebugConfig[key]);
        input.dataset.remyDebugKey = key;
        input.addEventListener("input", () => {
          this.applyRemyDebugConfig({
            [key]: Number(input.value),
          });
        });

        label.append(row, input);
        section.append(label);
      },
    );

    const resetButton = document.createElement("button");
    resetButton.type = "button";
    resetButton.className = "button button--secondary debug-panel__action";
    resetButton.dataset.testid = "debug-reset-remy-placement";
    resetButton.textContent = "Reset Remy Placement";
    resetButton.addEventListener("click", () => {
      this.applyRemyDebugConfig(resolveBaseRemyDebugConfig(this.activeRemyCharacterId, { testMode: this.testMode.enabled }));
    });

    section.append(resetButton);

    if (this.modelLabState.enabled) {
      section.append(
        this.createModelLabToggleControl("Show Spatial Helpers", "showSpatialHelpers", "debug-toggle-spatial-helpers"),
        this.createModelLabToggleControl("Force Top Placement Lab", "forceTopFallback", "debug-toggle-force-top-lab"),
        this.createModelLabToggleControl("Overhead Ledge View", "overheadInspectionView", "debug-toggle-overhead-ledge-view"),
      );
    }

    this.syncRemyDebugControlSurface();
    return section;
  }

  private createModelLabToggleControl(
    labelText: string,
    key: keyof Omit<typeof this.modelLabState, "enabled">,
    testId: string,
  ): HTMLLabelElement {
    const label = document.createElement("label");
    label.className = "debug-panel__toggle";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = this.modelLabState[key];
    input.dataset.modelLabKey = key;
    input.dataset.testid = testId;
    input.addEventListener("change", () => {
      this.applyModelLabState({
        [key]: input.checked,
      });
    });

    const text = document.createElement("span");
    text.textContent = labelText;
    label.append(input, text);
    return label;
  }

  private getRemyModelConfigForCharacter(characterId: RemyCharacterId | null = this.activeRemyCharacterId) {
    return getRemyModelConfig(characterId ?? "remy");
  }

  private getRemyPlacementConfigForCharacter(characterId: RemyCharacterId | null = this.activeRemyCharacterId) {
    return this.getRemyModelConfigForCharacter(characterId).placement;
  }

  private getRemyPreparationConfigForCharacter(characterId: RemyCharacterId | null = this.activeRemyCharacterId) {
    return this.getRemyModelConfigForCharacter(characterId).preparation;
  }

  private syncRemyDebugControlSurface(): void {
    syncRemyDebugInputValues(
      this.debugPanel.querySelectorAll<HTMLInputElement>("[data-remy-debug-key]"),
      this.remyDebugConfig,
    );
    syncRemyDebugValueLabels(
      this.debugPanel.querySelectorAll<HTMLElement>("[data-remy-debug-value]"),
      this.remyDebugConfig,
    );
  }

  private applyRemyDebugConfig(config: Partial<RemyDebugConfig>): void {
    const nextState = applyRemyDebugConfigPatch({
      currentConfig: this.remyDebugConfig,
      patch: config,
      activeCharacterId: this.activeRemyCharacterId,
      storedConfigs: this.remyCharacterDebugConfigs,
    });

    this.remyDebugConfig = nextState.nextConfig;
    this.remyCharacterDebugConfigs.clear();
    nextState.nextStoredConfigs.forEach((value, key) => {
      this.remyCharacterDebugConfigs.set(key, value);
    });

    this.syncRemyDebugControlSurface();
    this.placeRemyOnTopLedge();
  }

  private applyModelLabState(state: ModelLabStatePatch): void {
    const nextState = applyModelLabStatePatch(this.modelLabState, state);
    this.modelLabState.showSpatialHelpers = nextState.showSpatialHelpers;
    this.modelLabState.forceTopFallback = nextState.forceTopFallback;
    this.modelLabState.overheadInspectionView = nextState.overheadInspectionView;
    this.shell.classList.toggle("game-shell--overhead-inspection", this.modelLabState.overheadInspectionView);

    this.debugPanel.querySelectorAll<HTMLInputElement>("[data-model-lab-key]").forEach((input) => {
      const key = input.dataset.modelLabKey as keyof Omit<typeof this.modelLabState, "enabled"> | undefined;
      if (!key) {
        return;
      }

      input.checked = this.modelLabState[key];
    });

    this.ensureModelLabCharacterLoaded();
    this.refreshSpatialDebugSurface();
    if (state.forceTopFallback !== undefined) {
      this.placeRemyOnTopLedge();
    }
  }

  private ensureModelLabCharacterLoaded(): void {
    if (!this.modelLabState.enabled || this.remyView || this.remyIsLoading) {
      return;
    }

    this.loadRemyCharacter();
  }

  private readonly handlePrimaryAction = (): void => {
    this.feedbackManager.primeFromGesture();

    if (this.gameState === "playing") {
      this.returnToTitle();
      return;
    }

    this.startGame();
  };

  private readonly handleResize = (): void => {
    this.updateMetrics();
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (event.code !== "Space" && event.code !== "Enter") {
      return;
    }

    if (event.target instanceof HTMLElement) {
      const tagName = event.target.tagName;
      if (tagName === "INPUT" || tagName === "BUTTON") {
        return;
      }
    }

    event.preventDefault();
    this.feedbackManager.primeFromGesture();
    this.mainButton.up();
    const ownedByInitials = this.pressOwnedByInitials;
    this.pressOwnedByInitials = false;

    if (this.initials) {
      this.initials.up(this.arcadeNow());
      this.renderHud();
      return;
    }
    if (ownedByInitials) {
      return;
    }

    if (this.gameState === "playing") {
      this.stopActiveSlab();
      return;
    }

    if (this.gameState === "idle" || this.gameState === "game_over") {
      this.restartFromInput();
    }
  };

  /** Press of the one button. Initials entry needs the press itself (tap vs hold); joystick key repeats are ignored. */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === "KeyM" && !event.repeat) {
      this.toggleMusic();
      return;
    }
    if (event.code !== "Space" && event.code !== "Enter") {
      return;
    }
    if (event.target instanceof HTMLElement && (event.target.tagName === "INPUT" || event.target.tagName === "BUTTON")) {
      return;
    }
    event.preventDefault();
    this.buttonDown(event.repeat);
  };

  private readonly handleButtonRelease = (): void => {
    if (!this.mainButton.held) {
      return;
    }
    this.mainButton.up();
    this.pressOwnedByInitials = false;
    if (this.initials) {
      this.initials.up(this.arcadeNow());
      this.renderHud();
    }
  };

  private buttonDown(repeat: boolean): boolean {
    if (!this.mainButton.down(repeat)) {
      return false;
    }
    const now = this.arcadeNow();
    const wasAttract = this.attract.page !== null;
    this.attract.input(now);
    if (wasAttract) {
      this.renderHud();
    }
    this.pressOwnedByInitials = this.initials !== null;
    if (this.initials) {
      this.initials.down(now);
      this.renderHud();
    }
    return true;
  }

  /** The debug panel, and the game-over card except during initials entry, take their own clicks. */
  private isOutsidePlayInput(target: Element): boolean {
    if (target.closest(".debug-panel, button, input")) {
      return true;
    }
    return this.initials === null && target.closest(".overlay") !== null;
  }

  private toggleMusic(): void {
    const muted = this.feedbackManager.toggleMusicMuted();
    this.musicButton.textContent = muted ? "M · MUSIC OFF" : "M · MUSIC ON";
    this.musicButton.setAttribute("aria-pressed", String(!muted));
  }

  private arcadeNow(): number {
    return (typeof performance === "undefined" ? Date.now() : performance.now()) / 1000;
  }

  private loadHighScores(): HighScore[] {
    try {
      return highScores(JSON.parse(window.localStorage.getItem(HIGH_SCORES_STORAGE_KEY) ?? "[]"));
    } catch {
      return [];
    }
  }

  /** Initials entry locks on a hold or after idling; the idle game-over screen rotates the attract pages. */
  private tickArcade(): void {
    const now = this.arcadeNow();
    const entry = this.initials;
    if (entry) {
      const index = entry.index;
      entry.tick(now);
      if (entry.done) {
        this.highScoreTable = addHighScore(this.highScoreTable, { initials: entry.text, score: this.score });
        try {
          window.localStorage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(this.highScoreTable));
        } catch {
          // Storage may be unavailable (private mode); the table still shows for this session.
        }
        this.initials = null;
        this.restartBlockedUntil = now + GAME_OVER_INPUT_GRACE_SECONDS;
        this.attract.input(now);
        this.renderHud();
      } else if (entry.index !== index || this.mainButton.held) {
        this.renderHud();
      }
    }
    const page = this.attract.page;
    this.attract.tick(now, this.gameState === "game_over" && this.initials === null);
    if (this.attract.page !== page) {
      this.renderHud();
    }
  }

  /** Game over: restart on the button, except while initials are open or right after they lock. */
  private restartFromInput(): void {
    if (this.initials || this.arcadeNow() < this.restartBlockedUntil) {
      return;
    }
    this.startGame();
  }

  private readonly handlePointerStop = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }

    const target = event.target;
    if (target instanceof Element && this.isOutsidePlayInput(target)) {
      return;
    }

    this.feedbackManager.primeFromGesture();
    this.buttonDown(false);
    if (this.initials) {
      return;
    }

    if (this.gameState === "playing") {
      this.stopActiveSlab();
      return;
    }

    if (this.gameState === "game_over") {
      this.restartFromInput();
    }
  };

  private readonly handleTouchStart = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      return;
    }

    if (event.target instanceof Element && this.isOutsidePlayInput(event.target)) {
      return;
    }

    event.preventDefault();

    this.feedbackManager.primeFromGesture();
    this.buttonDown(false);
    if (this.initials) {
      return;
    }

    if (this.gameState === "playing") {
      this.stopActiveSlab();
      return;
    }

    if (this.gameState === "game_over") {
      this.restartFromInput();
    }
  };

  private readonly tick = (timestamp: number): void => {
    const deltaSeconds = this.lastFrameTime === 0 ? 0 : (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    this.updatePerformanceFrameTimes(deltaSeconds);

    if (!this.simulationPaused) {
      this.runSimulationStep(deltaSeconds);
    } else {
      this.updateImpactPulse(deltaSeconds);
      this.updateDistractionActors(0);
      this.updateCamera(deltaSeconds);
      this.refreshSpatialDebugSurface();
    }

    this.tickArcade();
    this.renderer?.render(this.scene, this.camera);
    window.requestAnimationFrame(this.tick);
  };

  private runSimulationStep(deltaSeconds: number): void {
    // Juice runs on real time; the world freezes briefly on impact and slows while the tower falls.
    const realDeltaSeconds = deltaSeconds;
    this.updateJuice(realDeltaSeconds);
    if (this.gameState === "playing") {
      const floors = Math.max(0, this.landedSlabs.length - this.startingStackLevels);
      this.feedbackManager.playMusic(musicIntensity(floors, this.combo.current));
    }
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - realDeltaSeconds);
      deltaSeconds = 0;
    } else if (this.gameOverElapsed !== null) {
      deltaSeconds *= slowMoScale(this.gameOverElapsed);
    }
    this.simulationElapsedSeconds += deltaSeconds;
    this.frameCounter += 1;
    this.tickForcedDistractionTimers(deltaSeconds);
    this.tickGorillaSlam(deltaSeconds);
    this.refreshQualityPreset();
    this.updateDistractions(deltaSeconds);
    this.updateFireworksSimulation(deltaSeconds);
    this.updateDistractionActors(deltaSeconds);
    this.updateDayNightCycle(deltaSeconds);
    this.updateActiveSlab(deltaSeconds);
    this.characterAnimationManager.update(deltaSeconds);
    this.updateDebris(deltaSeconds);
    this.updateCollapseVoxels(deltaSeconds);
    this.updateLedgeAnimations(deltaSeconds);
    this.updateImpactPulse(deltaSeconds);
    this.updateCollapseSequence(deltaSeconds);
    this.updateCamera(deltaSeconds);
    this.refreshSpatialDebugSurface();
  }

  private updatePerformanceFrameTimes(deltaSeconds: number): void {
    const frameTimeMs = Math.max(0, deltaSeconds * 1000);
    this.frameTimeMs = frameTimeMs;
    if (this.averageFrameTimeMs === 0) {
      this.averageFrameTimeMs = frameTimeMs;
      return;
    }

    const smoothing = 0.08;
    this.averageFrameTimeMs += (frameTimeMs - this.averageFrameTimeMs) * smoothing;
  }

  private refreshQualityPreset(): void {
    const requestedPreset = toQualityPreset(this.debugConfig.performanceQualityPreset);
    const nextPreset = resolveAdaptiveQualityPreset(
      this.activeQualityPreset,
      requestedPreset,
      this.debugConfig.performanceAutoQualityEnabled,
      this.averageFrameTimeMs,
      this.debugConfig.performanceFrameBudgetMs,
    );

    if (nextPreset !== this.activeQualityPreset) {
      this.activeQualityPreset = nextPreset;
      this.syncArchivedRepresentation();
    }

    const scalars = getQualityScalars(this.activeQualityPreset);
    this.renderer?.setPixelRatio(Math.min(window.devicePixelRatio, scalars.pixelRatioCap));
  }

  private startGame(): void {
    this.initials = null;
    this.mainButton.up();
    this.attract.input(this.arcadeNow());
    this.resetWorld();
    this.gameState = "playing";
    this.spawnNextActive();
    this.statusMessage = "Press space, enter, click, or tap to drop the slab.";
    this.renderHud();
  }

  private showIntroTitle(): void {
    this.introTitle.classList.remove("intro-title--exit", "intro-title--hidden");

    if (this.introExitTimeoutId !== null) {
      window.clearTimeout(this.introExitTimeoutId);
      this.introExitTimeoutId = null;
    }

    if (this.introHideTimeoutId !== null) {
      window.clearTimeout(this.introHideTimeoutId);
      this.introHideTimeoutId = null;
    }

    this.introExitTimeoutId = window.setTimeout(() => {
      this.introTitle.classList.add("intro-title--exit");
      this.introHideTimeoutId = window.setTimeout(() => {
        this.introTitle.classList.add("intro-title--hidden");
        this.introHideTimeoutId = null;
      }, 420);
      this.introExitTimeoutId = null;
    }, 750);
  }

  private returnToTitle(): void {
    this.gameState = "idle";
    this.statusMessage = "Adjust the starting stack or timing window, then start a new run.";
    this.resetWorld();
    this.renderHud();
  }

  private resetRemyRuntimeHandles(): void {
    const resetState = createResetCharacterRuntimeState({
      currentLoadGeneration: this.remyLoadGeneration,
    });

    this.remyLoadGeneration = resetState.loadGeneration;
    this.remyIsLoading = resetState.isLoading;
    this.remyRefreshPending = resetState.refreshPending;
    this.remyAppearanceRefreshPending = resetState.appearanceRefreshPending;
    this.remyView = resetState.primaryView;
    this.remySecondaryView = resetState.secondaryView;
    this.activeRemyCharacterId = resetState.activeCharacterId;
    this.activeRemySecondaryCharacterId = resetState.activeSecondaryCharacterId;
    this.remyMixer = resetState.primaryMixer;
    this.remySecondaryMixer = resetState.secondaryMixer;
    this.remyAnchor = resetState.anchor;
    this.remySuppressedByTentacles = resetState.suppressedByTentacles;
  }

  private applyLoadedRemyRuntimeState(runtimeState: LoadedCharacterRuntimeState): void {
    this.remyView = runtimeState.primaryView;
    this.remySecondaryView = runtimeState.secondaryView;
    this.activeRemyCharacterId = runtimeState.activeCharacterId;
    this.activeRemySecondaryCharacterId = runtimeState.activeSecondaryCharacterId;
    this.remyDebugConfig = runtimeState.debugConfig;
    this.remyMixer = runtimeState.primaryMixer;
    this.remySecondaryMixer = runtimeState.secondaryMixer;
  }

  private resetWorld(): void {
    this.characterAnimationManager.disposeAll();
    this.resetRemyRuntimeHandles();
    this.lastFrameTime = 0;
    this.simulationElapsedSeconds = 0;
    this.score = 0;
    this.combo = createComboState(this.debugConfig.comboTarget);
    this.recovery = createRecoveryState();
    this.lastPlacementOutcome = null;
    this.impactPulseRemaining = 0;
    this.placementShakeRemaining = 0;
    this.seededRandom = this.testMode.seed === null ? null : createSeededRandom(this.testMode.seed);
    this.collapseSequence = null;
    this.collapseProgress = 0;
    this.collapseCameraPullback = 0;
    const distractionSeed = this.testMode.seed ?? 0x53a9c321;
    this.distractionState = createDistractionState(distractionSeed);
    this.forcedDistractionTimers = createDistractionTimerRecord(0);
    this.ufoWasActive = false;
    this.ufoExitSecondsRemaining = 0;
    this.ufoOrbitWorldPosition.set(0, 0, 0);
    this.endUfoSwoop();
    this.gorillaSlamRemaining = 0;
    this.juice.reset();
    this.juice.setRandom(this.seededRandom ?? Math.random);
    this.slam = null;
    this.towerSway = null;
    this.weather.reset();
    this.weatherThunderArmed = false;
    this.hitStopRemaining = 0;
    this.cameraKick = 0;
    this.milestoneZoom = 0;
    this.windowWave = null;
    this.windowGlassMaterials.clear();
    this.gameOverElapsed = null;
    this.tallyShown = -1;
    this.gameOverFinaleQueued = false;
    this.dancerReaction = null;
    this.yetiReaction = null;
    this.gorillaModel?.scale.set(1, 1, 1);
    this.feedbackManager.stopMusic();
    this.yetiMotion.reset();
    this.yetiPose = null;
    this.shell.style.setProperty("--impact-alpha", "0");
    this.shell.style.setProperty("--contrast-alpha", "0");
    this.shell.style.setProperty("--collapse-alpha", "0");
    this.stackGroup.rotation.set(0, 0, 0);
    this.stackGroup.position.set(0, 0, 0);
    this.stackGroup.visible = true;
    this.archivedGroup.rotation.set(0, 0, 0);
    this.archivedGroup.position.set(0, 0, 0);
    this.archivedGroup.visible = true;
    this.clearGroup(this.stackGroup, true);
    this.clearGroup(this.archivedGroup, true);
    this.clearGroup(this.debrisGroup, true);
    this.clearGroup(this.collapseVoxelGroup, true);
    this.clearGroup(this.tentacleGroup, true);
    // Archived floors are out of stackGroup, so clearing it missed them: dispose them here too.
    this.slabMeshes.forEach((mesh) => {
      if (!mesh.parent) this.disposeObject3DMeshes(mesh);
    });
    this.slabMeshes = new Map<number, Mesh>();
    this.archivedLevelSet = new Set<number>();
    this.archivedChunkCount = 0;
    this.debrisPieces = [];
    this.debrisPool = [];
    this.collapseVoxels = [];
    this.ledgeAnimations = [];
    this.activeMesh = null;
    this.activeSlab = null;
    this.oscillation = null;
    this.frameCounter = 0;
    this.frameTimeMs = 0;
    this.averageFrameTimeMs = 0;
    this.activeQualityPreset = toQualityPreset(this.debugConfig.performanceQualityPreset);
    this.cloudState = null;
    this.cloudSimulationSeed = (distractionSeed ^ 0x9e3779b9) >>> 0;
    this.fireworksVolleyRemaining = 0;
    this.fireworksSimulationSeed = (distractionSeed ^ 0x1f123bb5) >>> 0;
    this.fireworksState = initializeFireworksState({
      seed: this.fireworksSimulationSeed,
      config: this.buildFireworksSimulationConfig(),
    });
    this.tentacleBurstKeys = [];
    this.landedSlabs = createInitialStack(this.debugConfig);
    this.startingStackLevels = this.landedSlabs.length;

    this.landedSlabs.forEach((slab) => {
      const mesh = this.createSlabMesh(slab, false);
      this.slabMeshes.set(slab.level, mesh);
      this.stackGroup.add(mesh);
    });

    this.syncArchivedRepresentation();
    this.refreshIntegrityTelemetry();
    this.updateDistractionActors(0);

    const topLandedSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? null;
    const initialFocusY =
      (topLandedSlab?.position.y ?? 0) +
      this.debugConfig.cameraFramingOffset +
      this.debugConfig.cameraYOffset +
      STARTUP_CAMERA_LIFT +
      STACK_LOOK_AHEAD_Y;
    const initialTargetY = initialFocusY + this.debugConfig.cameraHeight;
    this.cameraTargetPosition.set(
      CAMERA_X,
      initialTargetY,
      resolveResponsiveCameraDistance(this.debugConfig.cameraDistance, this.camera.aspect),
    );
    this.cameraLookAtX = 0;
    this.cameraLookAtY = Math.max(1.2, initialFocusY);

    if (this.modelLabState.enabled) {
      this.ensureModelLabCharacterLoaded();
      return;
    }

    if (!this.testMode.enabled) {
      this.characterAnimationManager.preload();
    }
  }

  private spawnNextActive(): void {
    const target = this.landedSlabs[this.landedSlabs.length - 1];
    if (!target) {
      return;
    }

    const activeSlab = spawnActiveSlab(target, this.debugConfig);
    this.activeSlab = activeSlab;

    const targetAxisPosition = activeSlab.axis === "x" ? target.position.x : target.position.z;
    const spawnOffset = activeSlab.axis === "x" ? activeSlab.position.x : activeSlab.position.z;

    this.oscillation = {
      axis: activeSlab.axis,
      center: targetAxisPosition,
      offset: spawnOffset,
      direction: activeSlab.direction,
    };

    if (this.activeMesh) {
      this.scene.remove(this.activeMesh);
    }

    this.activeMesh = this.createSlabMesh(activeSlab, true);
    this.scene.add(this.activeMesh);
    this.placeRemyOnTopLedge();
  }

  private stopActiveSlab(): void {
    if (this.gameState !== "playing" || !this.activeSlab || !this.activeMesh) {
      return;
    }

    const target = this.landedSlabs[this.landedSlabs.length - 1];
    if (!target) {
      return;
    }

    const result = resolvePlacement(this.activeSlab, target, this.debugConfig.perfectTolerance);
    this.scene.remove(this.activeMesh);

    if (result.outcome === "miss") {
      const missedSlab = this.activeSlab;
      const missOffset = {
        x: missedSlab.position.x - target.position.x,
        z: missedSlab.position.z - target.position.z,
      };
      const supplementalBurstSlabs = resolveSupplementalCollapseBurstSlabs("miss", {
        missedActiveSlab: missedSlab,
      });
      this.activeSlab = null;
      this.activeMesh = null;
      this.oscillation = null;
      this.lastPlacementOutcome = result.outcome;
      this.combo = updateComboState(this.combo, result.outcome);
      this.feedbackManager.play(getPlacementFeedbackPlan(result.outcome));
      this.beginCollapseSequence("miss", missOffset, supplementalBurstSlabs);
      this.gameState = "game_over";
      this.beginGameOverJuice();
      this.statusMessage = "Hard miss! Tower collapse sequence triggered.";
      if (qualifies(this.highScoreTable, this.score)) {
        this.initials = new InitialsEntry(this.arcadeNow());
      }
      this.renderHud();
      return;
    }

    if (!result.landedSlab) {
      return;
    }

    if (result.debrisSlab) {
      this.spawnDebris(result.debrisSlab, result.landedSlab.axis, false);
    }

    this.lastPlacementOutcome = result.outcome;
    this.combo = updateComboState(this.combo, result.outcome);
    this.feedbackManager.play(getPlacementFeedbackPlan(result.outcome));
    this.recovery = applyPlacementRecoveryTick(this.recovery);

    const recoveryResolution = resolveRecoveryReward(this.recovery, this.combo, result.landedSlab, {
      baseWidth: this.debugConfig.baseWidth,
      baseDepth: this.debugConfig.baseDepth,
      growthMultiplier: this.debugConfig.recoveryGrowthMultiplier,
      slowdownPlacements: this.debugConfig.recoverySlowdownPlacements,
    });

    this.recovery = recoveryResolution.state;
    const rewardedLandedSlab = recoveryResolution.landedSlab;

    this.triggerImpactPulse(result.outcome === "perfect" ? 0.25 : 0.18);
    this.triggerPlacementShake();
    const floorsBefore = Math.max(0, this.landedSlabs.length - this.startingStackLevels);
    this.landedSlabs.push(rewardedLandedSlab);
    this.maybeSpawnTentacleBurstForPlacedSlab(rewardedLandedSlab);
    const landedMesh = this.createSlabMesh(rewardedLandedSlab, false);
    this.slabMeshes.set(rewardedLandedSlab.level, landedMesh);
    this.stackGroup.add(landedMesh);
    this.syncArchivedRepresentation();
    this.refreshIntegrityTelemetry();
    const points = placementPoints(result.outcome, this.combo.current);
    this.score += points;
    this.playPlacementJuice(result, rewardedLandedSlab, landedMesh, floorsBefore, points, recoveryResolution.triggered);

    if (this.integrityTelemetry.tier === "unstable") {
      this.statusMessage = "Tower integrity is unstable. Keep stacking, or a hard miss will end the run.";
    } else if (recoveryResolution.triggered) {
      const slowdownPercent = Math.round((1 - this.debugConfig.recoverySlowdownFactor) * 100);
      this.statusMessage =
        slowdownPercent > 0
          ? `Recovery reward! Slab footprint restored and speed reduced ${slowdownPercent}% for ${this.recovery.slowdownPlacementsRemaining} floors.`
          : "Recovery reward! Slab footprint restored to help you stabilize the tower.";
    } else if (result.outcome === "perfect") {
      this.statusMessage = `Perfect alignment. Combo ${comboProgress(this.combo.current, this.combo.target)}/${this.combo.target}.`;
    } else {
      this.statusMessage = `Trimmed ${result.trimmedSize.toFixed(2)} units off the ${result.landedSlab.axis.toUpperCase()} axis.`;
    }

    this.activeSlab = null;
    this.activeMesh = null;
    this.oscillation = null;
    this.spawnNextActive();
    this.renderHud();
  }

  /** "Juice it or lose it" for one placement: slam, dust, chips, sound, stamp, streak, glow and milestones. */
  private playPlacementJuice(
    result: TrimResult,
    landed: SlabData,
    landedMesh: Mesh,
    floorsBefore: number,
    points: number,
    rewarded: boolean,
  ): void {
    const perfect = result.outcome === "perfect";
    const combo = this.combo.current;
    // The boot title must never cover a stamp: the first drop sends it off.
    this.introTitle.classList.add("intro-title--exit");
    const topY = landed.position.y - landed.dimensions.height / 2;
    const center = new Vector3(landed.position.x, topY, landed.position.z);
    const color = this.getSlabColor(landed.level);
    const footprint = Math.max(landed.dimensions.width, landed.dimensions.depth);

    // Squash on impact, stretch back up, settle; a freeze-frame and a downward camera punch.
    this.finishSlam();
    this.slam = {
      mesh: landedMesh,
      elapsed: 0,
      strength: perfect ? 1 + Math.min(1, combo / 10) : 0.8,
      baseY: landedMesh.position.y,
      height: landed.dimensions.height,
    };
    this.hitStopRemaining = hitStopSeconds(perfect ? "perfect" : "landed", combo);
    this.cameraKick = perfect ? 1.3 + Math.min(1, combo * 0.08) : 1;
    // The whole tower sways from the hit, more on a streak.
    this.towerSway = { elapsed: 0, strength: perfect ? 0.6 + Math.min(1, combo / 10) : 0.45, axis: landed.axis };
    this.bumpHud(perfect ? comboTier(combo) : 0);
    // Screen edges flash on high streaks.
    if (perfect && (combo >= 5 || rewarded)) {
      this.flashEdges(Math.max(rewarded ? 2 : 0, comboTier(combo)));
    }

    // Dust puffs out along every edge of the seam.
    const halfW = landed.dimensions.width / 2;
    const halfD = landed.dimensions.depth / 2;
    for (const [dx, dz, nx, nz] of [[0, halfD, 0, 1], [0, -halfD, 0, -1], [halfW, 0, 1, 0], [-halfW, 0, -1, 0]] as const) {
      this.juice.emit("dust", center.clone().add(new Vector3(dx, 0, dz)), {
        count: perfect ? 22 : 16,
        color,
        spread: new Vector3(nx === 0 ? halfW : 0.05, 0.05, nz === 0 ? halfD : 0.05),
        direction: new Vector3(nx, 0, nz),
        speed: 4.2,
        up: 0.8,
        size: 0.55,
      });
      // Hot sparks spit out along the seam.
      this.juice.emit("spark", center.clone().add(new Vector3(dx, 0, dz)), {
        count: perfect ? 10 + Math.min(20, combo * 2) : 6,
        spread: new Vector3(nx === 0 ? halfW : 0.05, 0.02, nz === 0 ? halfD : 0.05),
        direction: new Vector3(nx, 0.4, nz),
        speed: 7,
        up: 2.5,
      });
    }

    let semitones = comboSemitones(perfect ? combo : 1);
    if (!perfect) semitones -= 3;
    this.feedbackManager.juice("drop", (sound) => sound.drop(semitones));
    if (perfect) {
      this.feedbackManager.juice("perfect", (sound) => sound.perfect(semitones));
    }

    // A trimmed drop broke the streak: a stamp still animating from the last perfect must not praise it.
    if (!perfect) this.juice.clearStamp();

    if (result.debrisSlab) {
      // Chips fly from the cut edge; the overhang itself tumbles off (see spawnDebris).
      const debris = result.debrisSlab;
      const sign = landed.axis === "x"
        ? Math.sign(debris.position.x - landed.position.x) || 1
        : Math.sign(debris.position.z - landed.position.z) || 1;
      const edge = new Vector3(
        landed.position.x + (landed.axis === "x" ? sign * halfW : 0),
        landed.position.y,
        landed.position.z + (landed.axis === "z" ? sign * halfD : 0),
      );
      const out = new Vector3(landed.axis === "x" ? sign : 0, 0.3, landed.axis === "z" ? sign : 0);
      this.juice.emit("chip", edge, {
        count: 34,
        size: 0.26,
        color,
        spread: new Vector3(landed.axis === "x" ? 0.05 : halfW, landed.dimensions.height / 2, landed.axis === "z" ? 0.05 : halfD),
        direction: out,
        speed: 4.5,
        up: 2.4,
      });
      this.feedbackManager.juice("crunch", (sound) => sound.crunch());
      const keptSize = landed.axis === "x" ? landed.dimensions.width : landed.dimensions.depth;
      const originalSize = keptSize + result.trimmedSize;
      if (isNearMiss(keptSize, originalSize)) {
        this.juice.showStamp("CLOSE ONE!", "big");
        this.feedbackManager.juice("nearMiss", (sound) => sound.nearMiss());
        this.dancerReaction = { kind: "panic", elapsed: 0 };
        this.yetiReaction = { kind: "panic", elapsed: 0 };
      }
    }

    if (perfect) {
      const tier = comboTier(combo);
      this.juice.flashRing(new Vector3(landed.position.x, topY + 0.02, landed.position.z), footprint * 0.75);
      if (rewarded) {
        // The streak reward: the slab grows back and the next floors slow down. Make it read as a prize.
        this.juice.showStamp("SUPER SIZE!", "big");
        this.juice.flashRing(new Vector3(landed.position.x, topY + 0.02, landed.position.z), footprint * 1.1);
        this.juice.emit("confetti", new Vector3(landed.position.x, landed.position.y + 1, landed.position.z), {
          count: 70, spread: new Vector3(halfW, 0.3, halfD), speed: 4.5, up: 6.5,
        });
        this.feedbackManager.juice("grow", (sound) => sound.grow());
      } else {
        this.juice.showStamp(tier >= 3 ? "UNSTOPPABLE!" : tier >= 2 ? "AMAZING!" : "PERFECT!", tier >= 2 ? "big" : "perfect");
      }
      if (this.windowWave) {
        // Let a running wave's floors go dark before the new wave starts.
        this.windowWave.elapsed = Number.POSITIVE_INFINITY;
        this.updateWindowWave(0);
      }
      this.windowWave = { elapsed: 0, topLevel: landed.level };
    // Only floors a wave can reach keep their glass material on hand.
    this.windowGlassMaterials.forEach((_material, level) => {
      if (level < landed.level - WINDOW_WAVE_FLOORS) this.windowGlassMaterials.delete(level);
    });
      this.dancerReaction = { kind: "cheer", elapsed: 0 };
      this.yetiReaction = { kind: "cheer", elapsed: 0 };
      if (tier >= 2) {
        this.juice.emit("confetti", new Vector3(landed.position.x, landed.position.y + 1, landed.position.z), {
          count: tier >= 3 ? 90 : 45, spread: new Vector3(halfW, 0.3, halfD), speed: 4, up: 6,
        });
      }
    }
    this.juice.showCombo(perfect ? combo : 0);
    this.juice.showPoints(points);

    const floors = Math.max(0, this.landedSlabs.length - this.startingStackLevels);
    const milestone = milestoneReached(floorsBefore, floors);
    if (milestone !== null) {
      // A reward drop keeps its SUPER SIZE! stamp; the milestone still zooms, bursts and plays its fanfare.
      if (!rewarded) this.juice.showStamp(`${milestone} FLOORS!`, "milestone");
      this.milestoneZoom = 7;
      this.juice.emit("confetti", new Vector3(landed.position.x, landed.position.y + 2, landed.position.z), {
        count: 90, spread: new Vector3(halfW + 1, 0.5, halfD + 1), speed: 4.5, up: 7,
      });
      if (this.canForceDistractionChannel("fireworks")) {
        this.forcedDistractionTimers.fireworks = Math.max(this.forcedDistractionTimers.fireworks, 4);
        this.fireworksVolleyRemaining = 3;
      }
      this.feedbackManager.duckMusic(1.6);
      this.feedbackManager.juice("milestone", (sound) => sound.milestone());
    }
  }

  private beginGameOverJuice(): void {
    this.gameOverElapsed = 0;
    this.tallyShown = -1;
    this.hitStopRemaining = 0.08;
    this.cameraKick = 1.4;
    this.juice.showCombo(0);
    // The collapse ended the streak: no stamp from the last perfect may keep praising it.
    this.juice.clearStamp();
    this.feedbackManager.stopMusic();
    this.feedbackManager.juice("collapse", (sound) => sound.collapse());
    // A new top score gets the record celebration and the victory jingle once the tally lands.
    this.gameOverFinaleQueued = this.score > 0 && this.score > (this.highScoreTable[0]?.score ?? 0);
  }

  /** Real-time juice: particles, squash, camera punch decay, window wave, reactions and the score tally. */
  private updateJuice(deltaSeconds: number): void {
    const dt = Math.max(0, Math.min(0.1, deltaSeconds));
    this.juice.update(dt);
    this.cameraKick = Math.max(0, this.cameraKick - dt * 6);
    this.milestoneZoom = Math.max(0, this.milestoneZoom - dt * 2.2);

    if (this.slam) {
      this.slam.elapsed += dt;
      const { scaleY, scaleXZ } = sampleSlam(this.slam.elapsed, this.slam.strength);
      // Pivot on the slab's base, so it squashes onto the tower instead of sinking into it.
      this.slam.mesh.scale.set(scaleXZ, scaleY, scaleXZ);
      this.slam.mesh.position.y = this.slam.baseY - (1 - scaleY) * this.slam.height / 2;
      if (this.slam.elapsed >= SLAM_SECONDS) {
        this.finishSlam();
      }
    }

    this.updateWindowWave(dt);
    this.updateTowerSway(dt);

    this.updateCharacterReactions(dt);

    if (this.gameOverElapsed !== null) {
      this.gameOverElapsed += dt;
      const shown = tallyValue(this.score, this.gameOverElapsed);
      if (shown !== this.tallyShown) {
        if (shown > this.tallyShown && this.tallyShown >= 0) {
          const step = shown;
          this.feedbackManager.juice("tally", (sound) => sound.tally(step));
        }
        this.tallyShown = shown;
        this.renderHud();
      }
      const done = this.gameOverElapsed >= TALLY_DELAY_SECONDS + tallyDuration(this.score);
      if (done && this.gameOverFinaleQueued) {
        this.gameOverFinaleQueued = false;
        this.juice.showStamp("NEW RECORD!", "record");
        this.juice.emit("confetti", new Vector3(0, this.camera.position.y - 4, 0), {
          count: 160, spread: new Vector3(6, 1, 3), speed: 5, up: 9,
        });
        if (this.canForceDistractionChannel("fireworks")) {
          this.forcedDistractionTimers.fireworks = Math.max(this.forcedDistractionTimers.fireworks, 8);
          this.fireworksVolleyRemaining = 5;
        }
        this.feedbackManager.playVictoryJingle();
      }
    }
  }

  private updateTowerSway(dt: number): void {
    if (!this.towerSway || this.collapseSequence) {
      return;
    }
    this.towerSway.elapsed += dt;
    const angle = sampleTowerSway(this.towerSway.elapsed, this.towerSway.strength);
    // Tilt the stack around its base: x-axis drops rock about z and vice versa.
    if (this.towerSway.axis === "x") {
      this.stackGroup.rotation.z = angle;
      this.archivedGroup.rotation.z = angle;
    } else {
      this.stackGroup.rotation.x = angle;
      this.archivedGroup.rotation.x = angle;
    }
    if (this.towerSway.elapsed >= TOWER_SWAY_SECONDS) {
      this.stackGroup.rotation.set(0, 0, 0);
      this.archivedGroup.rotation.set(0, 0, 0);
      this.towerSway = null;
    }
  }

  /** Squash-and-stretch the HUD score and combo cards on every hit. */
  private bumpHud(tier: number): void {
    [this.scoreValue, this.comboValue, this.hiScoreValue].forEach((node) => {
      const card = node.parentElement;
      if (!card) return;
      card.classList.remove("hud__card--bump");
      void card.offsetWidth;
      card.style.setProperty("--bump", String(1 + tier * 0.12));
      card.classList.add("hud__card--bump");
    });
  }

  private flashEdges(tier: number): void {
    this.edgeFlash.classList.remove("edge-flash--show");
    void this.edgeFlash.offsetWidth;
    this.edgeFlash.dataset.tier = String(tier);
    this.edgeFlash.classList.add("edge-flash--show");
    this.juice.counts.edgeFlashes += 1;
  }

  private updateWindowWave(dt: number): void {
    if (!this.windowWave) {
      return;
    }
    const wave = this.windowWave;
    wave.elapsed += dt;
    // Only the top WINDOW_WAVE_FLOORS floors light up, so the work is bounded however tall the tower is.
    const done = wave.elapsed >= WINDOW_GLOW_SECONDS + WINDOW_WAVE_FLOORS * WINDOW_WAVE_STEP_SECONDS;
    for (let below = 0; below <= WINDOW_WAVE_FLOORS; below += 1) {
      const material = this.windowGlassMaterials.get(wave.topLevel - below);
      if (!material) continue;
      const glow = done ? 0 : windowGlow(wave.elapsed, below);
      material.emissive.setRGB(0.24 + glow * 0.76, 0.34 + glow * 0.5, 0.45 - glow * 0.2);
      material.emissiveIntensity = 0.2 + glow * 1.4;
    }
    if (done) {
      this.windowWave = null;
    }
  }

  private endUfoSwoop(): void {
    this.ufoObscuring = false;
    this.ufoSwoopOverlay.style.setProperty("--ufo-cover", "0");
    this.ufoSwoopOverlay.style.setProperty("--ufo-flash", "0");
    this.ufoSwoopOverlay.dataset.obscuring = "false";
  }

  /** Put a squashing slab back to its exact placed transform. */
  private finishSlam(): void {
    if (this.slam) {
      this.slam.mesh.scale.set(1, 1, 1);
      this.slam.mesh.position.y = this.slam.baseY;
      this.slam = null;
    }
  }

  /** Snap squash, hops and shivers back to rest (for exact placement measurements). */
  private settleJuiceTransforms(): void {
    this.finishSlam();
    if (this.towerSway && !this.collapseSequence) {
      this.stackGroup.rotation.set(0, 0, 0);
      this.archivedGroup.rotation.set(0, 0, 0);
    }
    this.towerSway = null;
    [this.remyView, this.remySecondaryView].forEach((view) => view?.sceneNodes.characterRoot.scale.set(1, 1, 1));
    this.gorillaModel?.scale.set(1, 1, 1);
    this.dancerReaction = null;
    this.yetiReaction = null;
  }

  /** Dancers hop on perfects and shiver on near misses; the yeti does the same, bigger. */
  private updateCharacterReactions(dt: number): void {
    const roots = [this.remyView, this.remySecondaryView]
      .map((view) => view?.sceneNodes.characterRoot)
      .filter((root): root is Group => Boolean(root));
    if (this.dancerReaction) {
      this.dancerReaction.elapsed += dt;
      const t = this.dancerReaction.elapsed;
      const duration = this.dancerReaction.kind === "cheer" ? 0.5 : 0.6;
      const k = Math.min(1, t / duration);
      const amount = Math.sin(k * Math.PI);
      roots.forEach((root) => {
        if (this.dancerReaction!.kind === "cheer") {
          root.scale.set(1 - amount * 0.12, 1 + amount * 0.25, 1 - amount * 0.12);
        } else {
          root.scale.set(1 + Math.sin(t * 60) * 0.05 * amount, 1 - amount * 0.1, 1 + Math.sin(t * 60) * 0.05 * amount);
        }
      });
      if (k >= 1) {
        roots.forEach((root) => root.scale.set(1, 1, 1));
        this.dancerReaction = null;
      }
    }
    if (this.yetiReaction) {
      this.yetiReaction.elapsed += dt;
      const t = this.yetiReaction.elapsed;
      const cheer = this.yetiReaction.kind === "cheer";
      const duration = cheer ? 0.55 : 0.7;
      const k = Math.min(1, t / duration);
      const amount = Math.sin(k * Math.PI);
      // Scale lives on the model inside the positioned root, so grounding stays untouched (feet are the pivot).
      const model = this.gorillaModel;
      if (model) {
        if (cheer) model.scale.set(1 - amount * 0.1, 1 + amount * 0.22, 1 - amount * 0.1);
        else model.scale.set(1 + Math.sin(t * 55) * 0.06 * amount, 1 - amount * 0.12, 1 + Math.cos(t * 55) * 0.06 * amount);
      }
      if (k >= 1) {
        model?.scale.set(1, 1, 1);
        this.yetiReaction = null;
      }
    }
  }


  private beginCollapseSequence(
    trigger: CollapseTrigger,
    offset: { x: number; z: number },
    additionalBurstSlabs: SlabData[] = [],
  ): void {
    this.collapseSequence = createCollapseSequence(trigger, offset, {
      durationSeconds: this.debugConfig.collapseDurationSeconds,
      tiltStrength: this.debugConfig.collapseTiltStrength,
      pullbackDistance: this.debugConfig.collapseCameraPullback,
      dropDistance: this.debugConfig.collapseDropDistance,
    });
    this.feedbackManager.play(getFailureFeedbackPlan(trigger));
    this.triggerImpactPulse(0.36);

    const debrisBurstSlabs = this.collectBurstSlabsFromActiveDebris();
    this.spawnCollapseVoxels([...additionalBurstSlabs, ...debrisBurstSlabs]);
    this.debrisPieces = [];
    this.clearGroup(this.debrisGroup, true);

    this.stackGroup.visible = false;
    this.archivedGroup.visible = false;
  }

  private triggerDebugDistraction(channel: DistractionChannel): void {
    if (!this.canForceDistractionChannel(channel)) {
      return;
    }

    const durationSeconds =
      channel === "ufo"
        ? Math.max(DEBUG_DISTRACTION_LAUNCH_DURATION_SECONDS, this.getUfoOrbitDurationSeconds())
        : DEBUG_DISTRACTION_LAUNCH_DURATION_SECONDS;

    this.forcedDistractionTimers[channel] = durationSeconds;
    this.updateDistractionActors(0);
  }

  private getUfoOrbitDurationSeconds(): number {
    return getUfoOrbitDurationSeconds(this.debugConfig.distractionMotionSpeed);
  }

  private canForceDistractionChannel(channel: DistractionChannel): boolean {
    return canForceDistractionChannel(channel, this.debugConfig);
  }

  private tickForcedDistractionTimers(deltaSeconds: number): void {
    tickDistractionTimerRecord(this.forcedDistractionTimers, DEBUG_DISTRACTION_CHANNELS, deltaSeconds);
  }

  /** The yeti stands on real balcony ledges near the top of the tower and leaps up as the tower grows. */
  private updateYeti(active: boolean, deltaSeconds: number): void {
    const topSlabHeight = this.landedSlabs[this.landedSlabs.length - 1]?.dimensions.height ?? this.debugConfig.slabHeight;
    const ledge = resolveLedgeDimensions(this.debugConfig.baseWidth, topSlabHeight, 0);
    this.yetiHeight = fitYetiHeight(
      resolveGorillaModelHeight(topSlabHeight, this.camera.aspect),
      ledge.ledgeDepth - ledge.lipDepth - 0.01,
      ledge.lipHeight,
    );
    const perches = active ? this.collectYetiPerches(this.yetiHeight) : [];
    this.yetiObstacles = active ? this.collectYetiObstacles() : [];
    const pose = this.yetiMotion.update(deltaSeconds, active, perches, this.yetiObstacles, this.yetiHeight);
    this.yetiPose = pose;

    if (!pose) {
      this.gorillaModelRoot.visible = false;
      this.gorillaActor.dataset.modelVisible = "false";
      this.gorillaActor.dataset.visualOpacity = "0";
      this.gorillaActor.dataset.yetiPhase = "hidden";
      this.gorillaActor.style.opacity = "0";
      return;
    }

    if (pose.landed) {
      this.gorillaSlamRemaining = GORILLA_SLAM_DURATION_SECONDS;
      this.triggerImpactPulse(0.1);
    }

    const opacity = Math.max(0, Math.min(1, pose.presence));
    if (this.gorillaModel && this.gorillaMixer && this.gorillaActions) {
      const actions = this.gorillaActions;
      const loadedHeight = Number(this.gorillaModel.userData.targetHeight) || this.yetiHeight;
      this.gorillaModelRoot.scale.setScalar(this.yetiHeight / loadedHeight);
      this.gorillaModelRoot.position.set(pose.x, pose.y, pose.z);
      this.gorillaModelRoot.rotation.set(0, pose.yaw, 0);
      GORILLA_CLIP_NAMES.forEach((name) => {
        const action = actions[name];
        const sample = pose.clips.find((clip) => clip.clip === name);
        action.setEffectiveWeight(sample?.weight ?? 0);
        if (sample) {
          action.time = sample.time * action.getClip().duration;
        }
      });
      this.gorillaMixer.update(0);
      this.gorillaModelRoot.visible = true;
      setGorillaModelOpacity(this.gorillaModel, opacity);
      this.gorillaActor.dataset.modelVisible = "true";
    } else {
      this.gorillaActor.dataset.modelVisible = "false";
    }

    const width = this.viewWidth;
    const height = this.viewHeight;
    const projected = new Vector3(pose.x, pose.y + this.yetiHeight / 2, pose.z).project(this.camera);
    const screenX = Math.min(width + 120, Math.max(-120, (projected.x * 0.5 + 0.5) * width));
    const screenY = Math.min(height + 120, Math.max(-120, (-projected.y * 0.5 + 0.5) * height));
    this.gorillaActor.dataset.visualOpacity = opacity.toFixed(3);
    this.gorillaActor.dataset.yetiPhase = pose.phase;
    this.gorillaActor.style.opacity = this.gorillaModel ? "0" : (opacity * 0.9).toFixed(3);
    this.gorillaActor.style.transform = `translate(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px) translate(-50%, -50%)`;
  }

  /** Standing spots: settled, unoccupied balcony ledges in the top floors whose whole yeti is in frame. */
  private collectYetiPerches(height: number): YetiPerch[] {
    const topLevel = this.landedSlabs[this.landedSlabs.length - 1]?.level ?? 0;
    const animating = new Set(this.ledgeAnimations.map((animation) => animation.mesh));
    const perches: YetiPerch[] = [];
    const framed = new Set<string>();
    const world = new Vector3();
    const normal = new Vector3();
    // Rendering refreshes this too, but the WebGL fallback never renders.
    this.camera.updateMatrixWorld();
    this.landedSlabs.forEach((slab) => {
      if (slab.level < topLevel - YETI_PERCH_LEVEL_WINDOW) {
        return;
      }
      const slabMesh = this.slabMeshes.get(slab.level);
      if (!slabMesh || slabMesh.parent !== this.stackGroup) {
        return;
      }
      slabMesh.children.forEach((child) => {
        if (!(child instanceof Mesh) || child.userData.isLedge !== true || animating.has(child)) {
          return;
        }
        const ledgeHeight = Number(child.userData.ledgeHeight);
        const ledgeDepth = Number(child.userData.ledgeDepth);
        if (!(Number(child.userData.usableWidth) >= height * 1.3)) {
          return;
        }
        const faceKey = `${slab.level}:${child.userData.faceNoiseSalt}`;
        const dancerHere = this.remyView !== null && this.remyAnchor !== null &&
          this.remyAnchor.level === slab.level && this.remyAnchor.faceNoiseSalt === child.userData.faceNoiseSalt;
        if (dancerHere || this.tentacleBurstKeys.includes(faceKey)) {
          return;
        }
        child.updateWorldMatrix(true, false);
        world.set(0, ledgeHeight / 2, resolvePerchOffset(-(ledgeDepth / 2 - 0.01), height));
        child.localToWorld(world);
        normal.set(0, 0, 1).transformDirection(child.matrixWorld);
        normal.y = 0;
        normal.normalize();
        const foot = world.clone().project(this.camera);
        const head = new Vector3(world.x, world.y + height, world.z).project(this.camera);
        const inFrame = [foot, head].every((point) =>
          Math.abs(point.x) <= YETI_PERCH_SCREEN_MARGIN && Math.abs(point.y) <= YETI_PERCH_SCREEN_MARGIN && point.z < 1);
        perches.push({ key: faceKey, x: world.x, y: world.y, z: world.z, normalX: normal.x, normalZ: normal.z });
        if (inFrame) {
          framed.add(faceKey);
        }
      });
    });
    // Prefer ledges whose whole yeti is on screen; while the camera is still catching up, any top ledge will do.
    return framed.size > 0 ? perches.filter((perch) => framed.has(perch.key)) : perches;
  }

  /** Slab bodies (padded for windows and eaves), ledge floors and lips: the yeti never passes through these. */
  private collectYetiObstacles(): YetiObstacle[] {
    const topLevel = this.landedSlabs[this.landedSlabs.length - 1]?.level ?? 0;
    const obstacles: YetiObstacle[] = [];
    const box = new Box3();
    this.landedSlabs.forEach((slab) => {
      if (slab.level < topLevel - YETI_PERCH_LEVEL_WINDOW - 2) {
        return;
      }
      const pad = YETI_FACADE_DECOR_DEPTH;
      obstacles.push({
        minX: slab.position.x - slab.dimensions.width / 2 - pad,
        maxX: slab.position.x + slab.dimensions.width / 2 + pad,
        minY: slab.position.y - slab.dimensions.height / 2,
        maxY: slab.position.y + slab.dimensions.height / 2,
        minZ: slab.position.z - slab.dimensions.depth / 2 - pad,
        maxZ: slab.position.z + slab.dimensions.depth / 2 + pad,
      });
      const slabMesh = this.slabMeshes.get(slab.level);
      if (!slabMesh || slabMesh.parent !== this.stackGroup) {
        return;
      }
      slabMesh.children.forEach((child) => {
        if (!(child instanceof Mesh) || child.userData.isLedge !== true) {
          return;
        }
        child.updateWorldMatrix(true, true);
        [child, ...child.children].forEach((part) => {
          if (!(part instanceof Mesh)) {
            return;
          }
          part.geometry.computeBoundingBox();
          box.copy(part.geometry.boundingBox!).applyMatrix4(part.matrixWorld);
          obstacles.push({ minX: box.min.x, maxX: box.max.x, minY: box.min.y, maxY: box.max.y, minZ: box.min.z, maxZ: box.max.z });
        });
      });
    });
    return obstacles;
  }

  /** Test telemetry: the rendered mesh's lowest point versus the perch, and whether the body meets an obstacle. */
  private getYetiTelemetry(): PublicGameState["distractions"]["yeti"] {
    const pose = this.yetiPose;
    const body = this.yetiMotion.body(this.yetiHeight);
    if (!pose || !body) {
      return { phase: "hidden", height: this.yetiHeight, footGap: null, overlapsObstacle: false, x: 0, y: 0, z: 0 };
    }
    let footGap: number | null = null;
    if (this.gorillaModel && pose.phase === "perched") {
      let meshMinY = Infinity;
      this.gorillaModelRoot.updateMatrixWorld(true);
      this.gorillaModel.traverse((node) => {
        if (node instanceof SkinnedMesh) {
          node.computeBoundingBox();
          meshMinY = Math.min(meshMinY, new Box3().copy(node.boundingBox!).applyMatrix4(node.matrixWorld).min.y);
        }
      });
      footGap = meshMinY - pose.y;
    }
    return {
      phase: pose.phase,
      height: this.yetiHeight,
      footGap,
      overlapsObstacle: bodyHits(body, this.yetiObstacles),
      x: pose.x,
      y: pose.y,
      z: pose.z,
    };
  }

  private tickGorillaSlam(deltaSeconds: number): void {
    if (deltaSeconds <= 0 || this.gorillaSlamRemaining <= 0) {
      return;
    }

    this.gorillaSlamRemaining = Math.max(0, this.gorillaSlamRemaining - deltaSeconds);
  }

  private getEffectiveDistractionSnapshot(): DistractionSnapshot {
    const snapshot = this.distractionState.snapshot;
    const active = { ...snapshot.active };
    const signals = { ...snapshot.signals };

    DEBUG_DISTRACTION_CHANNELS.forEach((channel) => {
      if (this.forcedDistractionTimers[channel] <= 0 || !this.canForceDistractionChannel(channel)) {
        return;
      }

      active[channel] = true;
      signals[channel] = Math.max(signals[channel], 1);
    });

    return {
      ...snapshot,
      active,
      signals,
    };
  }

  private updateDayNightCycle(deltaSeconds: number): void {
    const builtFloors = Math.max(0, this.landedSlabs.length - this.startingStackLevels);
    const frame = sampleDayNightFrame(builtFloors, this.debugConfig.dayNightCycleBlocks);
    if (this.weatherEnabled) {
      this.weather.setWeather(weatherForFloor(builtFloors, frame.starVisibility > 0.5));
      this.weather.update(deltaSeconds);
      if (this.weather.flash > 0.5 && !this.weatherThunderArmed) {
        this.weatherThunderArmed = true;
        this.feedbackManager.juice("thunder", (sound) => sound.thunder());
      } else if (this.weather.flash === 0) {
        this.weatherThunderArmed = false;
      }
    }
    const blend = 1 - Math.exp(-Math.max(0, Math.min(0.2, deltaSeconds)) * DAY_NIGHT_COLOR_LERP_SPEED);

    this.dayNightTargetSkyColor.set(frame.skyTop);
    if (this.scene.background instanceof Color) {
      this.scene.background.lerp(this.dayNightTargetSkyColor, blend);
    } else {
      this.scene.background = this.dayNightTargetSkyColor.clone();
    }

    // Lightning lights the whole scene for a beat; storms and fog dim the sun a little.
    const weatherDim = 1 - this.weather.mix.storm * 0.35 - this.weather.mix.fog * 0.15;
    this.ambientLight.intensity += (frame.ambientIntensity * weatherDim + this.weather.flash * 1.6 - this.ambientLight.intensity) * Math.max(blend, this.weather.flash > 0 ? 0.8 : 0);
    this.directionalLight.intensity += (frame.directionalIntensity - this.directionalLight.intensity) * blend;

    const starBlend = 1 - Math.exp(-Math.max(0, Math.min(0.2, deltaSeconds)) * DAY_NIGHT_STAR_LERP_SPEED);
    const targetStarOpacity = frame.starVisibility * DAY_NIGHT_STAR_MAX_OPACITY;

    this.dayNightStarSmallMaterial.opacity += (targetStarOpacity * 0.6 - this.dayNightStarSmallMaterial.opacity) * starBlend;
    this.dayNightStarMediumMaterial.opacity += (targetStarOpacity * 0.85 - this.dayNightStarMediumMaterial.opacity) * starBlend;
    this.dayNightStarLargeMaterial.opacity += (targetStarOpacity - this.dayNightStarLargeMaterial.opacity) * starBlend;

    this.starFieldSmall.visible = this.dayNightStarSmallMaterial.opacity > 0.01;
    this.starFieldMedium.visible = this.dayNightStarMediumMaterial.opacity > 0.01;
    this.starFieldLarge.visible = this.dayNightStarLargeMaterial.opacity > 0.01;

    const flareBlend = 1 - Math.exp(-Math.max(0, Math.min(0.2, deltaSeconds)) * DAY_NIGHT_NOON_FLARE_LERP_SPEED);
    const targetFlareOpacity = frame.noonFlareStrength * DAY_NIGHT_NOON_FLARE_MAX_OPACITY;
    const currentFlareOpacity = Number.parseFloat(this.noonFlare.style.opacity || "0");
    const nextFlareOpacity = currentFlareOpacity + (targetFlareOpacity - currentFlareOpacity) * flareBlend;
    this.noonFlare.style.opacity = nextFlareOpacity.toFixed(3);
    this.updateNoonFlarePosition(nextFlareOpacity);
  }

  private updateNoonFlarePosition(flareOpacity: number): void {
    const width = this.viewWidth;
    const height = this.viewHeight;
    if (width <= 0 || height <= 0) {
      return;
    }

    const focusSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? this.activeSlab;
    if (!focusSlab) {
      this.noonFlare.style.transform = "translate(50vw, 34vh) translate(-50%, -50%) scale(1)";
      return;
    }

    const projected = new Vector3(
      focusSlab.position.x,
      focusSlab.position.y + focusSlab.dimensions.height * 0.45,
      focusSlab.position.z,
    ).project(this.camera);
    const targetX = (projected.x * 0.5 + 0.5) * width;
    const targetY = (-projected.y * 0.5 + 0.5) * height - height * 0.08;
    const clampedX = Math.min(width * 0.72, Math.max(width * 0.28, targetX));
    const clampedY = Math.min(height * 0.62, Math.max(height * 0.14, targetY));
    const scale = 1 + flareOpacity * 0.32;
    this.noonFlare.style.transform = `translate(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
  }

  private updateDistractions(deltaSeconds: number): void {
    const scalars = getQualityScalars(this.activeQualityPreset);
    const shouldUpdate = this.frameCounter % Math.max(1, scalars.distractionUpdateStride) === 0;
    if (!shouldUpdate) {
      return;
    }

    const steppedDelta = deltaSeconds * Math.max(1, scalars.distractionUpdateStride);
    this.distractionState = updateDistractionState(
      this.distractionState,
      steppedDelta,
      this.landedSlabs.length - 1,
      this.debugConfig,
    );
  }

  private updateFireworksSimulation(deltaSeconds: number): void {
    if (deltaSeconds <= 0) {
      return;
    }

    if (!this.fireworksState) {
      this.fireworksState = initializeFireworksState({
        seed: this.fireworksSimulationSeed,
        config: this.buildFireworksSimulationConfig(),
      });
    }

    const topSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? this.activeSlab;
    const launchOriginX = topSlab?.position.x ?? 0;
    const volley = this.fireworksVolleyRemaining > 0;
    // Camera-plane bottom edge, not the tower base (which may be hundreds of floors below).
    const bottom = new Vector3(0, -0.92, 0).unproject(this.camera);
    const bottomRay = bottom.sub(this.camera.position);
    const bottomY = this.camera.position.y + bottomRay.y * (((topSlab?.position.z ?? 0) - this.camera.position.z) / bottomRay.z);
    const launchOriginY = volley ? bottomY : (topSlab?.position.y ?? 0) + (topSlab?.dimensions.height ?? this.debugConfig.slabHeight) * 0.55;
    const launchOriginZ = topSlab?.position.z ?? 0;

    const previous = this.fireworksState;
    const config = this.buildFireworksSimulationConfig();
    if (volley) {
      config.launchIntervalMinSeconds = 0.2;
      config.launchIntervalMaxSeconds = 0.2;
      // Aim at the upper-middle of the actual camera plane, not a fixed world height.
      // Keep gravity unchanged after the final launch so in-flight shells retain their arc.
      const target = new Vector3(0, 0.35, 0).unproject(this.camera).sub(this.camera.position);
      const targetY = this.camera.position.y + target.y * ((launchOriginZ - this.camera.position.z) / target.z);
      const speed = Math.sqrt(2 * config.shellGravity * Math.max(1, targetY - launchOriginY));
      config.shellSpeedMin = speed;
      config.shellSpeedMax = speed;
      config.spawnXMin = -2;
      config.spawnXMax = 2;
      config.spawnZMin = 0;
      config.spawnZMax = 0;
    }
    this.fireworksState = stepFireworksState({
      previousState: volley ? { ...previous, nextLaunchInSeconds: Math.min(previous.nextLaunchInSeconds, 0.2) } : previous,
      config,
      deltaSeconds,
      isChannelActive: this.getEffectiveDistractionSnapshot().active.fireworks,
      launchOriginX,
      launchOriginY,
      launchOriginZ,
    });
    if (this.fireworksState.telemetry.launches > previous.telemetry.launches) {
      if (volley) this.fireworksVolleyRemaining -= 1;
      this.feedbackManager.juice("launch", (sound) => sound.launch());
    }
    for (const burst of this.fireworksState.telemetry.primaryBurstEvents.slice(previous.telemetry.primaryBursts)) {
      this.feedbackManager.juice("boom", (sound) => sound.boom(0.16, fireworkShellType(burst.shellId) === "chrysanthemum"));
    }
  }

  private updateDistractionActors(deltaSeconds: number): void {
    const snapshot = this.getEffectiveDistractionSnapshot();
    const scalars = getQualityScalars(this.activeQualityPreset);
    const lodNear = Math.round(this.debugConfig.lodNearDistance * scalars.lodDistanceMultiplier);
    const lodFar = Math.round(this.debugConfig.lodFarDistance * scalars.lodDistanceMultiplier);

    this.distractionLod = {
      gorilla: selectDistractionLodTier(Math.max(0, snapshot.level - this.debugConfig.distractionGorillaStartLevel), lodNear, lodFar),
      ufo: selectDistractionLodTier(Math.max(0, snapshot.level - this.debugConfig.distractionUfoStartLevel), lodNear, lodFar),
      bat: selectDistractionLodTier(Math.max(0, snapshot.level - this.debugConfig.distractionBatStartLevel), lodNear, lodFar),
      clouds: selectDistractionLodTier(Math.max(0, snapshot.level - this.debugConfig.distractionCloudStartLevel), lodNear, lodFar),
      tremor: selectDistractionLodTier(snapshot.level, lodNear, lodFar),
    };

    this.updateYeti(snapshot.active.gorilla && this.collapseSequence === null, deltaSeconds);

    const shouldUpdateUfo =
      shouldUpdateForLod(this.distractionLod.ufo, this.frameCounter, scalars.distractionUpdateStride) ||
      !snapshot.active.ufo ||
      this.ufoExitSecondsRemaining > 0 ||
      this.ufoWasActive;
    if (shouldUpdateUfo) {
      const width = this.viewWidth;
      const height = this.viewHeight;
      // Actor motion must follow the simulation delta, not the previous wall-clock
      // frame duration. Slow frames (for example while CI loads the GLB) should
      // not consume the entire UFO exit animation in a single update.
      const frameDeltaSeconds = Math.min(1 / 15, Math.max(1 / 120, deltaSeconds));

      if (snapshot.active.ufo) {
        const topSlab = this.landedSlabs[this.landedSlabs.length - 1];
        this.syncUfoVisualSize(topSlab ?? null);
        const orbitPhase = this.distractionState.elapsedSeconds * UFO_ORBIT_ANGULAR_SPEED * this.debugConfig.distractionMotionSpeed;
        const orbitRadius = resolveUfoOrbitRadius(this.debugConfig.baseWidth, snapshot.signals.ufo);
        const orbitCenterX = topSlab?.position.x ?? 0;
        const topCenterY = topSlab?.position.y ?? 0;
        const topSlabHeight = topSlab?.dimensions.height ?? this.debugConfig.slabHeight;
        const anchoredTopCenterY = resolveDistractionOrbitAnchorY({
          anchorY: topCenterY,
          currentLevel: snapshot.level,
          startLevel: this.debugConfig.distractionUfoStartLevel,
          slabHeight: topSlabHeight,
        });
        const orbitCenterY = resolveUfoOrbitAltitude(anchoredTopCenterY, topSlabHeight);
        const orbitCenterZ = topSlab?.position.z ?? 0;

        const worldPoint = new Vector3(
          orbitCenterX + Math.cos(orbitPhase) * orbitRadius,
          orbitCenterY,
          orbitCenterZ + Math.sin(orbitPhase) * orbitRadius,
        );

        this.ufoOrbitWorldPosition.copy(worldPoint);
        this.ufoExitSecondsRemaining = 0;
        this.ufoWasActive = true;

        const projected = worldPoint.clone().project(this.camera);
        const screenX = (projected.x * 0.5 + 0.5) * width;
        const screenY = (-projected.y * 0.5 + 0.5) * height;
        const clampedX = Math.min(width + 160, Math.max(-160, screenX));
        const clampedY = Math.min(height + 160, Math.max(-160, screenY));
        const inFrontOfCamera = projected.z > -1 && projected.z < 1;
        const ufoOpacity = inFrontOfCamera ? 0.26 + snapshot.signals.ufo * 0.74 : 0.18 + snapshot.signals.ufo * 0.2;
        if (this.ufoModel) {
          const desiredWidth = resolveUfoModelWidth(topSlabHeight, this.camera.aspect);
          const loadedWidth = Number(this.ufoModel.userData.targetWidth) || desiredWidth;
          this.ufoModelRoot.scale.setScalar(desiredWidth / loadedWidth);
          this.ufoModelRoot.position.copy(worldPoint);
          this.ufoModelRoot.position.y += Math.sin(orbitPhase * 2.1) * 0.18;
          this.ufoModelRoot.rotation.y = -orbitPhase * 0.75;
          this.ufoModelRoot.visible = inFrontOfCamera;
          setUfoModelOpacity(this.ufoModel, ufoOpacity);
          this.ufoActor.dataset.modelVisible = String(inFrontOfCamera);
        } else {
          this.ufoActor.dataset.modelVisible = "false";
        }
        this.ufoActor.style.opacity = ufoOpacity.toFixed(3);
        this.ufoActor.style.transform = `translate(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px) translate(-50%, -50%)`;
      } else {
        if (this.ufoWasActive) {
          // Exit: swoop at the camera until the underside fills the screen, then flash back.
          this.ufoSwoopStart.copy(this.ufoOrbitWorldPosition);
          this.ufoSwoopElapsed = 0;
          this.ufoSwoopModelGone = false;
          this.ufoExitSecondsRemaining = UFO_SWOOP_SECONDS;
          this.ufoWasActive = false;
          this.feedbackManager.juice("whoosh", (sound) => sound.whoosh());
        }

        if (this.ufoExitSecondsRemaining > 0) {
          this.ufoSwoopElapsed += frameDeltaSeconds;
          this.ufoExitSecondsRemaining = Math.max(0, UFO_SWOOP_SECONDS - this.ufoSwoopElapsed);
          const swoop = sampleUfoSwoop(this.ufoSwoopElapsed);
          // Just in front of the lens, a little below centre so it looms over the player.
          const lensPoint = new Vector3(0, -0.35, -1.2).applyMatrix4(this.camera.matrixWorld);
          this.ufoOrbitWorldPosition.lerpVectors(this.ufoSwoopStart, lensPoint, swoop.approach);
          const projected = this.ufoOrbitWorldPosition.clone().project(this.camera);
          const screenX = (projected.x * 0.5 + 0.5) * width;
          const screenY = (-projected.y * 0.5 + 0.5) * height;
          if (this.ufoModel) {
            this.ufoModelRoot.position.copy(this.ufoOrbitWorldPosition);
            // Bank its underside toward the lens as it comes in, spinning faster.
            this.ufoModelRoot.rotation.set(swoop.approach * 1.1, this.ufoModelRoot.rotation.y - frameDeltaSeconds * (3 + swoop.approach * 9), 0);
            // Once the painted underside has taken over the screen the model is gone for good.
            this.ufoSwoopModelGone ||= swoop.cover >= 0.95;
            this.ufoModelRoot.visible = !this.ufoSwoopModelGone && projected.z > -1 && projected.z < 1;
            setUfoModelOpacity(this.ufoModel, 1);
            this.ufoActor.dataset.modelVisible = String(this.ufoModelRoot.visible);
          }
          this.ufoActor.style.opacity = this.ufoModel ? "0" : (1 - swoop.cover).toFixed(3);
          this.ufoActor.style.transform = `translate(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px) translate(-50%, -50%) scale(${(1 + swoop.approach * 6).toFixed(3)})`;
          this.ufoSwoopOverlay.style.setProperty("--ufo-cover", swoop.cover.toFixed(3));
          this.ufoSwoopOverlay.style.setProperty("--ufo-flash", swoop.flash.toFixed(3));
          this.ufoSwoopOverlay.dataset.obscuring = String(swoop.obscuring);
          this.ufoObscuring = swoop.obscuring;
          if (swoop.done) {
            this.endUfoSwoop();
          }
        } else {
          this.ufoModelRoot.visible = false;
          this.ufoActor.dataset.modelVisible = "false";
          this.ufoActor.style.opacity = "0";
          this.endUfoSwoop();
        }
      }
    }

    if (!snapshot.active.bat) {
      this.batModelRoot.visible = false;
      this.batActor.dataset.modelVisible = "false";
      this.batActor.style.opacity = "0";
    } else {
      this.batMixer?.update(Math.min(1 / 15, Math.max(0, deltaSeconds)));
      if (shouldUpdateForLod(this.distractionLod.bat, this.frameCounter, scalars.distractionUpdateStride)) {
        const width = this.viewWidth;
        const height = this.viewHeight;
        const topSlab = this.landedSlabs[this.landedSlabs.length - 1];
        const centerX = topSlab?.position.x ?? 0;
        const topSlabHeight = topSlab?.dimensions.height ?? this.debugConfig.slabHeight;
        const movingSlabHeight = this.activeSlab?.dimensions.height ?? topSlabHeight;
        const rawMovingSlabCenterY = this.activeSlab?.position.y
          ?? (topSlab?.position.y ?? 0) + topSlabHeight;
        const movingSlabCenterY = resolveDistractionOrbitAnchorY({
          anchorY: rawMovingSlabCenterY,
          currentLevel: snapshot.level,
          startLevel: this.debugConfig.distractionBatStartLevel,
          slabHeight: movingSlabHeight,
        });
        const centerZ = topSlab?.position.z ?? 0;
        const phase = this.distractionState.elapsedSeconds * this.debugConfig.distractionMotionSpeed * 2.2;
        const worldPoint = sampleBatOrbitPosition({
          centerX,
          movingSlabCenterY,
          centerZ,
          slabWidth: this.activeSlab?.dimensions.width ?? topSlab?.dimensions.width ?? this.debugConfig.baseWidth,
          slabHeight: movingSlabHeight,
          slabDepth: this.activeSlab?.dimensions.depth ?? topSlab?.dimensions.depth ?? this.debugConfig.baseDepth,
          baseWidth: this.debugConfig.baseWidth,
          signal: snapshot.signals.bat,
          phase,
          viewportAspect: this.camera.aspect,
        });
        const projected = worldPoint.clone().project(this.camera);
        const screenX = (projected.x * 0.5 + 0.5) * width;
        const screenY = (-projected.y * 0.5 + 0.5) * height;
        const flap = 0.85 + Math.sin(phase * 6.4) * 0.35;
        const inFrontOfCamera = projected.z > -1 && projected.z < 1;
        const opacity = inFrontOfCamera ? 0.22 + snapshot.signals.bat * 0.7 : 0.08;
        if (this.batModel) {
          const desiredSpan = resolveBatModelSpan(topSlabHeight, this.camera.aspect);
          const loadedSpan = Number(this.batModel.userData.targetSpan) || desiredSpan;
          this.batModelRoot.scale.setScalar(desiredSpan / loadedSpan);
          this.batModelRoot.position.copy(worldPoint);
          this.batModelRoot.rotation.y = Math.atan2(
            this.camera.position.x - worldPoint.x,
            this.camera.position.z - worldPoint.z,
          );
          this.batModelRoot.visible = inFrontOfCamera;
          setBatModelOpacity(this.batModel, opacity);
          this.batActor.dataset.modelVisible = String(inFrontOfCamera);
        } else {
          this.batActor.dataset.modelVisible = "false";
        }
        this.batActor.style.opacity = opacity.toFixed(3);
        this.batActor.style.transform = `translate(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px) translate(-50%, -50%) scale(${flap.toFixed(3)})`;
      }
    }

    if (shouldUpdateForLod(this.distractionLod.clouds, this.frameCounter, scalars.distractionUpdateStride)) {
      this.updateCloudLayer(snapshot, deltaSeconds);
    }

    this.updateFireworksLayer();

    const contrastOpacity = snapshot.active.contrastWash ? snapshot.signals.contrastWash * 0.35 : 0;
    this.shell.style.setProperty("--contrast-alpha", contrastOpacity.toFixed(3));

    if (shouldUpdateForLod(this.distractionLod.tremor, this.frameCounter, scalars.distractionUpdateStride)) {
      const tremorStrength = snapshot.active.tremor ? snapshot.signals.tremor : 0;
      this.tremorPulse.style.opacity = (tremorStrength * 0.75).toFixed(3);
      this.tremorPulse.style.transform = `scale(${(1 + tremorStrength * 0.4).toFixed(3)})`;
    }

    this.updateTentacleBursts(snapshot);
  }

  private syncUfoVisualSize(topSlab: SlabData | null): void {
    const height = this.viewHeight;
    if (!topSlab || height <= 0) {
      this.ufoActor.style.height = "2.3rem";
      this.ufoActor.style.width = "5.4rem";
      return;
    }

    const slabBottom = new Vector3(topSlab.position.x, topSlab.position.y, topSlab.position.z).project(this.camera);
    const slabTop = new Vector3(topSlab.position.x, topSlab.position.y + topSlab.dimensions.height, topSlab.position.z).project(this.camera);
    const projectedHeight = Math.abs((slabTop.y - slabBottom.y) * 0.5 * height);
    const ufoHeightPx = Math.max(18, Math.min(140, projectedHeight));
    this.ufoActor.style.height = `${ufoHeightPx.toFixed(1)}px`;
    this.ufoActor.style.width = `${(ufoHeightPx * 2.35).toFixed(1)}px`;
  }

  private updateCloudLayer(snapshot: DistractionSnapshot, deltaSeconds: number): void {
    const cloudChannelEnabled = this.debugConfig.distractionsEnabled && this.debugConfig.distractionCloudEnabled;
    if (!cloudChannelEnabled) {
      this.cloudLayer.style.opacity = "0";
      this.cloudState = null;
      return;
    }

    const topSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? this.activeSlab;
    if (!topSlab) {
      this.cloudLayer.style.opacity = "0";
      this.cloudState = null;
      return;
    }

    const baselineCloudOpacity = 0.28;
    const cloudSignalOpacity = snapshot.active.clouds ? snapshot.signals.clouds * 0.46 : 0;
    const cloudOpacity = baselineCloudOpacity + cloudSignalOpacity;
    this.cloudLayer.style.opacity = Math.min(0.92, cloudOpacity).toFixed(3);
    this.cloudLayer.style.transform = "translateX(0px)";

    if (deltaSeconds <= 0) {
      return;
    }

    const simulationConfig = this.buildCloudSimulationConfig();
    const cameraFrame = this.createCloudCameraFrame(topSlab);
    const cloudNodes = this.syncCloudNodePool(simulationConfig.count);

    if (!this.cloudState || this.cloudState.clouds.length !== simulationConfig.count) {
      this.cloudState = initializeCloudState({
        seed: this.cloudSimulationSeed,
        config: simulationConfig,
        cameraFrame,
      });
    }

    this.cloudState = stepCloudState({
      previousState: this.cloudState,
      config: simulationConfig,
      cameraFrame,
      deltaSeconds,
    });

    const width = this.viewWidth;
    const height = this.viewHeight;

    this.cloudState.clouds.forEach((cloud, index) => {
      const cloudNode = cloudNodes[index];
      if (!cloudNode) {
        return;
      }

      const projected = new Vector3(cloud.x, cloud.y, topSlab.position.z + cloud.z).project(this.camera);
      if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || !Number.isFinite(projected.z)) {
        cloudNode.style.opacity = "0";
        return;
      }

      const screenX = (projected.x * 0.5 + 0.5) * width;
      const screenY = (-projected.y * 0.5 + 0.5) * height;
      const variantScale = 0.82 + cloud.styleVariant * 0.09;
      const laneScale = cloud.lane === "front" ? 1.02 : 0.78;
      const scale = variantScale * laneScale;

      cloudNode.style.transform = `translate(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      cloudNode.style.opacity = (cloud.lane === "front" ? 1 : 0.88).toFixed(3);
      this.applyCloudRenderAdapter(cloudNode, cloud.lane, cloud.styleVariant);
      cloudNode.dataset.cloudId = cloud.id;
      cloudNode.dataset.cloudLane = cloud.lane;
      cloudNode.dataset.cloudVariant = String(Math.max(0, Math.min(2, Math.floor(cloud.styleVariant))));
      cloudNode.dataset.cloudRecycleCount = String(cloud.recycleCount);
    });  }

  private syncCloudNodePool(count: number): HTMLElement[] {
    const targetCount = Math.max(0, Math.floor(count));
    const cloudNodes = Array.from(this.cloudLayer.querySelectorAll<HTMLElement>(".distraction-cloud"));

    while (cloudNodes.length < targetCount) {
      const cloudNode = this.createCloudNode();
      this.cloudLayer.append(cloudNode);
      cloudNodes.push(cloudNode);
    }

    while (cloudNodes.length > targetCount) {
      const cloudNode = cloudNodes.pop();
      cloudNode?.remove();
    }

    cloudNodes.forEach((cloudNode) => this.ensureCloudNodeStructure(cloudNode));

    return cloudNodes;
  }

  private createCloudNode(): HTMLSpanElement {
    const cloudNode = document.createElement("span");
    cloudNode.className = "distraction-cloud distraction-cloud--rounded";
    this.ensureCloudNodeStructure(cloudNode);
    return cloudNode;
  }

  private ensureCloudNodeStructure(cloudNode: HTMLElement): void {
    if (cloudNode.querySelector(".distraction-cloud__lobe")) {
      return;
    }

    cloudNode.classList.add("distraction-cloud", "distraction-cloud--rounded");

    const lobeLeft = document.createElement("span");
    lobeLeft.className = "distraction-cloud__lobe distraction-cloud__lobe--left";

    const lobeCenter = document.createElement("span");
    lobeCenter.className = "distraction-cloud__lobe distraction-cloud__lobe--center";

    const lobeRight = document.createElement("span");
    lobeRight.className = "distraction-cloud__lobe distraction-cloud__lobe--right";

    cloudNode.replaceChildren(lobeLeft, lobeCenter, lobeRight);
  }

  private applyCloudRenderAdapter(cloudNode: HTMLElement, lane: "front" | "back", styleVariant: number): void {
    this.ensureCloudNodeStructure(cloudNode);

    const normalizedVariant = Math.max(0, Math.min(2, Math.floor(styleVariant)));
    cloudNode.classList.remove("distraction-cloud--lane-front", "distraction-cloud--lane-back");
    cloudNode.classList.remove("distraction-cloud--variant-0", "distraction-cloud--variant-1", "distraction-cloud--variant-2");
    cloudNode.classList.add(`distraction-cloud--lane-${lane}`, `distraction-cloud--variant-${normalizedVariant}`);
    cloudNode.style.setProperty("--cloud-lane-highlight", lane === "front" ? "0.94" : "0.82");
    cloudNode.style.setProperty("--cloud-variant-index", String(normalizedVariant));
  }

  private buildCloudSimulationConfig(): CloudSimulationConfig {
    return {
      count: this.debugConfig.distractionCloudCount,
      horizontalDriftSpeed: this.debugConfig.distractionCloudDriftSpeed,
      spawnBandAboveCamera: this.debugConfig.distractionCloudSpawnBandAbove,
      despawnBandBelowCamera: this.debugConfig.distractionCloudDespawnBandBelow,
      laneRatioFront: 0.5,
      laneDepthFront: -2.2,
      laneDepthBack: 1.8,
    };
  }

  private buildFireworksSimulationConfig(): FireworksConfig {
    return {
      launchIntervalMinSeconds: this.debugConfig.distractionFireworksLaunchIntervalMinSeconds,
      launchIntervalMaxSeconds: this.debugConfig.distractionFireworksLaunchIntervalMaxSeconds,
      shellSpeedMin: this.debugConfig.distractionFireworksShellSpeedMin,
      shellSpeedMax: this.debugConfig.distractionFireworksShellSpeedMax,
      shellGravity: this.debugConfig.distractionFireworksShellGravity,
      shellTrailTicksMin: this.debugConfig.distractionFireworksShellTrailTicksMin,
      shellTrailTicksMax: this.debugConfig.distractionFireworksShellTrailTicksMax,
      secondaryDelayMinSeconds: this.debugConfig.distractionFireworksSecondaryDelayMinSeconds,
      secondaryDelayMaxSeconds: this.debugConfig.distractionFireworksSecondaryDelayMaxSeconds,
      particleLifetimeMinSeconds: this.debugConfig.distractionFireworksParticleLifetimeMinSeconds,
      particleLifetimeMaxSeconds: this.debugConfig.distractionFireworksParticleLifetimeMaxSeconds,
      maxActiveParticles: this.debugConfig.distractionFireworksMaxActiveParticles,
      primaryParticleCount: this.debugConfig.distractionFireworksPrimaryParticleCount,
      secondaryParticleCount: this.debugConfig.distractionFireworksSecondaryParticleCount,
      ringBias: this.debugConfig.distractionFireworksRingBias,
      radialJitter: this.debugConfig.distractionFireworksRadialJitter,
      verticalBias: this.debugConfig.distractionFireworksVerticalBias,
      speedJitter: this.debugConfig.distractionFireworksSpeedJitter,
      spawnXMin: -10,
      spawnXMax: 10,
      spawnZMin: -10,
      spawnZMax: 10,
    };
  }

  private updateFireworksLayer(): void {
    const fireworksState = this.fireworksState;
    if (!fireworksState) {
      this.fireworksActor.style.opacity = "0";
      this.fireworksActor.replaceChildren();
      this.fireworkNodes.clear();
      return;
    }

    const nodes: HTMLElement[] = [];
    const latestBurst = fireworksState.telemetry.primaryBurstEvents.at(-1);
    const flash = latestBurst ? Math.max(0, 1 - (fireworksState.elapsedSeconds - latestBurst.elapsedSeconds) / 0.16) : 0;
    this.fireworksActor.style.background = `radial-gradient(ellipse at 50% 40%, rgba(255,235,190,${(flash * 0.22).toFixed(3)}), transparent 75%)`;

    fireworksState.shells.forEach((shell) => {
      const node = this.createFireworkEntityNode({
        kind: "shell",
        entityId: shell.id,
        shellId: shell.id,
        stage: "shell",
      });

      const visible = this.applyFireworkEntityProjection(node, {
        x: shell.x,
        y: shell.y,
        z: shell.z,
      });
      if (!visible) {
        return;
      }

      const shellScale = Math.max(0.5, Math.min(1.3, 0.9 + shell.ageTicks * 0.015));
      node.style.setProperty("--fireworks-scale", shellScale.toFixed(3));
      node.style.setProperty("--fireworks-alpha", "0.92");
      this.applyFireworkTrail(node, shell, { x: 0, y: shell.vy, z: 0 }, 5);
      nodes.push(node);
    });

    fireworksState.particles.forEach((particle) => {
      const node = this.createFireworkEntityNode({
        kind: "particle",
        entityId: particle.id,
        shellId: particle.shellId,
        stage: particle.stage,
      });

      const visible = this.applyFireworkEntityProjection(node, {
        x: particle.x,
        y: particle.y,
        z: particle.z,
      });
      if (!visible) {
        return;
      }

      const particleScale = particle.stage === "secondary" ? 0.72 : 1;
      node.style.setProperty("--fireworks-scale", particleScale.toFixed(3));
      node.style.setProperty("--fireworks-alpha", Math.max(0, Math.min(1, particle.alpha)).toFixed(3));
      node.dataset.fireworksType = fireworkShellType(particle.shellId);
      const type = fireworkShellType(particle.shellId);
      if (type !== "peony") this.applyFireworkTrail(node, particle, { x: particle.vx, y: particle.vy, z: particle.vz }, type === "willow" ? 8 : 3);
      nodes.push(node);
    });

    // Keep each entity's node from frame to frame: only new ones are added and gone or hidden ones removed.
    const shown = new Set(nodes);
    for (const [id, node] of this.fireworkNodes) {
      if (!shown.has(node)) {
        node.remove();
        this.fireworkNodes.delete(id);
      }
    }
    for (const node of nodes) {
      if (!node.isConnected) this.fireworksActor.append(node);
    }
    this.fireworksActor.style.opacity = nodes.length > 0 ? "1" : "0";
  }

  private applyFireworkTrail(node: HTMLElement, position: { x: number; y: number; z: number }, velocity: { x: number; y: number; z: number }, length: number): void {
    const head = new Vector3(position.x, position.y, position.z).project(this.camera);
    const tail = new Vector3(position.x - velocity.x * 0.025, position.y - velocity.y * 0.025, position.z - velocity.z * 0.025).project(this.camera);
    const dx = (tail.x - head.x) * this.viewWidth / 2;
    const dy = (head.y - tail.y) * this.viewHeight / 2;
    // One gradient streak behind the spark (styles.css ::before), not `length` blurred box-shadows:
    // ~200 sparks with up to 8 blurs each were the fireworks' main GPU cost.
    node.style.setProperty("--trail-length", `${(Math.hypot(dx, dy) * length).toFixed(1)}px`);
    node.style.setProperty("--trail-angle", `${Math.atan2(dy, dx).toFixed(3)}rad`);
  }

  private createFireworkEntityNode({
    kind,
    entityId,
    shellId,
    stage,
  }: {
    kind: "shell" | "particle";
    entityId: string;
    shellId: string;
    stage: "shell" | "primary" | "secondary";
  }): HTMLSpanElement {
    const pooled = this.fireworkNodes.get(entityId);
    // A new fireworks state restarts the ids, so a reused id must also match its shell and stage.
    if (pooled && pooled.dataset.fireworksShellId === shellId && pooled.dataset.fireworksStage === stage) {
      return pooled;
    }
    pooled?.remove();
    const node = document.createElement("span");
    this.fireworkNodes.set(entityId, node);
    node.className = `distraction-fireworks__entity distraction-fireworks__entity--${kind}`;
    if (kind === "particle") {
      node.classList.add(`distraction-fireworks__entity--${stage}`);
    }

    node.dataset.fireworksKind = kind;
    node.dataset.fireworksEntityId = entityId;
    node.dataset.fireworksShellId = shellId;
    node.dataset.fireworksStage = stage;
    return node;
  }

  private applyFireworkEntityProjection(node: HTMLElement, position: { x: number; y: number; z: number }): boolean {
    const width = this.viewWidth;
    const height = this.viewHeight;
    if (width <= 0 || height <= 0) {
      return false;
    }

    const projected = new Vector3(position.x, position.y, position.z).project(this.camera);
    if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || !Number.isFinite(projected.z)) {
      return false;
    }

    if (projected.z <= -1 || projected.z >= 1) {
      return false;
    }

    const screenX = (projected.x * 0.5 + 0.5) * width;
    const screenY = (-projected.y * 0.5 + 0.5) * height;
    node.style.transform = `translate(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px) translate(-50%, -50%) scale(var(--fireworks-scale, 1))`;
    node.style.opacity = "var(--fireworks-alpha, 1)";
    return true;
  }

  private createCloudCameraFrame(topSlab: SlabData): CloudCameraFrame {
    const reference = new Vector3(topSlab.position.x, topSlab.position.y, topSlab.position.z).project(this.camera);
    const depth = Math.max(-1, Math.min(1, reference.z));

    const topPoint = new Vector3(0, 1, depth).unproject(this.camera);
    const bottomPoint = new Vector3(0, -1, depth).unproject(this.camera);
    const leftPoint = new Vector3(-1, 0, depth).unproject(this.camera);
    const rightPoint = new Vector3(1, 0, depth).unproject(this.camera);

    return {
      viewTopY: Math.max(topPoint.y, bottomPoint.y),
      viewBottomY: Math.min(topPoint.y, bottomPoint.y),
      visibleWorldXMin: Math.min(leftPoint.x, rightPoint.x),
      visibleWorldXMax: Math.max(leftPoint.x, rightPoint.x),
    };
  }

  private updateTentacleBursts(snapshot: DistractionSnapshot): void {
    const tentacleEnabled =
      this.gameState === "playing" && this.debugConfig.distractionsEnabled && this.debugConfig.distractionTentacleEnabled;
    if (!tentacleEnabled || !snapshot.active.tentacle) {
      if (this.tentacleGroup.children.length > 0) {
        this.clearGroup(this.tentacleGroup, true);
      }
      this.tentacleBurstKeys = [];
      this.syncRemyTentacleSuppression();
      return;
    }

    this.animateTentacles(snapshot.signals.tentacle);
    this.syncRemyTentacleSuppression();
  }

  private maybeSpawnTentacleBurstForPlacedSlab(slab: SlabData): void {
    if (!this.isTentacleChannelActiveForPlacementLevel(slab.level) || slab.dimensions.height < 0.9) {
      return;
    }

    const visibleFaces = this.getVisibleFaceDescriptors(slab);
    if (visibleFaces.length === 0) {
      return;
    }

    const spawnNoise = sampleDecorNoise(slab.level * 0.29 + this.distractionState.phases.tentacle * 0.53, 24.8);
    if (!shouldSpawnTentacleBurst({ placementNoise: spawnNoise, burstChance: TENTACLE_BURST_CHANCE })) {
      return;
    }

    const sideNoise = sampleDecorNoise(slab.level * 0.43 + this.distractionState.phases.tentacle * 0.17, 18.3);
    const visibleFaceIndex = Math.min(visibleFaces.length - 1, Math.floor(sideNoise * visibleFaces.length));
    const face = visibleFaces[visibleFaceIndex];
    if (!face) {
      return;
    }

    const burstKey = `${slab.level}:${face.noiseSalt}`;
    if (this.tentacleBurstKeys.includes(burstKey)) {
      return;
    }

    if (!this.createTentacleBurstForFace(slab, face)) {
      return;
    }

    this.tentacleBurstKeys.push(burstKey);
    while (this.tentacleBurstKeys.length > TENTACLE_MAX_PERSISTED_BURSTS) {
      const removedKey = this.tentacleBurstKeys.shift();
      const removedRoot = removedKey
        ? this.tentacleGroup.children.find((child) => child.userData.burstKey === removedKey)
        : null;
      if (removedRoot) {
        this.tentacleGroup.remove(removedRoot);
        this.disposeObject3DMeshes(removedRoot);
      }
    }
  }

  private isTentacleChannelActiveForPlacementLevel(level: number): boolean {
    const levelGatedChannelActive =
      this.gameState === "playing" &&
      this.debugConfig.distractionsEnabled &&
      this.debugConfig.distractionTentacleEnabled &&
      level >= this.debugConfig.distractionTentacleStartLevel;

    const debugForcedChannelActive = this.forcedDistractionTimers.tentacle > 0 && this.canForceDistractionChannel("tentacle");

    return levelGatedChannelActive || debugForcedChannelActive;
  }

  private animateTentacles(signal: number): void {
    this.tentacleGroup.children.forEach((burstRoot) => {
      burstRoot.children.forEach((tentacle) => {
        const phase = typeof tentacle.userData.phase === "number" ? tentacle.userData.phase : 0;
        const baseRotationY = typeof tentacle.userData.baseRotationY === "number" ? tentacle.userData.baseRotationY : 0;
        const wiggle = (Math.sin(this.distractionState.elapsedSeconds * 6.2 + phase) + 1) / 2;
        const extension = (0.35 + signal * (0.7 + wiggle * 0.9)) * TENTACLE_EXTENSION_MULTIPLIER;
        tentacle.scale.z = extension;
        tentacle.scale.x = 0.92 + signal * 0.22;
        tentacle.scale.y = 0.92 + signal * 0.18;
        tentacle.rotation.x = Math.sin(this.distractionState.elapsedSeconds * 4.7 + phase) * 0.2;
        tentacle.rotation.y = baseRotationY;

        tentacle.children.forEach((segment) => {
          const baseY = typeof segment.userData.baseY === "number" ? segment.userData.baseY : segment.position.y;
          const waveAmplitude = typeof segment.userData.waveAmplitude === "number" ? segment.userData.waveAmplitude : 0;
          const wavePhase = typeof segment.userData.wavePhase === "number" ? segment.userData.wavePhase : phase;
          const wave =
            Math.sin(this.distractionState.elapsedSeconds * TENTACLE_WAVE_SPEED + wavePhase) * waveAmplitude * (0.55 + signal);
          segment.position.y = baseY + wave;
        });
      });
    });
  }

  private createTentacleBurstForFace(slab: SlabData, face: WindowFaceDescriptor): boolean {
    const { windowHeight, windowWidth, frameDepth, frameThickness } = resolveWindowMetrics(slab.dimensions.height);
    const windowStyle = this.getWindowStyleForSlab(slab);

    if (!shouldRenderWindowsForFace(face.span, windowStyle, windowWidth, frameThickness)) {
      return false;
    }

    const countNoise = resolveWindowCountNoise(slab.level, face.noiseSalt);
    const windowCount = resolveWindowCountForFace(face.span, windowStyle, windowWidth, frameThickness, countNoise);
    if (windowCount < 1) {
      return false;
    }

    const offsets = getWindowHorizontalOffsets(face.span, windowCount, windowStyle, windowWidth, frameThickness);

    const tentaclePalette = resolveTentaclePalette(slab.level, face.noiseSalt);
    const tentacleTone =
      tentaclePalette === "green"
        ? { color: "#47d17e", emissive: "#0b5f37" }
        : tentaclePalette === "pink"
          ? { color: "#ff79d8", emissive: "#7a1a5b" }
          : { color: "#b436ff", emissive: "#4e06a1" };

    const tentacleMaterial = new MeshStandardMaterial({
      color: new Color(tentacleTone.color),
      emissive: new Color(tentacleTone.emissive),
      emissiveIntensity: 0.5,
      metalness: 0.08,
      roughness: 0.62,
    });

    const burstRoot = new Group();
    burstRoot.userData.burstKey = `${slab.level}:${face.noiseSalt}`;
    burstRoot.userData.slabLevel = slab.level;
    burstRoot.userData.faceNoiseSalt = face.noiseSalt;
    burstRoot.userData.createdAtSeconds = this.distractionState.elapsedSeconds;

    offsets.forEach((localOffset, index) => {
      const root = new Group();
      const outDepth = resolveTentacleOutDepth(frameDepth);
      const position = face.createPosition(localOffset, outDepth);
      root.position.set(slab.position.x + position.x, slab.position.y + position.y, slab.position.z + position.z);
      root.rotation.y = face.rotationY;
      root.userData.baseRotationY = face.rotationY;
      root.userData.phase = index * 0.83 + sampleDecorNoise(slab.level * 0.71 + index * 0.43, 10.22) * Math.PI * 2;

      const segmentCount = 3 + Math.floor(sampleDecorNoise(slab.level * 0.97 + index * 0.77, 16.11) * 3);
      let cursor = 0;
      for (let segment = 0; segment < segmentCount; segment += 1) {
        const segmentLength = Math.max(0.12, windowHeight * (0.18 - segment * 0.016));
        const segmentWidth = Math.max(0.06, windowWidth * (0.34 - segment * 0.036));
        const segmentHeight = segmentWidth;
        const segmentMesh = new Mesh(new BoxGeometry(segmentWidth, segmentHeight, segmentLength), tentacleMaterial);
        const offset = resolveTentacleSegmentOffset(segment, index, segmentWidth, segmentHeight);
        segmentMesh.position.set(offset.x, offset.y, cursor + segmentLength / 2);
        segmentMesh.userData.baseY = segmentMesh.position.y;
        segmentMesh.userData.waveAmplitude = segmentHeight * (0.25 + segment * 0.12);
        segmentMesh.userData.wavePhase = root.userData.phase + segment * 0.65;
        cursor += segmentLength * 0.82;
        root.add(segmentMesh);
      }

      const tipLength = Math.max(0.12, windowHeight * 0.2);
      const tipRadius = Math.max(0.035, windowWidth * 0.14);
      const tip = new Mesh(new CylinderGeometry(0, tipRadius, tipLength, 4, 1), tentacleMaterial);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = cursor + tipLength / 2;
      tip.userData.baseY = tip.position.y;
      tip.userData.waveAmplitude = tipRadius * 1.15;
      tip.userData.wavePhase = root.userData.phase + segmentCount * 0.65;
      root.add(tip);

      burstRoot.add(root);
    });

    if (burstRoot.children.length === 0) {
      this.disposeObject3DMeshes(burstRoot);
      return false;
    }

    this.tentacleGroup.add(burstRoot);
    return true;
  }

  private updateActiveSlab(deltaSeconds: number): void {
    if (this.gameState !== "playing" || !this.activeSlab || !this.activeMesh || !this.oscillation) {
      return;
    }

    if (this.activeBlockMotionPaused || this.ufoObscuring) {
      return;
    }

    this.oscillation = advanceOscillation(
      this.oscillation,
      deltaSeconds,
      getTravelSpeed(this.activeSlab.level, this.debugConfig) *
        getRecoverySpeedMultiplier(this.recovery, this.debugConfig.recoverySlowdownFactor),
      this.debugConfig.motionRange,
    );

    if (this.oscillation.axis === "x") {
      this.activeSlab.position.x = this.oscillation.offset;
      this.activeMesh.position.x = this.oscillation.offset;
    } else {
      this.activeSlab.position.z = this.oscillation.offset;
      this.activeMesh.position.z = this.oscillation.offset;
    }
  }

  private updateDebris(deltaSeconds: number): void {
    if (this.debrisPieces.length === 0) {
      return;
    }

    const gravity = 12;
    this.debrisPieces = this.debrisPieces.filter((piece) => {
      piece.remainingLifetime -= deltaSeconds;
      piece.velocity.y -= gravity * deltaSeconds;
      piece.mesh.position.x += piece.velocity.x * deltaSeconds;
      piece.mesh.position.y += piece.velocity.y * deltaSeconds;
      piece.mesh.position.z += piece.velocity.z * deltaSeconds;
      piece.mesh.rotation.x += piece.angularVelocity.x * deltaSeconds;
      piece.mesh.rotation.y += piece.angularVelocity.y * deltaSeconds;
      piece.mesh.rotation.z += piece.angularVelocity.z * deltaSeconds;

      if (piece.shatterBelowY !== undefined && piece.mesh.position.y < piece.shatterBelowY) {
        const material = piece.mesh.material as MeshStandardMaterial;
        this.juice.emit("shard", piece.mesh.position.clone(), {
          count: 40,
          size: 0.24,
          color: material.color,
          spread: piece.mesh.scale.clone().multiplyScalar(0.5),
          speed: 4,
          up: 3.5,
        });
        this.feedbackManager.juice("shatter", (sound) => sound.shatter());
        this.recycleDebrisMesh(piece.mesh);
        return false;
      }
      const stillVisible = piece.remainingLifetime > 0 && piece.mesh.position.y > -12;
      if (!stillVisible) {
        this.recycleDebrisMesh(piece.mesh);
      }
      return stillVisible;
    });

    const scalars = getQualityScalars(this.activeQualityPreset);
    const maxActiveDebris = Math.max(1, Math.round(this.debugConfig.maxActiveDebris * scalars.maxDebrisMultiplier));
    while (this.debrisPieces.length > maxActiveDebris) {
      const piece = this.debrisPieces.shift();
      if (!piece) {
        break;
      }
      this.recycleDebrisMesh(piece.mesh);
    }
  }

  private updateCollapseVoxels(deltaSeconds: number): void {
    if (this.collapseVoxels.length === 0) {
      return;
    }

    const gravity = 17;
    this.collapseVoxels = this.collapseVoxels.filter((voxel) => {
      voxel.remainingLifetime -= deltaSeconds;
      voxel.velocity.y -= gravity * deltaSeconds;
      voxel.mesh.position.x += voxel.velocity.x * deltaSeconds;
      voxel.mesh.position.y += voxel.velocity.y * deltaSeconds;
      voxel.mesh.position.z += voxel.velocity.z * deltaSeconds;
      voxel.mesh.rotation.x += voxel.angularVelocity.x * deltaSeconds;
      voxel.mesh.rotation.y += voxel.angularVelocity.y * deltaSeconds;
      voxel.mesh.rotation.z += voxel.angularVelocity.z * deltaSeconds;

      const visible = voxel.remainingLifetime > 0 && voxel.mesh.position.y > -15;
      if (!visible) {
        this.collapseVoxelGroup.remove(voxel.mesh);
        voxel.mesh.geometry.dispose();
        if (voxel.mesh.material instanceof MeshStandardMaterial) {
          voxel.mesh.material.dispose();
        }
      }
      return visible;
    });
  }

  private updateLedgeAnimations(deltaSeconds: number): void {
    if (this.ledgeAnimations.length === 0) {
      return;
    }

    this.ledgeAnimations = this.ledgeAnimations.filter((animation) => {
      if (!animation.mesh.parent) {
        return false;
      }

      animation.elapsedSeconds = Math.min(animation.durationSeconds, animation.elapsedSeconds + deltaSeconds);
      const frame = sampleLedgeAnimationScaleX(animation.elapsedSeconds, animation.durationSeconds, animation.targetScaleX);
      animation.mesh.scale.x = frame.scaleX;
      return !frame.completed;
    });
  }

  private updateRemyAnimation(deltaSeconds: number): void {
    if (deltaSeconds <= 0) {
      return;
    }

    this.remyMixer?.update(deltaSeconds);
    this.remySecondaryMixer?.update(deltaSeconds);
    if (this.activeRemyCharacterId === "amy") {
      this.remyView?.groundAnimatedPose();
    }
    if (this.activeRemySecondaryCharacterId === "amy") {
      this.remySecondaryView?.groundAnimatedPose();
    }
  }

  private shouldLoadSecondaryRemyCharacter(): boolean {
    const anchor = this.remyAnchor
      ? this.findLedgeAnchorByLevelAndFace(this.remyAnchor.level, this.remyAnchor.faceNoiseSalt)
      : this.findTopLedgeAnchor();

    return shouldUseDualCharacterLedgeMetadata({
      ledgeMetadata: anchor?.ledgeMesh.userData ?? null,
      shouldUseDualCharacters: shouldSpawnDualRemyCharacters,
    });
  }

  private refreshRemyCharacterSelection(): void {
    this.characterAnimationManager.release();
    this.resetRemyRuntimeHandles();
    this.characterAnimationManager.spawnLedgeCharacter();
  }

  private async loadRemyCharactersForTest(primaryCharacterId: string, secondaryCharacterId: string | null): Promise<void> {
    const selectedCharacter = REMY_CHARACTER_ASSETS.find((asset) => asset.id === primaryCharacterId);
    if (!selectedCharacter) {
      throw new Error(`Unknown character id: ${primaryCharacterId}`);
    }

    const secondaryCharacter = secondaryCharacterId
      ? REMY_CHARACTER_ASSETS.find((asset) => asset.id === secondaryCharacterId) ?? null
      : null;
    if (secondaryCharacterId && !secondaryCharacter) {
      throw new Error(`Unknown secondary character id: ${secondaryCharacterId}`);
    }

    this.characterAnimationManager.release();
    this.resetRemyRuntimeHandles();
    this.remyIsLoading = true;
    const loadGeneration = this.remyLoadGeneration;
    const loadResult = await loadCharacterCoordinatorResult({
      selectedCharacter,
      secondaryCharacter,
      animationCandidates: REMY_ANIMATION_ASSETS,
      getPreparationConfig: (characterId) => this.getRemyPreparationConfigForCharacter(characterId),
    });

    if (loadGeneration !== this.remyLoadGeneration) {
      return;
    }

    this.remyIsLoading = false;
    if (!loadResult) {
      throw new Error(`Failed to load character model ${primaryCharacterId}`);
    }

    const runtimeState = prepareLoadedCharacterRuntimeState({
      loadResult,
      selectedCharacterId: selectedCharacter.id,
      secondaryCharacterId: secondaryCharacter?.id ?? null,
      storedDebugConfigs: this.remyCharacterDebugConfigs,
      testMode: this.testMode.enabled,
    });

    this.applyLoadedRemyRuntimeState(runtimeState);
    this.syncRemyDebugControlSurface();
    this.placeRemyOnTopLedge();
  }

  private loadRemyCharacter(): void {
    if (this.remyIsLoading) {
      return;
    }

    this.remyIsLoading = true;
    this.remySelectionSerial += 1;
    const selection = buildNextRemyCharacterSelection({
      selectionSeed: this.testMode.seed,
      selectionSerial: this.remySelectionSerial,
      characterRotationIndex: this.remyCharacterRotationIndex,
      lastAnimationIndex: this.remyLastAnimationIndex,
      shouldLoadSecondaryCharacter: this.shouldLoadSecondaryRemyCharacter(),
      characterAssets: REMY_CHARACTER_ASSETS,
      animationAssets: REMY_ANIMATION_ASSETS,
    });
    this.remyCharacterRotationIndex = selection.nextCharacterRotationIndex;
    this.remyLastAnimationIndex = selection.nextLastAnimationIndex;

    const selectedCharacter = selection.selectedCharacter;
    if (!selectedCharacter) {
      this.remyIsLoading = false;
      return;
    }

    const secondaryCharacter = selection.secondaryCharacter;
    const animationCandidates = selection.animationCandidates;
    const loadGeneration = this.remyLoadGeneration;

    void (async () => {
      try {
        const loadResult = await loadCharacterCoordinatorResult({
          selectedCharacter,
          secondaryCharacter,
          animationCandidates,
          getPreparationConfig: (characterId) => this.getRemyPreparationConfigForCharacter(characterId),
        });
        if (loadGeneration !== this.remyLoadGeneration) {
          return;
        }

        if (!loadResult) {
          this.remyIsLoading = false;
          return;
        }

        const runtimeState = prepareLoadedCharacterRuntimeState({
          loadResult,
          selectedCharacterId: selectedCharacter.id,
          secondaryCharacterId: secondaryCharacter?.id ?? null,
          storedDebugConfigs: this.remyCharacterDebugConfigs,
          testMode: this.testMode.enabled,
        });

        this.applyLoadedRemyRuntimeState(runtimeState);
        this.syncRemyDebugControlSurface();
        this.remyIsLoading = false;

        this.placeRemyOnTopLedge();
      } catch (error) {
        if (loadGeneration !== this.remyLoadGeneration) {
          return;
        }

        this.remyIsLoading = false;
        console.warn(`Failed to load character model ${selectedCharacter.id}.`, error);
      }
    })();
  }

  private placeRemyOnTopLedge(): void {
    if (!this.remyView) {
      this.refreshSpatialDebugSurface();
      return;
    }

    if (this.modelLabState.forceTopFallback) {
      this.remyAnchor = null;
      this.remySuppressedByTentacles = false;
      this.placeRemyAtTopFallback();
      return;
    }

    const hadAnchor = this.remyAnchor !== null;
    // The overhead camera is a read-only inspection lens. Re-evaluating screen
    // visibility against that temporary camera can clear an otherwise valid live
    // placement before its proof screenshot is captured, especially in portrait.
    const shouldKeepCurrentAnchor =
      this.remyAnchor !== null &&
      (this.modelLabState.overheadInspectionView || this.isRemyAnchorVisible(this.remyAnchor));
    if (hadAnchor && !shouldKeepCurrentAnchor) {
      this.remyAnchor = null;
      this.remySuppressedByTentacles = false;
      this.remyAppearanceRefreshPending = true;
      this.characterAnimationManager.release();
    }

    const anchor = this.remyAnchor
      ? this.findLedgeAnchorByLevelAndFace(this.remyAnchor.level, this.remyAnchor.faceNoiseSalt)
      : this.findTopLedgeAnchor();

    if (!anchor) {
      this.remyAnchor = null;
      this.remySuppressedByTentacles = false;
      if (this.remyRefreshPending) {
        this.remyRefreshPending = false;
        this.refreshRemyCharacterSelection();
        return;
      }

      const hasTopLedge = this.findTopLedgeAnchor(true) !== null;
      if (hasTopLedge) {
        this.characterAnimationManager.release();
        return;
      }

      this.placeRemyAtTopFallback();
      return;
    }

    if (this.remyAppearanceRefreshPending && !this.remyIsLoading) {
      this.refreshRemyCharacterSelection();
      return;
    }

    this.remyAnchor = {
      level: anchor.slab.level,
      faceNoiseSalt: anchor.faceNoiseSalt,
    };
    this.remySuppressedByTentacles = this.hasTentacleBurstOnFace(anchor.slab.level, anchor.faceNoiseSalt);

    if (this.remySuppressedByTentacles) {
      this.remyRefreshPending = true;
      this.characterAnimationManager.release();
      return;
    }

    if (this.remyRefreshPending) {
      this.remyRefreshPending = false;
      this.refreshRemyCharacterSelection();
      return;
    }

    const { slab, slabMesh, ledgeMesh } = anchor;
    const primaryPlacementTuning = this.getRemyPlacementConfigForCharacter(this.activeRemyCharacterId);
    const { context: placementContext, useDualCharacters } = resolveCharacterLedgePlacementFromMetadata({
      slabLevel: slab.level,
      slabPosition: { ...slab.position },
      slabHeight: slab.dimensions.height,
      ledgePosition: {
        x: ledgeMesh.position.x,
        y: ledgeMesh.position.y + (typeof ledgeMesh.userData.ledgeHeight === "number" ? ledgeMesh.userData.ledgeHeight / 2 : 0),
        z: ledgeMesh.position.z,
      },
      ledgeRotationY: ledgeMesh.rotation.y,
      ledgeMetadata: ledgeMesh.userData,
      edgePadding: REMY_DUAL_SPAWN_EDGE_PADDING,
      spreadRatio: REMY_DUAL_SPAWN_SPREAD_RATIO,
      minSpread: REMY_DUAL_SPAWN_MIN_SPREAD,
      placementTuning: primaryPlacementTuning,
      shouldUseDualCharacters: shouldSpawnDualRemyCharacters,
    });
    const primaryPlacementConfig = this.remyDebugConfig;
    const secondaryPlacementConfig = this.activeRemySecondaryCharacterId
      ? resolveStoredRemyDebugConfig({
          characterId: this.activeRemySecondaryCharacterId,
          storedConfigs: this.remyCharacterDebugConfigs,
          testMode: this.testMode.enabled,
        })
      : resolveStoredRemyDebugConfig({
          characterId: "timmy",
          storedConfigs: this.remyCharacterDebugConfigs,
          testMode: this.testMode.enabled,
        });

    attachCharacterViewsToResolvedPlacement({
      primaryView: this.remyView,
      secondaryView: this.remySecondaryView,
      parent: slabMesh,
      context: placementContext,
      useSecondary: useDualCharacters,
      primaryDebugConfig: primaryPlacementConfig,
      secondaryDebugConfig: secondaryPlacementConfig,
      primaryPlacementTuning,
      secondaryPlacementTuning: this.getRemyPlacementConfigForCharacter(this.activeRemySecondaryCharacterId),
    });

    this.refreshSpatialDebugSurface();
  }

  private syncRemyTentacleSuppression(): void {
    this.placeRemyOnTopLedge();
  }

  private isRemyAnchorVisible(anchor: RemyAnchor): boolean {
    const anchoredLedge = this.findLedgeAnchorByLevelAndFace(anchor.level, anchor.faceNoiseSalt);
    const visibleFaces = anchoredLedge ? this.getVisibleFaceDescriptors(anchoredLedge.slab) : [];

    return shouldKeepCurrentRemyAnchor({
      hasAnchor: true,
      hasLedge: anchoredLedge !== null,
      slabMeshAttached: anchoredLedge?.slabMesh.parent === this.stackGroup,
      slabNearScreen: anchoredLedge ? this.isSlabNearScreen(anchoredLedge.slab, 2) : false,
      anchorFaceVisible: visibleFaces.some((face) => face.noiseSalt === anchor.faceNoiseSalt),
    });
  }

  private hasTentacleBurstOnFace(level: number, faceNoiseSalt: number): boolean {
    return hasRecentTentacleBurstOnFace(
      this.collectTentacleBurstMarkers(),
      level,
      faceNoiseSalt,
      this.distractionState.elapsedSeconds,
      REMY_TENTACLE_SUPPRESSION_WINDOW_SECONDS,
    );
  }

  private collectTentacleBurstMarkers(): TentacleBurstMarker[] {
    return this.tentacleGroup.children.flatMap((burstRoot) => {
      const slabLevel = burstRoot.userData.slabLevel;
      const faceNoiseSalt = burstRoot.userData.faceNoiseSalt;
      const createdAtSeconds = burstRoot.userData.createdAtSeconds;
      if (
        typeof slabLevel !== "number" ||
        typeof faceNoiseSalt !== "number" ||
        typeof createdAtSeconds !== "number"
      ) {
        return [];
      }

      return [{ slabLevel, faceNoiseSalt, createdAtSeconds }];
    });
  }

  private getRemySpatialAnchorContext(role: "primary" | "secondary") {
    const placementTuning = this.getRemyPlacementConfigForCharacter(
      role === "primary" ? this.activeRemyCharacterId : this.activeRemySecondaryCharacterId,
    );

    if (this.modelLabState.forceTopFallback) {
      const topSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? null;
      if (!topSlab) {
        return null;
      }

      return createCharacterSpatialAnchorContext(
        resolveCharacterTopFallbackPlacement({
          slabLevel: topSlab.level,
          slabPosition: { ...topSlab.position },
          slabHeight: topSlab.dimensions.height,
          placementTuning,
        }).context,
      );
    }

    if (!this.remyAnchor) {
      return null;
    }

    const anchor = this.findLedgeAnchorByLevelAndFace(this.remyAnchor.level, this.remyAnchor.faceNoiseSalt);
    if (!anchor) {
      return null;
    }

    const { context: placementContext } = resolveCharacterLedgePlacementFromMetadata({
      slabLevel: anchor.slab.level,
      slabPosition: { ...anchor.slab.position },
      slabHeight: anchor.slab.dimensions.height,
      ledgePosition: {
        x: anchor.ledgeMesh.position.x,
        y: anchor.ledgeMesh.position.y + (typeof anchor.ledgeMesh.userData.ledgeHeight === "number" ? anchor.ledgeMesh.userData.ledgeHeight / 2 : 0),
        z: anchor.ledgeMesh.position.z,
      },
      ledgeRotationY: anchor.ledgeMesh.rotation.y,
      ledgeMetadata: anchor.ledgeMesh.userData,
      edgePadding: REMY_DUAL_SPAWN_EDGE_PADDING,
      spreadRatio: REMY_DUAL_SPAWN_SPREAD_RATIO,
      minSpread: REMY_DUAL_SPAWN_MIN_SPREAD,
      placementTuning,
      shouldUseDualCharacters: shouldSpawnDualRemyCharacters,
    });

    const secondaryLaneActive = Boolean(this.activeRemySecondaryCharacterId && this.remySecondaryView);
    return createCharacterSpatialAnchorContext(placementContext, role === "primary" ? 0 : 1, {
      useLaneOffset: role === "secondary" || secondaryLaneActive,
      usableWidth: typeof anchor.ledgeMesh.userData.usableWidth === "number" ? anchor.ledgeMesh.userData.usableWidth : null,
      widthRatio: typeof anchor.ledgeMesh.userData.widthRatio === "number" ? anchor.ledgeMesh.userData.widthRatio : null,
    });
  }


  private placeRemyAtTopFallback(): void {
    this.characterAnimationManager.release();
    if (!this.remyView) {
      this.refreshSpatialDebugSurface();
      return;
    }

    const topSlab = this.landedSlabs[this.landedSlabs.length - 1];
    if (!topSlab) {
      this.refreshSpatialDebugSurface();
      return;
    }

    const topSlabMesh = this.slabMeshes.get(topSlab.level);
    if (!topSlabMesh) {
      this.refreshSpatialDebugSurface();
      return;
    }

    const fallbackPlacementTuning = this.getRemyPlacementConfigForCharacter(this.activeRemyCharacterId);
    const { context: fallbackContext } = resolveCharacterTopFallbackPlacement({
      slabLevel: topSlab.level,
      slabPosition: { ...topSlab.position },
      slabHeight: topSlab.dimensions.height,
      placementTuning: fallbackPlacementTuning,
    });

    attachCharacterViewsToResolvedPlacement({
      primaryView: this.remyView,
      secondaryView: this.remySecondaryView,
      parent: topSlabMesh,
      context: fallbackContext,
      useSecondary: false,
      primaryDebugConfig: this.remyDebugConfig,
      secondaryDebugConfig: this.remyDebugConfig,
      primaryPlacementTuning: fallbackPlacementTuning,
      secondaryPlacementTuning: fallbackPlacementTuning,
    });
    this.refreshSpatialDebugSurface();
  }

  private isRemySpawnEligibleLedge(ledgeMesh: Mesh): boolean {
    if (typeof ledgeMesh.userData.remySpawnEligible === "boolean") {
      return ledgeMesh.userData.remySpawnEligible;
    }

    return true;
  }

  private findTopLedgeAnchor(includeIneligible = false): LedgeAnchor | null {
    const slab = this.landedSlabs[this.landedSlabs.length - 1];
    if (!slab) {
      return null;
    }

    return this.findLedgeAnchorByLevelAndFace(slab.level, null, includeIneligible);
  }

  private findLedgeAnchorByLevelAndFace(
    level: number,
    faceNoiseSalt: number | null,
    includeIneligible = false,
  ): LedgeAnchor | null {
    const slab = this.landedSlabs.find((candidate) => candidate.level === level);
    if (!slab) {
      return null;
    }

    const slabMesh = this.slabMeshes.get(slab.level);
    if (!slabMesh) {
      return null;
    }

    const ledgeMesh = slabMesh.children.find(
      (child): child is Mesh =>
        child instanceof Mesh &&
        child.userData.isLedge === true &&
        typeof child.userData.faceNoiseSalt === "number" &&
        (faceNoiseSalt !== null
          ? child.userData.faceNoiseSalt === faceNoiseSalt
          : includeIneligible || this.isRemySpawnEligibleLedge(child)),
    );
    if (!ledgeMesh) {
      return null;
    }

    return {
      slab,
      slabMesh,
      ledgeMesh,
      faceNoiseSalt: ledgeMesh.userData.faceNoiseSalt,
    };
  }

  private removeAllCharacterRoots(): void {
    const roots: Object3D[] = [];
    [this.stackGroup, this.archivedGroup].forEach((group) => {
      group.traverse((node) => {
        if (node.name.startsWith("remy-character-")) {
          roots.push(node);
        }
      });
    });

    roots.forEach((root) => root.parent?.remove(root));
  }

  private detachRemyCharacter(): void {
    this.remyView?.detach();
    this.remySecondaryView?.detach();
    this.removeAllCharacterRoots();
  }

  private triggerImpactPulse(durationSeconds: number): void {
    this.impactPulseRemaining = Math.max(this.impactPulseRemaining, durationSeconds);
    this.shell.style.setProperty("--impact-alpha", "0.5");
  }

  private triggerPlacementShake(): void {
    this.placementShakeRemaining = Math.max(this.placementShakeRemaining, PLACEMENT_SHAKE_DURATION_SECONDS);
  }

  private updateImpactPulse(deltaSeconds: number): void {
    if (this.impactPulseRemaining <= 0) {
      return;
    }

    this.impactPulseRemaining = Math.max(0, this.impactPulseRemaining - deltaSeconds);
    const alpha = Math.min(0.5, this.impactPulseRemaining * 2.2);
    this.shell.style.setProperty("--impact-alpha", alpha.toFixed(3));
  }

  private updateCollapseSequence(deltaSeconds: number): void {
    if (!this.collapseSequence) {
      this.collapseProgress = 0;
      this.collapseCameraPullback = 0;
      this.shell.style.setProperty("--collapse-alpha", "0");
      return;
    }

    this.collapseSequence = advanceCollapseSequence(this.collapseSequence, deltaSeconds);
    const frame = sampleCollapseFrame(this.collapseSequence);
    this.collapseProgress = frame.progress;
    this.collapseCameraPullback = frame.cameraPullback;
    this.stackGroup.rotation.set(frame.stackTiltX, 0, frame.stackTiltZ);
    this.archivedGroup.rotation.set(frame.stackTiltX, 0, frame.stackTiltZ);
    this.stackGroup.position.y = -frame.stackDropY;
    this.archivedGroup.position.y = -frame.stackDropY;
    this.shell.style.setProperty("--collapse-alpha", (0.12 + frame.progress * 0.35).toFixed(3));
  }

  private updateCamera(deltaSeconds: number): void {
    if (this.applyOverheadInspectionCamera()) {
      return;
    }

    this.camera.up.set(0, 1, 0);

    const topLandedSlab = this.landedSlabs[this.landedSlabs.length - 1] ?? this.activeSlab;
    const collapseFrame = this.collapseSequence ? sampleCollapseFrame(this.collapseSequence) : null;
    const builtFloors = Math.max(0, this.landedSlabs.length - this.startingStackLevels);
    const startupLiftFactor = Math.max(0, 1 - builtFloors / STARTUP_CAMERA_LIFT_FADE_FLOORS);
    const startupLift = STARTUP_CAMERA_LIFT * startupLiftFactor;
    const focusY =
      (topLandedSlab?.position.y ?? 0) +
      this.debugConfig.cameraFramingOffset +
      this.debugConfig.cameraYOffset +
      startupLift +
      STACK_LOOK_AHEAD_Y -
      (collapseFrame?.cameraDrop ?? 0);
    const targetY = focusY + this.debugConfig.cameraHeight;
    const targetZ =
      resolveResponsiveCameraDistance(this.debugConfig.cameraDistance, this.camera.aspect) +
      (collapseFrame?.cameraPullback ?? 0) +
      this.milestoneZoom;

    const safeDeltaSeconds = Math.max(0, Math.min(0.1, deltaSeconds));
    const fpsAdjustedLerp =
      safeDeltaSeconds > 0
        ? 1 - Math.pow(1 - this.debugConfig.cameraLerp, safeDeltaSeconds * 60)
        : this.debugConfig.cameraLerp;

    this.cameraTargetPosition.set(CAMERA_X, targetY, targetZ);
    this.camera.position.lerp(this.cameraTargetPosition, fpsAdjustedLerp);

    const distractionSnapshot = this.getEffectiveDistractionSnapshot();
    const tremorStrength = distractionSnapshot.active.tremor ? distractionSnapshot.signals.tremor : 0;
    const tremorShake = sampleTremorCameraShake(
      this.distractionState.elapsedSeconds,
      tremorStrength,
      this.debugConfig.tremorShakeAmount,
    );
    this.camera.position.x += tremorShake.x;
    this.camera.position.y += tremorShake.y;

    if (this.gorillaSlamRemaining > 0) {
      const slamStrength = this.gorillaSlamRemaining / GORILLA_SLAM_DURATION_SECONDS;
      const slamPhase = this.simulationElapsedSeconds * 40;
      this.camera.position.x += Math.sin(slamPhase) * 0.045 * slamStrength;
      this.camera.position.y -= 0.06 * slamStrength;
    }

    if (this.placementShakeRemaining > 0 && this.debugConfig.placementShakeAmount > 0) {
      this.placementShakeRemaining = Math.max(0, this.placementShakeRemaining - safeDeltaSeconds);
      const placementShake = samplePlacementCameraShake(
        this.simulationElapsedSeconds,
        this.placementShakeRemaining,
        PLACEMENT_SHAKE_DURATION_SECONDS,
        this.debugConfig.placementShakeAmount,
      );
      this.camera.position.x += placementShake.x;
      this.camera.position.y += placementShake.y;
      this.camera.position.z += placementShake.z;
    }

    if (this.cameraKick > 0) {
      // Downward punch on impact, sharper than the placement shake.
      this.camera.position.y -= this.cameraKick * 0.35;
      this.camera.position.z -= this.cameraKick * 0.2;
    }

    if (this.integrityTelemetry.tier === "precarious") {
      const wobblePhase = this.simulationElapsedSeconds * 14;
      this.camera.position.x += Math.sin(wobblePhase) * this.integrityTelemetry.wobbleStrength;
      this.camera.position.z += Math.cos(wobblePhase * 0.85) * this.integrityTelemetry.wobbleStrength * 0.4;
    }

    const lookAtTargetY = Math.max(1.2, focusY);
    const lookAtLerp = Math.min(1, fpsAdjustedLerp * 1.25);
    const characterWorldX =
      this.remyView && this.remyAnchor && !this.remySuppressedByTentacles
        ? this.remyView.sceneNodes.placementNode.getWorldPosition(this.cameraCharacterWorldPosition).x
        : null;
    const lookAtTargetX = resolveCharacterFramingLookAtX(characterWorldX, this.camera.aspect);
    this.cameraLookAtX += (lookAtTargetX - this.cameraLookAtX) * lookAtLerp;
    this.cameraLookAtY += (lookAtTargetY - this.cameraLookAtY) * lookAtLerp;
    this.camera.lookAt(this.cameraLookAtX, this.cameraLookAtY, 0);
  }

  private applyOverheadInspectionCamera(): boolean {
    if (!this.modelLabState.enabled || !this.modelLabState.overheadInspectionView) {
      return false;
    }

    const primaryCharacter = this.getCharacterSpatialSnapshot("primary");
    const anchor = primaryCharacter?.anchor;
    const ledgeTarget = anchor?.ledgePosition && anchor.slabPosition
      ? {
          x: anchor.ledgePosition.x + anchor.slabPosition.x,
          y: anchor.ledgePosition.y + anchor.slabPosition.y,
          z: anchor.ledgePosition.z + anchor.slabPosition.z,
        }
      : null;
    const characterTarget = primaryCharacter?.bounds.center ?? primaryCharacter?.worldPosition ?? null;
    const target = ledgeTarget ?? characterTarget ?? { x: 0, y: 0, z: 0 };
    const height = Math.max(12, (anchor?.usableWidth ?? 4) * 1.75, (anchor?.ledgeDepth ?? 1.8) * 5);

    this.camera.up.set(0, 0, -1);
    this.camera.position.set(target.x, target.y + height, target.z);
    this.camera.lookAt(target.x, target.y, target.z);
    return true;
  }

  private updateMetrics(): void {
    // Read layout once here, not per frame: the frame writes styles first, so each read forced a layout.
    this.viewWidth = this.container.clientWidth || window.innerWidth;
    this.viewHeight = this.container.clientHeight || window.innerHeight;
    const width = this.viewWidth;
    const height = this.viewHeight;
    this.camera.aspect = width / height;
    this.camera.fov = resolveResponsiveCameraFov(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer?.setSize(width, height, false);

    const horizontalScale = Math.max(1, this.camera.aspect) * 1.35;
    this.starFieldSmall.scale.x = horizontalScale;
    this.starFieldMedium.scale.x = horizontalScale;
    this.starFieldLarge.scale.x = horizontalScale;
  }

  private syncArchivedRepresentation(): void {
    const topLevel = this.landedSlabs.length > 0 ? this.landedSlabs[this.landedSlabs.length - 1]!.level : 0;
    const scalars = getQualityScalars(this.activeQualityPreset);
    const keepRecentLevels = Math.max(1, Math.round(this.debugConfig.archivalKeepRecentLevels * scalars.keepRecentMultiplier));
    const archivableLevels = collectArchivableLevels(
      this.landedSlabs.map((slab) => slab.level),
      topLevel,
      keepRecentLevels,
    );
    this.archivedLevelSet = new Set<number>(archivableLevels);

    this.landedSlabs.forEach((slab) => {
      const mesh = this.slabMeshes.get(slab.level);
      if (!mesh) {
        return;
      }

      if (this.archivedLevelSet.has(slab.level)) {
        if (mesh.parent === this.stackGroup) {
          this.stackGroup.remove(mesh);
        }
      } else if (mesh.parent !== this.stackGroup) {
        this.stackGroup.add(mesh);
      }
    });

    this.rebuildArchivedChunks();
  }

  private rebuildArchivedChunks(): void {
    this.clearGroup(this.archivedGroup, true);
    this.archivedChunkCount = 0;

    if (this.archivedLevelSet.size === 0) {
      return;
    }

    const scalars = getQualityScalars(this.activeQualityPreset);
    const chunkSize = Math.max(2, Math.round(this.debugConfig.archivalChunkSize * scalars.chunkSizeMultiplier));

    const chunkMap = new Map<number, SlabData[]>();
    this.landedSlabs.forEach((slab) => {
      if (!this.archivedLevelSet.has(slab.level)) {
        return;
      }

      const chunkIndex = Math.floor(slab.level / chunkSize);
      const chunk = chunkMap.get(chunkIndex) ?? [];
      chunk.push(slab);
      chunkMap.set(chunkIndex, chunk);
    });

    chunkMap.forEach((chunkSlabs) => {
      if (chunkSlabs.length === 0) {
        return;
      }

      let minX = Number.POSITIVE_INFINITY;
      let minY = Number.POSITIVE_INFINITY;
      let minZ = Number.POSITIVE_INFINITY;
      let maxX = Number.NEGATIVE_INFINITY;
      let maxY = Number.NEGATIVE_INFINITY;
      let maxZ = Number.NEGATIVE_INFINITY;

      chunkSlabs.forEach((slab) => {
        minX = Math.min(minX, slab.position.x - slab.dimensions.width / 2);
        maxX = Math.max(maxX, slab.position.x + slab.dimensions.width / 2);
        minY = Math.min(minY, slab.position.y - slab.dimensions.height / 2);
        maxY = Math.max(maxY, slab.position.y + slab.dimensions.height / 2);
        minZ = Math.min(minZ, slab.position.z - slab.dimensions.depth / 2);
        maxZ = Math.max(maxZ, slab.position.z + slab.dimensions.depth / 2);
      });

      const width = Math.max(0.2, maxX - minX);
      const height = Math.max(0.2, maxY - minY);
      const depth = Math.max(0.2, maxZ - minZ);
      const geometry = new BoxGeometry(width, height, depth);
      const material = new MeshStandardMaterial({
        color: new Color("#7b5a39"),
        emissive: new Color("#15100a"),
        metalness: 0.02,
        roughness: 0.96,
      });
      const mesh = new Mesh(geometry, material);
      mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
      this.archivedGroup.add(mesh);
      this.archivedChunkCount += 1;
    });
  }

  private getPerformanceSnapshot(): PerformanceSnapshot {
    return {
      qualityPreset: this.activeQualityPreset,
      requestedPreset: toQualityPreset(this.debugConfig.performanceQualityPreset),
      autoQualityEnabled: this.debugConfig.performanceAutoQualityEnabled,
      frameTimeMs: this.frameTimeMs,
      averageFrameTimeMs: this.averageFrameTimeMs,
      frameBudgetMs: this.debugConfig.performanceFrameBudgetMs,
      activeObjects:
        this.stackGroup.children.length +
        this.archivedGroup.children.length +
        this.debrisGroup.children.length +
        this.collapseVoxelGroup.children.length,
      visibleSlabs: this.stackGroup.children.length,
      archivedSlabs: this.archivedLevelSet.size,
      archivedChunks: this.archivedChunkCount,
      debrisActive: this.debrisPieces.length,
      debrisPooled: this.debrisPool.length,
      distractionLod: { ...this.distractionLod },
    };
  }

  private applyDebugConfig(config: Partial<DebugConfig>): void {
    const previousConfig = this.debugConfig;
    this.debugConfig = clampDebugConfig({
      ...this.debugConfig,
      ...config,
    });
    this.gridHelper.visible = this.debugConfig.gridVisible;
    this.feedbackManager.updateConfig({
      audioEnabled: this.debugConfig.feedbackAudioEnabled,
      hapticsEnabled: this.debugConfig.feedbackHapticsEnabled,
    });

    if (previousConfig.comboTarget !== this.debugConfig.comboTarget) {
      this.combo = {
        ...this.combo,
        target: this.debugConfig.comboTarget,
        rewardReady: this.combo.current >= this.debugConfig.comboTarget,
      };
      // Count only the milestones the current streak has passed at the new target, so the next one still pays.
      this.recovery = {
        ...this.recovery,
        streakRewards: Math.min(this.recovery.streakRewards, Math.floor(this.combo.current / this.combo.target)),
      };
    }

    const integrityConfigChanged =
      previousConfig.integrityPrecariousThreshold !== this.debugConfig.integrityPrecariousThreshold ||
      previousConfig.integrityUnstableThreshold !== this.debugConfig.integrityUnstableThreshold ||
      previousConfig.integrityWobbleStrength !== this.debugConfig.integrityWobbleStrength;

    if (integrityConfigChanged) {
      this.refreshIntegrityTelemetry();
    }

    this.distractionState = updateDistractionState(
      this.distractionState,
      0,
      this.landedSlabs.length - 1,
      this.debugConfig,
    );
    this.updateDistractionActors(0);

    if (!this.debugConfig.performanceAutoQualityEnabled) {
      this.activeQualityPreset = toQualityPreset(this.debugConfig.performanceQualityPreset);
    }

    this.debugPanel.querySelectorAll<HTMLInputElement>("[data-debug-key]").forEach((input) => {
      const key = input.dataset.debugKey as keyof DebugConfig | undefined;
      if (!key) {
        return;
      }

      if (input.type === "checkbox") {
        const toggleKey = key as DebugToggleKey;
        input.checked = this.debugConfig[toggleKey];
      } else {
        input.value = String(this.debugConfig[key] as number);
      }
    });

    const dimensionsChanged =
      previousConfig.baseWidth !== this.debugConfig.baseWidth ||
      previousConfig.baseDepth !== this.debugConfig.baseDepth ||
      previousConfig.slabHeight !== this.debugConfig.slabHeight;

    const prebuiltLevelsChanged = previousConfig.prebuiltLevels !== this.debugConfig.prebuiltLevels;

    const performanceStructureChanged =
      previousConfig.performanceQualityPreset !== this.debugConfig.performanceQualityPreset ||
      previousConfig.archivalKeepRecentLevels !== this.debugConfig.archivalKeepRecentLevels ||
      previousConfig.archivalChunkSize !== this.debugConfig.archivalChunkSize;

    if (dimensionsChanged || prebuiltLevelsChanged) {
      const wasPlaying = this.gameState === "playing";
      this.resetWorld();

      if (wasPlaying) {
        this.gameState = "playing";
        this.spawnNextActive();
        this.statusMessage = "Debug dimensions updated.";
      } else {
        this.gameState = "idle";
        this.statusMessage = "Adjust the starting stack or timing window, then start a new run.";
      }

      return;
    }

    if (performanceStructureChanged) {
      this.syncArchivedRepresentation();
    }
  }

  /** Game-over card body: initials entry, the score table, or the one-line prompt. Rebuilt only when it changes. */
  private renderArcadePanel(): void {
    let html = "";
    const now = this.arcadeNow();
    const scoreRows = (highlight: HighScore | null) =>
      this.highScoreTable.length === 0
        ? `<li class="arcade-scores__empty">No scores yet</li>`
        : this.highScoreTable
            .map((entry, index) =>
              `<li${entry === highlight ? ' class="arcade-scores__new"' : ""}><span>${index + 1}</span><span>${entry.initials}</span><strong>${entry.score}</strong></li>`)
            .join("");
    if (this.gameState !== "game_over") {
      // Nothing to show while playing or on the debug title card.
    } else if (this.initials) {
      const entry = this.initials;
      const letters = [...entry.text]
        .map((letter, index) => {
          const state = index < entry.index ? "locked" : index === entry.index ? "current" : "";
          const fill = index < entry.index ? 1 : index === entry.index ? entry.progress(now) : 0;
          return `<span class="arcade-initial ${state}">${letter}<i style="transform:scaleX(${fill.toFixed(3)})"></i></span>`;
        })
        .join("");
      html = `<p class="arcade-panel__score">${Math.max(0, this.tallyShown)}</p>`
        + `<div class="arcade-initials" data-testid="initials" aria-label="Initials ${entry.text}">${letters}</div>`
        + `<p class="arcade-panel__hint">Tap: next letter · Hold ${LOCK_SECONDS} s: lock<br>Saves as shown after ${INITIALS_IDLE_SECONDS} s</p>`;
    } else if (this.attract.page === "scores") {
      html = `<ol class="arcade-scores" data-testid="high-scores">${scoreRows(null)}</ol>`;
    } else if (this.attract.page === "how") {
      html = `<p class="arcade-panel__hint">Tap to drop the slab.<br>Overhangs are sliced off.<br>Line up perfectly to grow back.</p>`;
    } else if (this.attract.page === "title") {
      html = `<p class="arcade-panel__prompt">Tap to play</p>`;
    } else {
      const latest = this.highScoreTable.find((entry) => entry.score === this.score) ?? null;
      html = `<p class="arcade-panel__score" data-testid="final-score">${Math.max(0, this.tallyShown)}</p>`
        + (this.highScoreTable.length > 0 ? `<ol class="arcade-scores arcade-scores--compact" data-testid="high-scores">${scoreRows(latest)}</ol>` : "")
        + `<p class="arcade-panel__prompt">Tap to play again</p>`;
    }
    if (this.arcadePanelHtml !== html) {
      this.arcadePanelHtml = html;
      this.arcadePanel.innerHTML = html;
    }
  }

  private renderHud(): void {
    const overlay = this.hud.querySelector<HTMLElement>(".overlay");
    // During the game over the score counts up to its final value.
    const shownScore = this.gameOverElapsed !== null ? Math.max(0, this.tallyShown) : this.score;
    this.scoreValue.textContent = String(shownScore);
    this.hiScoreValue.textContent = String(hiScore(this.highScoreTable, shownScore));
    this.heightValue.textContent = `${Math.max(0, this.landedSlabs.length - this.startingStackLevels)} floors`;
    this.comboValue.textContent = `${comboProgress(this.combo.current, this.combo.target)}/${this.combo.target}`;
    this.messageValue.textContent = this.statusMessage;
    const perf = this.getPerformanceSnapshot();
    this.perfValue.textContent = `${perf.qualityPreset.toUpperCase()} ${perf.averageFrameTimeMs.toFixed(1)}ms avg · objs ${perf.activeObjects} · slabs ${perf.visibleSlabs}/${perf.archivedSlabs}a · debris ${perf.debrisActive}/${perf.debrisPooled}p`;

    if (this.gameState === "playing") {
      this.overlayTitle.textContent = "Tower Live";
      this.overlayBody.textContent =
        "Stop each moving slab before it misses. Perfect placements preserve the footprint; partial overlaps trim it permanently.";
      this.primaryButton.textContent = "Return To Title";
      this.primaryButton.style.display = "none";
      overlay?.classList.add("overlay--hidden");
    } else if (this.gameState === "game_over") {
      const page = this.initials ? "initials" : this.attract.page ?? "over";
      this.overlayTitle.textContent = {
        initials: "New High Score",
        over: "Tower Fell",
        title: "Tower Stacker",
        scores: "High Scores",
        how: "How To Play",
      }[page];
      this.overlayBody.textContent =
        "A hard miss triggers the collapse sequence. Press space/enter, click, or tap to immediately start a fresh run.";
      this.primaryButton.style.display = "none";
      overlay?.classList.remove("overlay--hidden");
      overlay?.setAttribute("data-page", page);
    } else {
      this.overlayTitle.textContent = "Tower Stacker";
      this.overlayBody.textContent =
        "Playable milestone: alternating X/Z movement, permanent trimming, collapse fail sequence, and runtime performance archival/LOD tuning are active.";
      this.primaryButton.textContent = "Start Run";
      this.primaryButton.style.display = "none";
      overlay?.classList.remove("overlay--hidden");
    }

    this.renderArcadePanel();

    this.rendererStatus.textContent = this.renderer
      ? "Renderer: WebGL active."
      : "Renderer: fallback mode active because WebGL is unavailable in this browser.";

    this.debugPanel.querySelectorAll<HTMLElement>("[data-debug-value]").forEach((node) => {
      const key = node.dataset.debugValue as DebugNumberKey | undefined;
      if (!key) {
        return;
      }

      const integerKeys: DebugNumberKey[] = [
        "prebuiltLevels",
        "comboTarget",
        "recoverySlowdownPlacements",
        "performanceQualityPreset",
        "archivalKeepRecentLevels",
        "archivalChunkSize",
        "lodNearDistance",
        "lodFarDistance",
        "maxActiveDebris",
        "debrisPoolLimit",
        "distractionBatStartLevel",
        "distractionCloudCount",
        "distractionFireworksStartLevel",
        "distractionFireworksShellSpeedMin",
        "distractionFireworksShellSpeedMax",
        "distractionFireworksShellTrailTicksMin",
        "distractionFireworksShellTrailTicksMax",
        "distractionFireworksMaxActiveParticles",
        "distractionFireworksPrimaryParticleCount",
        "distractionFireworksSecondaryParticleCount",
        "dayNightCycleBlocks",
      ];

      node.textContent = integerKeys.includes(key)
        ? String(this.debugConfig[key])
        : `${this.debugConfig[key].toFixed(2)}`;
    });

    this.updateBlockMotionButtonLabel();
  }

  private setActiveOffset(offset: number): boolean {
    if (!this.activeSlab || !this.activeMesh) {
      return false;
    }

    if (this.activeSlab.axis === "x") {
      this.activeSlab.position.x = offset;
      this.activeMesh.position.x = offset;
    } else {
      this.activeSlab.position.z = offset;
      this.activeMesh.position.z = offset;
    }

    if (this.oscillation) {
      this.oscillation.offset = offset;
    }

    return true;
  }

  private applyPlacementDebugMaterials(): void {
    const ledgeMaterial = new MeshStandardMaterial({
      color: new Color("#00ff66"),
      emissive: new Color("#005522"),
      emissiveIntensity: 0.45,
      roughness: 0.65,
      metalness: 0.02,
    });
    const slabMaterial = new MeshStandardMaterial({
      color: new Color("#f2f2f2"),
      emissive: new Color("#222222"),
      emissiveIntensity: 0.12,
      roughness: 0.88,
      metalness: 0.02,
      map: null,
    });
    const characterMaterial = new MeshStandardMaterial({
      color: new Color("#ff2d2d"),
      emissive: new Color("#550000"),
      emissiveIntensity: 0.3,
      roughness: 0.7,
      metalness: 0.02,
    });

    const ledges: Mesh[] = [];
    this.stackGroup.traverse((node) => {
      if (node instanceof Mesh && node.userData.isLedge === true) {
        ledges.push(node);
      }
    });
    const anchoredLedge = this.remyAnchor
      ? this.findLedgeAnchorByLevelAndFace(this.remyAnchor.level, this.remyAnchor.faceNoiseSalt)?.ledgeMesh ?? null
      : null;
    const worldPosition = new Vector3();
    const topmostLedge = anchoredLedge ?? ledges.reduce<Mesh | null>((topmost, ledge) => {
      if (!topmost) {
        return ledge;
      }
      ledge.getWorldPosition(worldPosition);
      const ledgeY = worldPosition.y;
      topmost.getWorldPosition(worldPosition);
      return ledgeY > worldPosition.y ? ledge : topmost;
    }, null);

    this.stackGroup.traverse((node) => {
      if (!(node instanceof Mesh)) {
        return;
      }

      node.material = node === topmostLedge ? ledgeMaterial : slabMaterial;
    });

    this.activeMesh?.traverse((node) => {
      if (node instanceof Mesh) {
        node.material = slabMaterial;
      }
    });

    [this.remyView, this.remySecondaryView].forEach((view) => {
      view?.sceneNodes.characterRoot.traverse((node) => {
        if (node instanceof Mesh) {
          node.material = characterMaterial;
        }
      });
    });

    this.renderer?.render(this.scene, this.camera);
  }

  private createTestApi(): TestApi {
    return {
      startGame: () => this.startGame(),
      stopActiveSlab: () => this.stopActiveSlab(),
      restartGame: () => this.startGame(),
      returnToTitle: () => this.returnToTitle(),
      applyDebugConfig: (config) => {
        this.applyDebugConfig(config);
        this.renderHud();
      },
      applyRemyDebugConfig: (config) => {
        this.applyRemyDebugConfig(config);
      },
      applyModelLabState: (state) => {
        this.applyModelLabState(state);
      },
      stepSimulation: (steps = 1) => {
        const clampedSteps = Math.max(1, Math.floor(steps));
        for (let index = 0; index < clampedSteps; index += 1) {
          this.runSimulationStep(this.testMode.fixedStepSeconds);
        }
        this.renderer?.render(this.scene, this.camera);
      },
      setPaused: (paused) => {
        this.simulationPaused = paused;
        this.renderHud();
      },
      setActiveOffset: (offset) => this.setActiveOffset(offset),
      placeAtOffset: (offset) => {
        if (!this.setActiveOffset(offset)) {
          return null;
        }

        this.stopActiveSlab();
        return this.lastPlacementOutcome;
      },
      applyPlacementDebugMaterials: () => this.applyPlacementDebugMaterials(),
      loadCharacterPair: async (primaryCharacterId, secondaryCharacterId = null) => {
        this.settleJuiceTransforms();
        await this.loadRemyCharactersForTest(primaryCharacterId, secondaryCharacterId);
      },
      autoPlayUntilCharacter: async (options = {}) => {
        const maxPlacements = Math.max(1, Math.floor(options.maxPlacements ?? 32));
        const stepsPerPlacement = Math.max(1, Math.floor(options.stepsPerPlacement ?? 12));
        const placementOffset = options.placementOffset ?? 0;

        this.applyDebugConfig({ distractionsEnabled: false });
        this.applyModelLabState({ showSpatialHelpers: true, forceTopFallback: false });
        this.simulationPaused = false;

        for (let placementIndex = 0; placementIndex < maxPlacements; placementIndex += 1) {
          const currentSnapshot = this.getCharacterSpatialSnapshot("primary");
          if (currentSnapshot?.anchor?.relationToLedge) {
            // Measure the placement at rest, not mid-squash or mid-hop.
            this.settleJuiceTransforms();
            this.simulationPaused = true;
            this.renderHud();
            this.renderer?.render(this.scene, this.camera);
            return this.getPublicState();
          }

          this.setActiveOffset(placementOffset);
          this.stopActiveSlab();
          for (let stepIndex = 0; stepIndex < stepsPerPlacement; stepIndex += 1) {
            this.runSimulationStep(this.testMode.fixedStepSeconds);
          }
          this.renderer?.render(this.scene, this.camera);

          await new Promise((resolve) => window.setTimeout(resolve, 25));
        }

        this.simulationPaused = true;
        this.renderHud();
        this.renderer?.render(this.scene, this.camera);
        return this.getPublicState();
      },
      getState: () => this.getPublicState(),
      getSlabTransforms: () => this.landedSlabs.map((slab) => {
        const mesh = this.slabMeshes.get(slab.level);
        return { level: slab.level, scaleY: mesh?.scale.y ?? 1, y: mesh?.position.y ?? slab.position.y, expectedY: slab.position.y };
      }),
      forceReactions: () => {
        this.dancerReaction = { kind: "cheer", elapsed: 0 };
        this.yetiReaction = { kind: "cheer", elapsed: 0 };
      },
      triggerDistraction: (channel) => this.triggerDebugDistraction(channel),
      getRenderStats: () => ({
        calls: this.renderer?.info.render.calls ?? 0,
        triangles: this.renderer?.info.render.triangles ?? 0,
        textures: this.renderer?.info.memory.textures ?? 0,
        geometries: this.renderer?.info.memory.geometries ?? 0,
        domNodes: this.shell.getElementsByTagName("*").length,
        fireworksParticles: this.fireworksState?.snapshot.activeParticles ?? 0,
        weather: this.weather.weather,
      }),
      getReactionScales: () => [
        this.gorillaModel?.scale.y,
        ...[this.remyView, this.remySecondaryView].map((view) => view?.sceneNodes.characterRoot.scale.y),
      ].filter((value): value is number => value !== undefined),
    };
  }

  private getActiveScreenBounds(): PublicGameState["activeScreenBounds"] {
    const slab = this.activeSlab;
    if (!slab) {
      return null;
    }
    this.camera.updateMatrixWorld();
    const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    const { width, height, depth } = slab.dimensions;
    for (const corner of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const projected = new Vector3(
        slab.position.x + (corner & 1 ? width : -width) / 2,
        slab.position.y + (corner & 2 ? height : -height) / 2,
        slab.position.z + (corner & 4 ? depth : -depth) / 2,
      ).project(this.camera);
      bounds.minX = Math.min(bounds.minX, projected.x);
      bounds.maxX = Math.max(bounds.maxX, projected.x);
      bounds.minY = Math.min(bounds.minY, projected.y);
      bounds.maxY = Math.max(bounds.maxY, projected.y);
    }
    return bounds;
  }

  private getPublicState(): PublicGameState {
    const feedback = this.feedbackManager.getSnapshot();
    const distractionSnapshot = this.getEffectiveDistractionSnapshot();
    const spatialDebug = this.getSpatialDebugState();

    return {
      gameState: this.gameState,
      score: this.score,
      arcade: {
        hiScore: hiScore(this.highScoreTable, this.score),
        highScores: this.highScoreTable.map((entry) => ({ ...entry })),
        initials: this.initials ? { text: this.initials.text, index: this.initials.index } : null,
        attractPage: this.attract.page,
      },
      height: Math.max(0, this.landedSlabs.length - this.startingStackLevels),
      level: this.landedSlabs.length - 1,
      activeAxis: this.activeSlab?.axis ?? null,
      activePosition: this.activeSlab
        ? {
            x: this.activeSlab.position.x,
            y: this.activeSlab.position.y,
            z: this.activeSlab.position.z,
          }
        : null,
      activeScreenBounds: this.getActiveScreenBounds(),
      lastPlacementOutcome: this.lastPlacementOutcome,
      topDimensions: this.landedSlabs.length > 0 ? { ...this.landedSlabs[this.landedSlabs.length - 1]!.dimensions } : null,
      combo: {
        current: this.combo.current,
        best: this.combo.best,
        target: this.combo.target,
        rewardReady: this.combo.rewardReady,
      },
      recovery: {
        rewardsEarned: this.recovery.rewardsEarned,
        slowdownPlacementsRemaining: this.recovery.slowdownPlacementsRemaining,
        speedMultiplier: getRecoverySpeedMultiplier(this.recovery, this.debugConfig.recoverySlowdownFactor),
      },
      feedback,
      juice: {
        particles: this.juice.activeParticles,
        stamps: this.juice.counts.stamps,
        rings: this.juice.counts.rings,
        lastStamp: this.juice.lastStamp,
        hitStop: this.hitStopRemaining,
        slamming: this.slam !== null,
        swaying: this.towerSway !== null,
        weather: this.weather.weather,
        edgeFlashes: this.juice.counts.edgeFlashes,
        gameOverElapsed: this.gameOverElapsed,
        tallyShown: this.tallyShown,
      },
      distractions: {
        enabled: distractionSnapshot.enabled,
        level: distractionSnapshot.level,
        active: { ...distractionSnapshot.active },
        signals: { ...distractionSnapshot.signals },
        yeti: this.getYetiTelemetry(),
        visuals: {
          gorillaOpacity: Number(this.gorillaActor.dataset.visualOpacity ?? this.gorillaActor.style.opacity ?? 0),
          ufoOpacity: Number(this.ufoActor.style.opacity || 0),
          batOpacity: Number(this.batActor.style.opacity || 0),
          cloudOpacity: Number(this.cloudLayer.style.opacity || 0),
          contrastOpacity: Number(this.shell.style.getPropertyValue("--contrast-alpha") || 0),
          tremorStrength: distractionSnapshot.active.tremor ? distractionSnapshot.signals.tremor : 0,
          fireworksOpacity: Number(this.fireworksActor.style.opacity || 0),
        },
        clouds: (this.cloudState?.clouds ?? []).map((cloud) => ({
          id: cloud.id,
          x: cloud.x,
          y: cloud.y,
          z: cloud.z,
          lane: cloud.lane,
          recycleCount: cloud.recycleCount,
        })),
        fireworks: {
          tick: this.fireworksState?.snapshot.tick ?? 0,
          elapsedSeconds: this.fireworksState?.snapshot.elapsedSeconds ?? 0,
          activeShells: this.fireworksState?.snapshot.activeShells ?? 0,
          activeParticles: this.fireworksState?.snapshot.activeParticles ?? 0,
          launches: this.fireworksState?.snapshot.launches ?? 0,
          primaryBursts: this.fireworksState?.snapshot.primaryBursts ?? 0,
          secondaryBursts: this.fireworksState?.snapshot.secondaryBursts ?? 0,
          cleanupEvents: this.fireworksState?.telemetry.cleanupEvents.length ?? 0,
          droppedSecondary: this.fireworksState?.telemetry.droppedSecondary ?? 0,
          droppedPrimary: this.fireworksState?.telemetry.droppedPrimary ?? 0,
          maxActiveParticles: this.debugConfig.distractionFireworksMaxActiveParticles,
        },
      },
      integrity: {
        tier: this.integrityTelemetry.tier,
        normalizedOffset: this.integrityTelemetry.normalizedOffset,
        wobbleStrength: this.integrityTelemetry.wobbleStrength,
        centerOfMass: { ...this.integrityTelemetry.centerOfMass },
        topCenter: { ...this.integrityTelemetry.topCenter },
        offset: { ...this.integrityTelemetry.offset },
      },
      collapse: {
        active: this.collapseSequence !== null && this.collapseProgress < 1,
        trigger: this.collapseSequence?.trigger ?? null,
        progress: this.collapseProgress,
        cameraPullback: this.collapseCameraPullback,
        completed: this.collapseSequence !== null && this.collapseProgress >= 1,
      },
      performance: this.getPerformanceSnapshot(),
      debugConfig: { ...this.debugConfig },
      modelLab: { ...this.modelLabState },
      spatialDebug,
      testMode: {
        enabled: this.testMode.enabled,
        paused: this.simulationPaused,
        fixedStepSeconds: this.testMode.fixedStepSeconds,
        seed: this.testMode.seed,
      },
    };
  }

  private getSpatialDebugState(): PublicGameState["spatialDebug"] {
    return {
      primaryCharacter: this.getCharacterSpatialSnapshot("primary"),
      secondaryCharacter: this.getCharacterSpatialSnapshot("secondary"),
    };
  }

  private getCharacterSpatialSnapshot(role: "primary" | "secondary") {
    const view = role === "primary" ? this.remyView : this.remySecondaryView;
    const characterId = role === "primary" ? this.activeRemyCharacterId : this.activeRemySecondaryCharacterId;
    if (!this.modelLabState.enabled) {
      return null;
    }

    if (!view || !characterId) {
      if (role === "primary") {
        this.ensureModelLabCharacterLoaded();
      }
      return null;
    }

    const anchorContext = this.getRemySpatialAnchorContext(role);
    const debugConfig = role === "primary"
      ? this.remyDebugConfig
      : resolveStoredRemyDebugConfig({
          characterId,
          storedConfigs: this.remyCharacterDebugConfigs,
          testMode: this.testMode.enabled,
        });

    return createCharacterSpatialSnapshot({
      role,
      characterId,
      view,
      debugConfig,
      anchor: anchorContext,
    });
  }

  private refreshSpatialDebugSurface(): void {
    const primaryCharacter = this.getCharacterSpatialSnapshot("primary");
    this.spatialDebugSurface.update(primaryCharacter, {
      visible: this.modelLabState.enabled && this.modelLabState.showSpatialHelpers,
    });
  }

  private refreshIntegrityTelemetry(): void {
    this.integrityTelemetry = resolveIntegrityTelemetry(
      this.landedSlabs,
      {
        precarious: this.debugConfig.integrityPrecariousThreshold,
        unstable: this.debugConfig.integrityUnstableThreshold,
      },
      this.debugConfig.integrityWobbleStrength,
    );
  }

  private createSlabMesh(slab: SlabData, isTop: boolean): Mesh {
    const geometry = new BoxGeometry(slab.dimensions.width, slab.dimensions.height, slab.dimensions.depth);
    const facadeStyle = resolveFacadeStyle(slab.level);
    const material = new MeshStandardMaterial({
      color: this.getSlabColor(slab.level),
      emissive: this.getSlabEmissive(slab.level),
      metalness: facadeStyle === "smooth" ? 0.12 : 0.08,
      roughness: facadeStyle === "brick" ? 0.9 : facadeStyle === "siding" ? 0.76 : 0.82,
      map: facadeStyle === "brick" ? this.brickTexture : facadeStyle === "siding" ? this.sidingTexture : null,
    });

    const mesh = new Mesh(geometry, material);
    mesh.position.set(slab.position.x, slab.position.y, slab.position.z);

    if (!isTop) {
      this.decorateSlabWithWeathering(mesh, slab);
      this.decorateSlabWithWindows(mesh, slab);
      this.decorateSlabWithLedge(mesh, slab);
      this.decorateSlabWithEaves(mesh, slab);
    }

    return mesh;
  }

  private createWindowTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) {
      const fallbackTexture = new CanvasTexture(canvas);
      fallbackTexture.needsUpdate = true;
      return fallbackTexture;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#cfd9e8";
    context.fillRect(5, 2, 54, 124);

    context.fillStyle = "#24384f";
    context.fillRect(12, 8, 40, 112);

    context.fillStyle = "rgba(182, 206, 228, 0.52)";
    context.fillRect(16, 11, 5, 106);

    const texture = new CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  private createEavesTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 40;
    const context = canvas.getContext("2d");
    if (!context) {
      const fallbackTexture = new CanvasTexture(canvas);
      fallbackTexture.needsUpdate = true;
      return fallbackTexture;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    const radiusX = 6.2;
    const radiusY = 14.8;
    const step = 10.8;
    const centerY = 0;

    context.fillStyle = "rgba(255, 255, 255, 0.98)";
    for (let x = -12; x <= canvas.width + 14; x += step) {
      const centerX = x + step / 2;
      context.beginPath();
      context.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI, false);
      context.closePath();
      context.fill();
    }

    context.strokeStyle = "rgba(232, 232, 232, 0.98)";
    context.lineWidth = 1.15;
    for (let x = -12; x <= canvas.width + 14; x += step) {
      const centerX = x + step / 2;
      context.beginPath();
      context.ellipse(centerX, centerY, radiusX, radiusY, 0, 0.04, Math.PI - 0.04, false);
      context.stroke();
    }

    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  private createBrickTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) {
      const fallbackTexture = new CanvasTexture(canvas);
      fallbackTexture.needsUpdate = true;
      return fallbackTexture;
    }

    context.fillStyle = "#b36f57";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(243, 216, 189, 0.45)";
    context.lineWidth = 3;

    const rowHeight = 16;
    const brickWidth = 32;
    for (let row = 0; row < canvas.height / rowHeight; row += 1) {
      const y = row * rowHeight;
      const offset = row % 2 === 0 ? 0 : brickWidth / 2;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvas.width, y);
      context.stroke();

      for (let x = offset; x < canvas.width; x += brickWidth) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + rowHeight);
        context.stroke();
      }
    }

    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  private createSidingTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) {
      const fallbackTexture = new CanvasTexture(canvas);
      fallbackTexture.needsUpdate = true;
      return fallbackTexture;
    }

    context.fillStyle = "#9eb4c4";
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 6; y < canvas.height; y += 11) {
      context.fillStyle = "rgba(244, 250, 255, 0.35)";
      context.fillRect(0, y, canvas.width, 2);
      context.fillStyle = "rgba(69, 93, 116, 0.3)";
      context.fillRect(0, y + 2, canvas.width, 1);
    }

    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  private decorateSlabWithWindows(mesh: Mesh, slab: SlabData): void {
    if (slab.dimensions.height < 0.9) {
      return;
    }

    const { windowHeight, windowWidth, frameDepth, frameThickness, sillHeight, sillDepth } = resolveWindowMetrics(
      slab.dimensions.height,
    );

    const darkTrim = shouldUseDarkWindowTrim(slab.level);
    const slabHue = resolveSlabHue(slab.level) / 360;
    const darkTrimColor = new Color().setHSL(slabHue, 0.48, 0.27);
    const darkTrimEmissive = darkTrimColor.clone().offsetHSL(0, 0, -0.18);
    const frameMaterial = new MeshStandardMaterial({
      color: darkTrim ? darkTrimColor : new Color("#f2f6ff"),
      emissive: darkTrim ? darkTrimEmissive : new Color("#222e40"),
      emissiveIntensity: darkTrim ? 0.2 : 0.12,
      metalness: 0.06,
      roughness: darkTrim ? 0.54 : 0.64,
    });

    const glassMaterial = new MeshStandardMaterial({
      color: new Color("#ced8ea"),
      emissive: new Color("#3d5674"),
      emissiveIntensity: 0.2,
      metalness: 0.04,
      roughness: 0.44,
      map: this.windowTexture,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    // The perfect-placement window wave lights these up floor by floor.
    this.windowGlassMaterials.set(slab.level, glassMaterial);

    const sillDarkColor = darkTrimColor.clone().offsetHSL(0, 0, 0.04);
    const sillDarkEmissive = sillDarkColor.clone().offsetHSL(0, 0, -0.2);
    const sillMaterial = new MeshStandardMaterial({
      color: darkTrim ? sillDarkColor : new Color("#e7edf9"),
      emissive: darkTrim ? sillDarkEmissive : new Color("#28364a"),
      emissiveIntensity: darkTrim ? 0.1 : 0.14,
      metalness: 0.04,
      roughness: 0.66,
    });

    const shutterPalette = resolveWindowShutterPalette(slab.level);
    const shutterMaterial = this.createShutterMaterial(shutterPalette);
    const windowStyle = this.getWindowStyleForSlab(slab);
    // Built as parts, then baked into one mesh per material: a floor's windows were 100-240 draw calls.
    const windows = new Group();

    this.getVisibleFaceDescriptors(slab).forEach((face) => {
      if (!shouldRenderWindowsForFace(face.span, windowStyle, windowWidth, frameThickness)) {
        return;
      }

      const countNoise = resolveWindowCountNoise(slab.level, face.noiseSalt);
      const windowCount = resolveWindowCountForFace(face.span, windowStyle, windowWidth, frameThickness, countNoise);
      if (windowCount < 1) {
        return;
      }

      const offsets = getWindowHorizontalOffsets(face.span, windowCount, windowStyle, windowWidth, frameThickness);

      offsets.forEach((localOffset) => {
        const windowGroup = new Group();
        const outerWidth = windowWidth + frameThickness * 2;
        const outerHeight = windowHeight + frameThickness * 2;
        const glassWidth = Math.max(0.08, windowWidth * 0.9);
        const glassHeight = Math.max(0.14, windowHeight * 0.9);

        const sillWidth = Math.min(face.span, Math.max(outerWidth * 1.3, 0.22));
        const sill = new Mesh(new BoxGeometry(sillWidth, sillHeight, sillDepth), sillMaterial);
        sill.position.y = -outerHeight / 2 - sillHeight * 0.55;
        sill.position.z = sillDepth / 2 - frameDepth * 0.5;
        windowGroup.add(sill);

        this.buildWindowStyle(windowGroup, windowStyle, {
          frameMaterial,
          glassMaterial,
          sillMaterial,
          shutterMaterial,
          frameDepth,
          frameThickness,
          outerWidth,
          outerHeight,
          glassWidth,
          glassHeight,
        });

        const outDepth = resolveWindowOutDepth(frameDepth);
        const position = face.createPosition(localOffset, outDepth);
        windowGroup.position.set(position.x, position.y, position.z);
        windowGroup.rotation.y = face.rotationY;
        windows.add(windowGroup);
      });
    });
    const merged = mergeByMaterial(windows);
    if (merged.length > 0) {
      mesh.add(...merged);
    }
  }

  private getWindowFaceDescriptors(slab: SlabData): WindowFaceDescriptor[] {
    return [
      {
        id: "posX",
        span: slab.dimensions.depth,
        createPosition: (offset, outDepth) => ({ x: slab.dimensions.width / 2 + outDepth, y: 0, z: offset }),
        rotationY: FACE_ROTATION.posX,
        noiseSalt: 1.7,
      },
      {
        id: "negX",
        span: slab.dimensions.depth,
        createPosition: (offset, outDepth) => ({ x: -(slab.dimensions.width / 2 + outDepth), y: 0, z: offset }),
        rotationY: FACE_ROTATION.negX,
        noiseSalt: 2.9,
      },
      {
        id: "posZ",
        span: slab.dimensions.width,
        createPosition: (offset, outDepth) => ({ x: offset, y: 0, z: slab.dimensions.depth / 2 + outDepth }),
        rotationY: FACE_ROTATION.posZ,
        noiseSalt: 4.3,
      },
      {
        id: "negZ",
        span: slab.dimensions.width,
        createPosition: (offset, outDepth) => ({ x: offset, y: 0, z: -(slab.dimensions.depth / 2 + outDepth) }),
        rotationY: FACE_ROTATION.negZ,
        noiseSalt: 5.6,
      },
    ];
  }

  private getVisibleFaceDescriptors(slab: SlabData): WindowFaceDescriptor[] {
    return filterFacesByVisibility(
      this.getWindowFaceDescriptors(slab),
      { x: slab.position.x, z: slab.position.z },
      { x: this.camera.position.x, z: this.camera.position.z },
      "visible",
    );
  }

  private getWindowStyleForSlab(slab: SlabData): WindowStyle {
    const styleNoise = sampleDecorNoise(slab.level * 1.27 + 8.17, 3.09);
    return resolveWindowStyle(styleNoise);
  }

  private buildWindowStyle(
    windowGroup: Group,
    style: WindowStyle,
    dimensions: {
      frameMaterial: MeshStandardMaterial;
      glassMaterial: MeshStandardMaterial;
      sillMaterial: MeshStandardMaterial;
      shutterMaterial: MeshStandardMaterial;
      frameDepth: number;
      frameThickness: number;
      outerWidth: number;
      outerHeight: number;
      glassWidth: number;
      glassHeight: number;
    },
  ): void {
    const {
      frameMaterial,
      glassMaterial,
      sillMaterial,
      shutterMaterial,
      frameDepth,
      frameThickness,
      outerWidth,
      outerHeight,
      glassWidth,
      glassHeight,
    } = dimensions;

    this.addRectangularCore(windowGroup, frameMaterial, glassMaterial, frameDepth, frameThickness, outerWidth, outerHeight, glassWidth, glassHeight);

    if (style === "pointedGothic") {
      this.addPointedGothicTop(windowGroup, frameMaterial, glassMaterial, frameDepth, frameThickness, outerWidth, outerHeight);
    } else if (style === "roundedGothic") {
      this.addRoundedGothicTop(windowGroup, frameMaterial, glassMaterial, frameDepth, frameThickness, outerWidth, outerHeight, glassWidth);
    } else if (style === "planter") {
      this.addPlanterBox(windowGroup, sillMaterial, frameDepth, frameThickness, outerWidth, outerHeight);
    } else if (style === "shuttered") {
      this.addShutters(windowGroup, frameMaterial, shutterMaterial, frameDepth, frameThickness, outerWidth, outerHeight);
    } else if (style === "bay") {
      this.addBayWindow(windowGroup, frameMaterial, glassMaterial, frameDepth, frameThickness, outerWidth, outerHeight, glassWidth, glassHeight);
    }
  }

  private addRectangularCore(
    windowGroup: Group,
    frameMaterial: MeshStandardMaterial,
    glassMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
    glassWidth: number,
    glassHeight: number,
  ): void {
    const sideFrameGeometry = new BoxGeometry(frameThickness, outerHeight, frameDepth);
    const topBottomFrameGeometry = new BoxGeometry(outerWidth, frameThickness, frameDepth);

    const leftFrame = new Mesh(sideFrameGeometry, frameMaterial);
    leftFrame.position.x = -outerWidth / 2 + frameThickness / 2;
    const rightFrame = new Mesh(sideFrameGeometry, frameMaterial);
    rightFrame.position.x = outerWidth / 2 - frameThickness / 2;
    const topFrame = new Mesh(topBottomFrameGeometry, frameMaterial);
    topFrame.position.y = outerHeight / 2 - frameThickness / 2;
    const bottomFrame = new Mesh(topBottomFrameGeometry, frameMaterial);
    bottomFrame.position.y = -outerHeight / 2 + frameThickness / 2;

    const glass = new Mesh(new BoxGeometry(glassWidth, glassHeight, frameDepth * 0.48), glassMaterial);
    glass.position.z = -frameDepth * 0.16;

    windowGroup.add(leftFrame, rightFrame, topFrame, bottomFrame, glass);
  }

  private addPointedGothicTop(
    windowGroup: Group,
    frameMaterial: MeshStandardMaterial,
    glassMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
  ): void {
    const shoulderY = outerHeight / 2 - frameThickness;
    const gableRise = Math.max(frameThickness * 2, outerHeight * 0.32);
    const gableRun = Math.max(frameThickness * 1.2, outerWidth / 2 - frameThickness * 0.35);
    const gableLength = Math.sqrt(gableRun * gableRun + gableRise * gableRise);
    const gableBeamGeometry = new BoxGeometry(gableLength, frameThickness, frameDepth);

    const leftArch = new Mesh(gableBeamGeometry, frameMaterial);
    leftArch.position.set(-gableRun / 2, shoulderY + gableRise / 2, 0);
    leftArch.rotation.z = Math.atan2(gableRise, gableRun);

    const rightArch = new Mesh(gableBeamGeometry, frameMaterial);
    rightArch.position.set(gableRun / 2, shoulderY + gableRise / 2, 0);
    rightArch.rotation.z = -Math.atan2(gableRise, gableRun);

    const apexCap = new Mesh(new BoxGeometry(frameThickness, frameThickness * 1.15, frameDepth), frameMaterial);
    apexCap.position.set(0, shoulderY + gableRise, 0);

    const archGlassRise = Math.max(frameThickness * 0.9, gableRise - frameThickness * 0.95);
    const archGlassRun = Math.max(frameThickness * 0.7, gableRun - frameThickness * 0.9);
    const archGlassLength = Math.sqrt(archGlassRun * archGlassRun + archGlassRise * archGlassRise);
    const archGlassGeometry = new BoxGeometry(archGlassLength, frameThickness * 0.46, frameDepth * 0.38);

    const leftArchGlass = new Mesh(archGlassGeometry, glassMaterial);
    leftArchGlass.position.set(-archGlassRun / 2, shoulderY + archGlassRise / 2 - frameThickness * 0.1, -frameDepth * 0.16);
    leftArchGlass.rotation.z = Math.atan2(archGlassRise, archGlassRun);

    const rightArchGlass = new Mesh(archGlassGeometry, glassMaterial);
    rightArchGlass.position.set(archGlassRun / 2, shoulderY + archGlassRise / 2 - frameThickness * 0.1, -frameDepth * 0.16);
    rightArchGlass.rotation.z = -Math.atan2(archGlassRise, archGlassRun);

    windowGroup.add(leftArch, rightArch, apexCap, leftArchGlass, rightArchGlass);
  }

  private addRoundedGothicTop(
    windowGroup: Group,
    frameMaterial: MeshStandardMaterial,
    glassMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
    glassWidth: number,
  ): void {
    const archBaseY = outerHeight / 2 - frameThickness * 0.95;
    const archRise = Math.max(frameThickness * 1.5, outerHeight * 0.24);
    const segments = 5;

    for (let segment = 0; segment < segments; segment += 1) {
      const t0 = segment / segments;
      const t1 = (segment + 1) / segments;
      const a0 = Math.PI - Math.PI * t0;
      const a1 = Math.PI - Math.PI * t1;
      const x0 = Math.cos(a0) * (outerWidth / 2 - frameThickness * 0.5);
      const y0 = Math.sin(a0) * archRise;
      const x1 = Math.cos(a1) * (outerWidth / 2 - frameThickness * 0.5);
      const y1 = Math.sin(a1) * archRise;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const length = Math.max(frameThickness, Math.sqrt(dx * dx + dy * dy));

      const frameSegment = new Mesh(new BoxGeometry(length, frameThickness, frameDepth), frameMaterial);
      frameSegment.position.set((x0 + x1) / 2, archBaseY + (y0 + y1) / 2, 0);
      frameSegment.rotation.z = Math.atan2(dy, dx);
      windowGroup.add(frameSegment);

      const glassSegment = new Mesh(new BoxGeometry(length * 0.78, frameThickness * 0.42, frameDepth * 0.38), glassMaterial);
      glassSegment.position.set((x0 + x1) / 2, archBaseY + (y0 + y1) / 2 - frameThickness * 0.12, -frameDepth * 0.16);
      glassSegment.rotation.z = Math.atan2(dy, dx);
      windowGroup.add(glassSegment);
    }

    const centerMullion = new Mesh(new BoxGeometry(frameThickness * 0.72, Math.max(0.14, archRise), frameDepth * 0.62), frameMaterial);
    centerMullion.position.set(0, archBaseY - archRise * 0.45, -frameDepth * 0.02);
    windowGroup.add(centerMullion);

    const rose = new Mesh(new BoxGeometry(Math.max(0.05, glassWidth * 0.16), Math.max(0.05, glassWidth * 0.16), frameDepth * 0.35), glassMaterial);
    rose.position.set(0, archBaseY + archRise * 0.44, -frameDepth * 0.12);
    windowGroup.add(rose);
  }

  private addPlanterBox(
    windowGroup: Group,
    sillMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
  ): void {
    const planterWidth = outerWidth * 0.9;
    const planterHeight = Math.max(0.06, frameThickness * 1.2);
    const planterDepth = frameDepth * 1.6;

    const planter = new Mesh(new BoxGeometry(planterWidth, planterHeight, planterDepth), sillMaterial);
    planter.position.set(0, -outerHeight / 2 - planterHeight * 1.2, planterDepth / 2 - frameDepth * 0.4);
    windowGroup.add(planter);

    const stemMaterial = new MeshStandardMaterial({
      color: new Color("#6d9a5f"),
      emissive: new Color("#1d311f"),
      emissiveIntensity: 0.09,
      metalness: 0.03,
      roughness: 0.77,
    });

    for (let index = 0; index < 3; index += 1) {
      const stemHeight = outerHeight * (0.18 + index * 0.04);
      const stem = new Mesh(new BoxGeometry(frameThickness * 0.3, stemHeight, frameThickness * 0.3), stemMaterial);
      stem.position.set(-planterWidth * 0.24 + index * planterWidth * 0.24, planter.position.y + stemHeight / 2, planter.position.z - frameDepth * 0.3);

      const leaf = new Mesh(new BoxGeometry(frameThickness * 0.85, frameThickness * 0.42, frameThickness * 0.55), stemMaterial);
      leaf.position.set(stem.position.x + frameThickness * (index % 2 === 0 ? 0.35 : -0.35), stem.position.y + stemHeight * 0.25, stem.position.z);
      leaf.rotation.z = index % 2 === 0 ? 0.4 : -0.4;

      windowGroup.add(stem, leaf);
    }
  }

  private addShutters(
    windowGroup: Group,
    frameMaterial: MeshStandardMaterial,
    shutterMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
  ): void {
    const shutterWidth = Math.max(frameThickness * 1.8, outerWidth * 0.22);
    const shutterHeight = outerHeight * 0.92;
    const shutterDepth = frameDepth * 0.52;
    const offsetX = outerWidth / 2 + shutterWidth * 0.5;

    const leftShutter = new Mesh(new BoxGeometry(shutterWidth, shutterHeight, shutterDepth), shutterMaterial);
    leftShutter.position.set(-offsetX, 0, -frameDepth * 0.08);
    const rightShutter = new Mesh(new BoxGeometry(shutterWidth, shutterHeight, shutterDepth), shutterMaterial);
    rightShutter.position.set(offsetX, 0, -frameDepth * 0.08);

    const latch = new Mesh(new BoxGeometry(frameThickness * 0.34, frameThickness * 0.34, shutterDepth * 1.3), frameMaterial);
    latch.position.set(0, 0, -frameDepth * 0.08);

    windowGroup.add(leftShutter, rightShutter, latch);
  }

  private createShutterMaterial(palette: ReturnType<typeof resolveWindowShutterPalette>): MeshStandardMaterial {
    const tones: Record<ReturnType<typeof resolveWindowShutterPalette>, { color: string; emissive: string }> = {
      slate: { color: "#d3deef", emissive: "#1d2938" },
      teal: { color: "#bddfe3", emissive: "#163642" },
      plum: { color: "#dac9ea", emissive: "#332248" },
      sand: { color: "#e8dcc3", emissive: "#3d3220" },
    };

    const tone = tones[palette];
    return new MeshStandardMaterial({
      color: new Color(tone.color),
      emissive: new Color(tone.emissive),
      emissiveIntensity: 0.08,
      metalness: 0.05,
      roughness: 0.68,
    });
  }

  private addBayWindow(
    windowGroup: Group,
    frameMaterial: MeshStandardMaterial,
    glassMaterial: MeshStandardMaterial,
    frameDepth: number,
    frameThickness: number,
    outerWidth: number,
    outerHeight: number,
    glassWidth: number,
    glassHeight: number,
  ): void {
    const wingWidth = Math.max(frameThickness * 1.2, outerWidth * 0.22);
    const wingDepth = frameDepth * 0.9;
    const centerDepth = frameDepth * 0.78;
    const bayOffsetZ = frameDepth * 0.33;

    const centerGlass = new Mesh(new BoxGeometry(Math.max(0.08, glassWidth * 0.82), glassHeight * 0.74, centerDepth), glassMaterial);
    centerGlass.position.set(0, 0, bayOffsetZ - frameDepth * 0.08);

    const leftWing = new Mesh(new BoxGeometry(wingWidth, outerHeight * 0.92, wingDepth), frameMaterial);
    leftWing.position.set(-outerWidth / 2 + wingWidth / 2, 0, bayOffsetZ);

    const rightWing = new Mesh(new BoxGeometry(wingWidth, outerHeight * 0.92, wingDepth), frameMaterial);
    rightWing.position.set(outerWidth / 2 - wingWidth / 2, 0, bayOffsetZ);

    const canopy = new Mesh(new BoxGeometry(outerWidth * 0.88, frameThickness * 1.05, frameDepth * 0.75), frameMaterial);
    canopy.position.set(0, outerHeight / 2 - frameThickness * 0.3, bayOffsetZ + frameDepth * 0.05);

    const baySill = new Mesh(new BoxGeometry(outerWidth * 0.92, frameThickness * 1.3, frameDepth * 1.15), frameMaterial);
    baySill.position.set(0, -outerHeight / 2 + frameThickness * 0.2, bayOffsetZ + frameDepth * 0.1);

    windowGroup.add(centerGlass, leftWing, rightWing, canopy, baySill);
  }

  private createWeatheringTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    if (!context) {
      const fallbackTexture = new CanvasTexture(canvas);
      fallbackTexture.needsUpdate = true;
      return fallbackTexture;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(0.42, "rgba(140, 140, 140, 0.35)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0.96)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "rgba(255, 255, 255, 0.88)";
    for (let index = 0; index < 22; index += 1) {
      const x = (index * 37.17) % canvas.width;
      const y = canvas.height * 0.5 + ((index * 19.91) % (canvas.height * 0.45));
      const width = 10 + ((index * 7.13) % 24);
      const height = 1.2 + ((index * 3.31) % 2.6);
      context.fillRect(x, y, width, height);
    }

    context.fillStyle = "rgba(255, 255, 255, 0.58)";
    for (let index = 0; index < 14; index += 1) {
      const x = (index * 23.41 + 11) % canvas.width;
      const y = canvas.height * 0.55 + ((index * 11.73) % (canvas.height * 0.38));
      context.fillRect(x, y, 3.2, 8 + ((index * 5.7) % 11));
    }

    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  private decorateSlabWithWeathering(mesh: Mesh, slab: SlabData): void {
    if (slab.dimensions.height < 0.9 || !this.shouldRenderWeatheringForSlab(slab.level)) {
      return;
    }

    const weatheringHeight = Math.max(0.5, slab.dimensions.height * 0.58);
    const elevationY = -slab.dimensions.height / 2 + weatheringHeight / 2;
    const weatheringColor = new Color(this.getSlabColor(slab.level)).offsetHSL(0, -0.08, -0.3);

    const faces: Array<{
      span: number;
      createPosition: () => { x: number; y: number; z: number };
      rotationY: number;
    }> = [
      {
        span: slab.dimensions.depth,
        createPosition: () => ({ x: slab.dimensions.width / 2 + 0.022, y: elevationY, z: 0 }),
        rotationY: FACE_ROTATION.posX,
      },
      {
        span: slab.dimensions.depth,
        createPosition: () => ({ x: -(slab.dimensions.width / 2 + 0.022), y: elevationY, z: 0 }),
        rotationY: FACE_ROTATION.negX,
      },
      {
        span: slab.dimensions.width,
        createPosition: () => ({ x: 0, y: elevationY, z: slab.dimensions.depth / 2 + 0.022 }),
        rotationY: FACE_ROTATION.posZ,
      },
      {
        span: slab.dimensions.width,
        createPosition: () => ({ x: 0, y: elevationY, z: -(slab.dimensions.depth / 2 + 0.022) }),
        rotationY: FACE_ROTATION.negZ,
      },
    ];

    filterFacesByVisibility(
      faces,
      { x: slab.position.x, z: slab.position.z },
      { x: this.camera.position.x, z: this.camera.position.z },
      "visible",
    ).forEach((face) => {
      const material = new MeshStandardMaterial({
        color: weatheringColor,
        emissive: new Color("#080a0f"),
        emissiveIntensity: 0.02,
        metalness: 0.01,
        roughness: 0.92,
        alphaMap: this.weatheringTexture,
        transparent: true,
        opacity: 0.48,
        side: DoubleSide,
        depthWrite: false,
      });

      const weathering = new Mesh(new PlaneGeometry(Math.max(0.4, face.span * 0.96), weatheringHeight), material);
      const position = face.createPosition();
      weathering.position.set(position.x, position.y, position.z);
      weathering.rotation.y = face.rotationY;
        mesh.add(weathering);
      });
  }

  private decorateSlabWithLedge(mesh: Mesh, slab: SlabData): void {
    if (slab.dimensions.height < 0.9) {
      return;
    }

    const visibleFaces = this.getVisibleFaceDescriptors(slab);
    if (visibleFaces.length === 0) {
      return;
    }

    const faceNoise = sampleDecorNoise(slab.level * 0.77 + 2.13, 6.91);
    const faceIndex = resolveLedgeFaceIndex(visibleFaces.length, faceNoise);
    if (faceIndex === null) {
      return;
    }

    const face = visibleFaces[faceIndex];
    if (!face) {
      return;
    }

    const widthNoise = sampleDecorNoise(slab.level * 1.19 + face.noiseSalt, 8.37);
    const remySpawnNoise = sampleDecorNoise(
      slab.level * REMY_LEDGE_SPAWN_NOISE_LEVEL_MULTIPLIER + REMY_LEDGE_SPAWN_NOISE_LEVEL_OFFSET + face.noiseSalt,
      REMY_LEDGE_SPAWN_NOISE_SALT_BASE + face.noiseSalt * 0.77,
    );
    const remySpawnEligible = shouldSpawnRemyOnLedge({
      spawnNoise: remySpawnNoise,
      spawnChance: REMY_LEDGE_SPAWN_CHANCE,
    });
    const { widthRatio, ledgeWidth, ledgeHeight, ledgeDepth, lipHeight, lipDepth } = resolveLedgeDimensions(
      face.span,
      slab.dimensions.height,
      widthNoise,
    );

    const slabBaseColor = new Color(this.getSlabColor(slab.level));
    const debugLedgeColor = new Color("#ff3df2");
    const ledgeColor = this.modelLabState.enabled ? debugLedgeColor : slabBaseColor.clone().offsetHSL(0, -0.12, 0.14);
    const ledgeMaterial = new MeshStandardMaterial({
      color: ledgeColor,
      emissive: this.modelLabState.enabled
        ? debugLedgeColor.clone().multiplyScalar(0.45)
        : new Color(this.getSlabEmissive(slab.level)).multiplyScalar(0.45),
      emissiveIntensity: this.modelLabState.enabled ? 0.42 : 0.14,
      metalness: 0.04,
      roughness: 0.66,
    });

    const ledge = new Mesh(new BoxGeometry(face.span, ledgeHeight, ledgeDepth), ledgeMaterial);
    const ledgeY = -slab.dimensions.height / 2 + ledgeHeight / 2 + 0.02;
    const outDepth = ledgeDepth / 2 - 0.01;
    const position = face.createPosition(0, outDepth);
    ledge.position.set(position.x, ledgeY, position.z);
    ledge.rotation.y = face.rotationY;

    const lip = new Mesh(
      new BoxGeometry(face.span, lipHeight, lipDepth),
      new MeshStandardMaterial({
        color: ledgeColor.clone().offsetHSL(0, -0.08, 0.06),
        emissive: new Color("#25384f"),
        emissiveIntensity: 0.08,
        metalness: 0.03,
        roughness: 0.7,
      }),
    );
    const lipPlacement = resolveLedgeLipPlacement({ ledgeHeight, ledgeDepth, lipHeight, lipDepth });
    lip.position.set(0, lipPlacement.y, lipPlacement.z);
    ledge.add(lip);

    ledge.userData.isLedge = true;
    ledge.userData.usableWidth = ledgeWidth;
    ledge.userData.widthRatio = widthRatio;
    ledge.userData.ledgeHeight = ledgeHeight;
    ledge.userData.ledgeDepth = ledgeDepth;
    ledge.userData.faceNoiseSalt = face.noiseSalt;
    ledge.userData.faceId = face.id;
    ledge.userData.slabLevel = slab.level;
    ledge.userData.remySpawnEligible = remySpawnEligible;

    const shouldAnimate = slab.level >= this.startingStackLevels;
    if (shouldAnimate) {
      ledge.scale.x = 0.01;
      this.ledgeAnimations.push({
        mesh: ledge,
        elapsedSeconds: 0,
        durationSeconds: LEDGE_ANIMATION_DURATION_SECONDS,
        targetScaleX: widthRatio,
      });
    } else {
      ledge.scale.x = widthRatio;
    }

    mesh.add(ledge);
  }

  private decorateSlabWithEaves(mesh: Mesh, slab: SlabData): void {
    if (slab.dimensions.height < 0.9 || !this.shouldRenderEavesForSlab(slab.level)) {
      return;
    }

    const eaveHeight = Math.max(0.44, Math.min(0.78, slab.dimensions.height * 0.26));
    const elevationY = slab.dimensions.height / 2 - eaveHeight * 0.42;

    const faces: Array<{
      id: FaceId;
      span: number;
      createPosition: () => { x: number; y: number; z: number };
      rotationY: number;
    }> = [
      {
        id: "posX",
        span: slab.dimensions.depth,
        createPosition: () => ({ x: slab.dimensions.width / 2 + 0.028, y: elevationY, z: 0 }),
        rotationY: FACE_ROTATION.posX,
      },
      {
        id: "negX",
        span: slab.dimensions.depth,
        createPosition: () => ({ x: -(slab.dimensions.width / 2 + 0.028), y: elevationY, z: 0 }),
        rotationY: FACE_ROTATION.negX,
      },
      {
        id: "posZ",
        span: slab.dimensions.width,
        createPosition: () => ({ x: 0, y: elevationY, z: slab.dimensions.depth / 2 + 0.028 }),
        rotationY: FACE_ROTATION.posZ,
      },
      {
        id: "negZ",
        span: slab.dimensions.width,
        createPosition: () => ({ x: 0, y: elevationY, z: -(slab.dimensions.depth / 2 + 0.028) }),
        rotationY: FACE_ROTATION.negZ,
      },
    ];

    const finalFaces = filterFacesByVisibility(
      faces,
      { x: slab.position.x, z: slab.position.z },
      { x: this.camera.position.x, z: this.camera.position.z },
      "visible",
    );

    const slabBaseColor = new Color(this.getSlabColor(slab.level));
    const eaveColor = slabBaseColor.clone().offsetHSL(0, -0.08, -0.06);
    const eaveEmissive = new Color(this.getSlabEmissive(slab.level)).multiplyScalar(0.72);
    const eaveMaterial = new MeshStandardMaterial({
      color: eaveColor,
      emissive: eaveEmissive,
      emissiveIntensity: 0.16,
      metalness: 0.02,
      roughness: 0.74,
      map: this.eavesTexture,
      transparent: true,
      opacity: 0.93,
      side: DoubleSide,
      depthWrite: false,
    });

    finalFaces.forEach((face) => {
      const eaveWidth = resolveEaveWidth(face.span);
      const eave = new Mesh(new PlaneGeometry(eaveWidth, eaveHeight), eaveMaterial);
      const position = face.createPosition();
      eave.position.set(position.x, position.y, position.z);
      eave.rotation.y = face.rotationY;
      mesh.add(eave);
    });

    const visibleFaceIds = new Set(finalFaces.map((face) => face.id));
    const sealSize = resolveEaveCornerSealSize(eaveHeight);
    const cornerSealMaterial = new MeshStandardMaterial({
      color: eaveColor,
      emissive: eaveEmissive,
      emissiveIntensity: 0.16,
      metalness: 0.02,
      roughness: 0.74,
      transparent: true,
      opacity: 0.9,
      side: DoubleSide,
      depthWrite: false,
    });

    const cornerSeals = [
      { requires: ["posX", "posZ"] as const, xSign: 1, zSign: 1 },
      { requires: ["posX", "negZ"] as const, xSign: 1, zSign: -1 },
      { requires: ["negX", "posZ"] as const, xSign: -1, zSign: 1 },
      { requires: ["negX", "negZ"] as const, xSign: -1, zSign: -1 },
    ];

    cornerSeals.forEach((corner) => {
      if (!corner.requires.every((faceId) => visibleFaceIds.has(faceId))) {
        return;
      }

      const seal = new Mesh(new PlaneGeometry(sealSize, eaveHeight * 0.96), cornerSealMaterial);
      seal.position.set(
        corner.xSign * (slab.dimensions.width / 2 + 0.028),
        elevationY,
        corner.zSign * (slab.dimensions.depth / 2 + 0.028),
      );
      seal.rotation.y = corner.xSign === corner.zSign ? Math.PI / 4 : -Math.PI / 4;
      mesh.add(seal);
    });
  }

  private shouldRenderEavesForSlab(_level: number): boolean {
    return true;
  }

  private shouldRenderWeatheringForSlab(level: number): boolean {
    return shouldRenderWeathering(sampleDecorNoise(level, 4.61));
  }

  private getSlabColor(level: number): string {
    const hue = resolveSlabHue(level);
    return new Color().setHSL(hue / 360, 0.72, 0.67).getStyle();
  }

  private getSlabEmissive(level: number): string {
    const hue = resolveSlabHue(level);
    return new Color().setHSL(hue / 360, 0.58, 0.16).getStyle();
  }

  private isSlabNearScreen(slab: SlabData, outsideBlocks = 2): boolean {
    const width = this.viewWidth;
    const height = this.viewHeight;

    const center = new Vector3(slab.position.x, slab.position.y, slab.position.z).project(this.camera);
    const top = new Vector3(slab.position.x, slab.position.y + slab.dimensions.height, slab.position.z).project(this.camera);

    return isProjectedSlabNearViewport(
      {
        center: { x: center.x, y: center.y, z: center.z },
        topY: top.y,
      },
      { width, height },
      outsideBlocks,
    );
  }

  private spawnCollapseVoxels(additionalBurstSlabs: SlabData[] = []): void {
    this.clearGroup(this.collapseVoxelGroup, true);
    this.collapseVoxels = [];

    const random = this.seededRandom ?? Math.random;
    const onScreenLandedSlabs = this.landedSlabs.filter((slab) => this.isSlabNearScreen(slab, 2));
    const burstSlabs = [...additionalBurstSlabs, ...onScreenLandedSlabs]
      .slice()
      .sort((a, b) => b.position.y - a.position.y || b.level - a.level);

    if (burstSlabs.length === 0) {
      const fallbackTop = this.landedSlabs.slice(-3).reverse();
      burstSlabs.push(...fallbackTop);
    }

    const topSlab = burstSlabs[0] ?? this.landedSlabs[this.landedSlabs.length - 1];
    const topCenter = topSlab?.position ?? { x: 0, y: 0, z: 0 };

    const voxelSeeds = createCollapseVoxelSeeds(burstSlabs, COLLAPSE_VOXEL_MAX_COUNT, COLLAPSE_VOXEL_SIZE);

    voxelSeeds.forEach((seed) => {
      const mesh = new Mesh(
        new BoxGeometry(seed.edge, seed.edge, seed.edge),
        new MeshStandardMaterial({
          color: this.getSlabColor(seed.level),
          emissive: this.getSlabEmissive(seed.level),
          metalness: 0.08,
          roughness: 0.86,
        }),
      );
      mesh.position.set(seed.center.x, seed.center.y, seed.center.z);
      this.collapseVoxelGroup.add(mesh);

      const burstDirection = new Vector3(seed.center.x - topCenter.x, seed.center.y - topCenter.y, seed.center.z - topCenter.z);
      if (burstDirection.lengthSq() < 1e-6) {
        burstDirection.set((random() - 0.5) * 0.2, 1, (random() - 0.5) * 0.2);
      }
      burstDirection.normalize();
      const speed = 3.8 + random() * 3.1;

      this.collapseVoxels.push({
        mesh,
        velocity: {
          x: burstDirection.x * speed,
          y: Math.max(2.8, burstDirection.y * speed + 2.6),
          z: burstDirection.z * speed,
        },
        angularVelocity: {
          x: (random() - 0.5) * 7,
          y: (random() - 0.5) * 7,
          z: (random() - 0.5) * 7,
        },
        remainingLifetime: COLLAPSE_VOXEL_LIFETIME_SECONDS,
      });
    });
  }

  private spawnDebris(slab: SlabData, axis: SlabData["axis"], fullMiss: boolean): void {
    const mesh = this.getOrCreateDebrisMesh();
    const towerTop = this.landedSlabs[this.landedSlabs.length - 1];

    const pushSign = axis === "x"
      ? Math.sign(slab.position.x - (towerTop?.position.x ?? 0)) || Math.sign(slab.position.x || 1) || 1
      : Math.sign(slab.position.z - (towerTop?.position.z ?? 0)) || Math.sign(slab.position.z || 1) || 1;

    const pushClearance = axis === "x"
      ? ((towerTop?.dimensions.width ?? this.debugConfig.baseWidth) + slab.dimensions.width) / 2 + 0.08
      : ((towerTop?.dimensions.depth ?? this.debugConfig.baseDepth) + slab.dimensions.depth) / 2 + 0.08;

    const startX = axis === "x" ? (towerTop?.position.x ?? slab.position.x) + pushSign * pushClearance : slab.position.x;
    const startZ = axis === "z" ? (towerTop?.position.z ?? slab.position.z) + pushSign * pushClearance : slab.position.z;

    mesh.position.set(startX, slab.position.y, startZ);
    mesh.scale.set(slab.dimensions.width, slab.dimensions.height, slab.dimensions.depth);
    mesh.visible = true;

    if (mesh.material instanceof MeshStandardMaterial) {
      mesh.material.color.set(this.getSlabColor(slab.level));
      mesh.material.emissive.set(this.getSlabEmissive(slab.level));
    }
    mesh.userData.slabLevel = slab.level;

    this.debrisGroup.add(mesh);

    const lateral = fullMiss ? 4.7 : 3.1;
    const xVelocity = axis === "x" ? pushSign * lateral : 0;
    const zVelocity = axis === "z" ? pushSign * lateral : 0;

    this.debrisPieces.push({
      mesh,
      velocity: { x: xVelocity, y: 1.8, z: zVelocity },
      // Tumbles away from the tower: rolls over the cut edge, with a little yaw.
      angularVelocity: {
        x: axis === "z" ? pushSign * 5.5 : 0,
        y: pushSign * 1.4,
        z: axis === "x" ? -pushSign * 5.5 : 0,
      },
      remainingLifetime: this.debugConfig.debrisLifetime,
      shatterBelowY: fullMiss ? undefined : slab.position.y - slab.dimensions.height * 1.8,
    });

    const scalars = getQualityScalars(this.activeQualityPreset);
    const maxActiveDebris = Math.max(1, Math.round(this.debugConfig.maxActiveDebris * scalars.maxDebrisMultiplier));
    while (this.debrisPieces.length > maxActiveDebris) {
      const piece = this.debrisPieces.shift();
      if (!piece) {
        break;
      }
      this.recycleDebrisMesh(piece.mesh);
    }
  }

  private collectBurstSlabsFromActiveDebris(): SlabData[] {
    const fallbackLevel = this.landedSlabs[this.landedSlabs.length - 1]?.level ?? 0;
    return this.debrisPieces.map((piece, index) => {
      const slabLevel =
        typeof piece.mesh.userData.slabLevel === "number" ? Math.max(0, Math.floor(piece.mesh.userData.slabLevel)) : fallbackLevel + index;

      return {
        level: slabLevel,
        axis: "x",
        position: {
          x: piece.mesh.position.x,
          y: piece.mesh.position.y,
          z: piece.mesh.position.z,
        },
        dimensions: {
          width: Math.max(0.12, piece.mesh.scale.x),
          height: Math.max(0.12, piece.mesh.scale.y),
          depth: Math.max(0.12, piece.mesh.scale.z),
        },
        direction: 1,
      };
    });
  }

  private getOrCreateDebrisMesh(): Mesh {
    const pooled = this.debrisPool.pop();
    if (pooled) {
      return pooled;
    }

    const geometry = new BoxGeometry(1, 1, 1);
    const material = new MeshStandardMaterial({
      color: new Color("#f0c970"),
      emissive: new Color("#41270f"),
      metalness: 0.08,
      roughness: 0.88,
    });
    return new Mesh(geometry, material);
  }

  private recycleDebrisMesh(mesh: Mesh): void {
    this.debrisGroup.remove(mesh);
    mesh.visible = false;
    mesh.rotation.set(0, 0, 0);
    const poolLimit = Math.max(0, this.debugConfig.debrisPoolLimit);
    if (this.debrisPool.length < poolLimit) {
      this.debrisPool.push(mesh);
      return;
    }

    mesh.geometry.dispose();
    if (mesh.material instanceof MeshStandardMaterial) {
      mesh.material.dispose();
    }
  }

  private clearGroup(group: Group, disposeMeshes = false): void {
    while (group.children.length > 0) {
      const child = group.children[0]!;
      group.remove(child);
      if (disposeMeshes) {
        this.disposeObject3DMeshes(child);
      }
    }
  }

  private disposeObject3DMeshes(node: Object3D): void {
    node.children.forEach((child) => {
      this.disposeObject3DMeshes(child);
    });

    if (node instanceof Mesh) {
      node.geometry.dispose();
      if (Array.isArray(node.material)) {
        node.material.forEach((material) => material.dispose());
      } else if (node.material instanceof MeshStandardMaterial) {
        node.material.dispose();
      }
    }
  }

  private createStarField(starCount: number, material: PointsMaterial, minZ: number, maxZ: number): Points {
    const positions: number[] = [];
    const colors: number[] = [];
    const spreadX = 52;
    const spreadY = 34;

    for (let index = 0; index < starCount; index += 1) {
      const x = (Math.random() * 2 - 1) * spreadX;
      const y = (Math.random() * 2 - 1) * spreadY;
      const z = minZ + Math.random() * (maxZ - minZ);
      positions.push(x, y, z);

      const normalizedY = (y + spreadY) / (spreadY * 2);
      const brightness = 0.25 + normalizedY * 0.75;
      colors.push(brightness, brightness, brightness);
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));

    const stars = new Points(geometry, material);
    stars.frustumCulled = false;
    stars.renderOrder = -2;
    stars.visible = false;
    return stars;
  }

  private createRenderer(): WebGLRenderer | null {
    try {
      const renderer = new WebGLRenderer({
        antialias: true,
        canvas: this.canvas,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, getQualityScalars(this.activeQualityPreset).pixelRatioCap));
      renderer.setClearColor(new Color("#07101c"));
      return renderer;
    } catch (error) {
      console.warn("WebGL renderer unavailable; continuing in fallback mode.", error);
      this.canvas.dataset.renderer = "fallback";
      return null;
    }
  }
}
