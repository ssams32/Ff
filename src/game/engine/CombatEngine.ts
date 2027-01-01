import {
  ActDefinition,
  ActStageType,
  ActiveBuffInfo,
  BossDefinition,
  BossPatternType,
  CraftingCurrencies,
  DeathSummary,
  DerivedStats,
  ElementType,
  EnemyArchetype,
  EnemyTier,
  EquipSlot,
  EquipmentItem,
  FlaskItem,
  FlaskKind,
  GroundLoot,
  HudEnemyBossInfo,
  HudSnapshot,
  MinimapEntity,
  RareModifierId,
  SkillId,
  SkillSlotKey,
  SupportRuneId,
  WaystoneItem,
} from '../types';
import {
  ELEMENT_LABELS,
  RARE_MODIFIERS,
  getActById,
  getStageQuota,
} from '../data/acts';
import { getBossDefeatLines, getBossEncounterLine } from '../data/story';
import {
  CURRENCY_META,
  RARITY_META,
  generateEquipmentItem,
  generateWaystone,
} from '../data/items';
import { SKILLS, SKILL_SLOT_ORDER, computeSkillManaAndCd } from '../data/skills';
import {
  computeActEnemyBaseStats,
  computeMitigatedPlayerDamage,
  computePlayerHitDamage,
  getEligibleRareModifiersForAct,
} from '../combatMath';
import { sfx } from '../audio';
import {
  CharacterAppearance,
  SectorIndex16,
  SpriteDirectionIndex8,
  resolve16WayDirection,
  resolveCharacterAnimState,
  resolveCharacterAppearance,
  stepAngleToward,
} from '../characterAppearance';
import { renderArchivistRig } from './characterRenderer';
import { isActFloorTextureReady, preloadAllSprites } from './spriteRegistry';
import {
  EnvProp,
  bakeActTerrain,
  generateActProps,
  renderDistinctEnemy,
  renderEnvProps,
} from './entityRenderer';
import {
  SkillEffectInstance,
  renderPlayerBuffOverlays,
  renderShapedProjectile,
  renderSkillEffectInstance,
} from './skillEffectRenderer';
import {
  CameraTransform,
  computeBossEncounterSpawn,
  computeCameraTarget,
  computeCameraZoom,
  screenToWorldPoint,
} from './cameraMath';

interface Pillar {
  x: number;
  y: number;
  r: number;
}

interface EnemyEntity {
  id: string;
  bossDefId?: string;
  name: string;
  title?: string;
  tier: EnemyTier;
  role: EnemyArchetype['role'] | 'BOSS';
  element: ElementType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kbX: number;
  kbY: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  color: string;
  accentColor: string;
  modifiers: RareModifierId[];
  attackCd: number;
  specialCd: number;
  hitFlash: number;
  slowTimer: number;
  phase: 1 | 2;
  patterns?: BossPatternType[];
  phase2Patterns?: BossPatternType[];
  bossDef?: BossDefinition;
  chargeState?: {
    vx: number;
    vy: number;
    timeLeft: number;
  };
  walkPhase: number;
  facingX: 1 | -1;
  modTimer: number;
  fromRift?: boolean;
}

interface Projectile {
  id: string;
  fromPlayer: boolean;
  skillId?: SkillId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  element: ElementType;
  color: string;
  life: number;
  pierce: boolean;
  explodeRadius?: number;
  chainsLeft?: number;
  hitIds: Set<string>;
  critBonus?: number;
  supports?: SupportRuneId[];
  sourceName?: string;
  sourceTier?: EnemyTier;
}

interface TelegraphZone {
  id: string;
  fromPlayer: boolean;
  kind: 'CIRCLE' | 'LINE' | 'RING';
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  radius: number;
  width?: number;
  delay: number;
  elapsed: number;
  damage: number;
  element: ElementType;
  color: string;
  supports?: SupportRuneId[];
  sourceName: string;
  sourceTier: EnemyTier;
  spawnPool?: boolean;
  onDetonate?: () => void;
}

interface HazardPool {
  x: number;
  y: number;
  radius: number;
  dps: number;
  element: ElementType;
  color: string;
  life: number;
  maxLife: number;
  tickTimer: number;
  sourceName: string;
  sourceTier: EnemyTier;
}

interface VisualEffect {
  kind: 'SLASH' | 'RING' | 'CHAIN' | 'TEXT' | 'AFTERIMAGE' | 'PARTICLE' | 'NOVA';
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  angle?: number;
  radius?: number;
  maxRadius?: number;
  color: string;
  life: number;
  maxLife: number;
  text?: string;
  big?: boolean;
  vx?: number;
  vy?: number;
  points?: { x: number; y: number }[];
  dodgeProgress?: number;
}

interface AbyssalRiftEvent {
  x: number;
  y: number;
  state: 'IDLE' | 'ACTIVE' | 'COMPLETED';
  timeRemaining: number;
  kills: number;
  targetKills: number;
  spawnCd: number;
}

interface BloodAltarEvent {
  x: number;
  y: number;
  used: boolean;
}

export interface CombatCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGainXp: (rawXp: number, zoneRecommendedLevel: number) => void;
  onLootPicked: (loot: {
    item?: EquipmentItem;
    waystone?: WaystoneItem;
    gold?: number;
    currency?: { kind: keyof CraftingCurrencies; amount: number };
  }) => boolean;
  onKillRecorded: (tier: EnemyTier, bossDefId?: string) => void;
  onBossDefeated?: (info: {
    actId: number;
    tier: 'MID_BOSS' | 'ACT_BOSS';
    bossName: string;
    bossDefId?: string;
  }) => void;
  onPlayerDeath: (summary: DeathSummary) => void;
  onStageVictory: (info: { bossName?: string; bossDefId?: string; xpBonus: number; goldBonus: number }) => void;
  onFlaskChargesSync: (charges: number[]) => void;
}

const WORLD_W = 1900;
const WORLD_H = 1280;

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  // Layer 1: Offscreen Terrain & Persistent Decal Canvas
  private decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  private terrainTextureBaked = false;
  // Layer 3: Dynamic Darkness & Real-Time Light Radius Offscreen Canvas
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  private act: ActDefinition;
  private stage: ActStageType;
  private waystone: WaystoneItem | null;
  private stats: DerivedStats;
  private skillLoadout: Record<SkillSlotKey, SkillId>;
  private skillSupports: Record<SkillSlotKey, SupportRuneId[]>;
  private flasks: FlaskItem[];
  private callbacks: CombatCallbacks;

  private rafId: number | null = null;
  private lastTs = 0;
  private paused = false;
  private ended = false;
  private hudTimer = 0;
  private elapsedTime = 0;

  // AAA Game Feel micro-timers
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private perfectDodgeBuffTimer = 0;
  private chromaticTimer = 0;
  private heartbeatTimer = 0;

  // Directional screen shake
  private shakeTime = 0;
  private shakeMag = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;

  // Player live combat state
  private px = WORLD_W * 0.5;
  private py = WORLD_H * 0.5;
  private hp = 100;
  private mana = 50;
  private aimAngle = 0;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private usingTouchAim = false;
  private heldSkillLeft = false;
  private heldSkillRight = false;
  private canvasMoveTouchId: number | null = null;
  private canvasMoveOriginX = 0;
  private canvasMoveOriginY = 0;
  private canvasAttackTouchId: number | null = null;
  private lastHitFromX = 0;
  private lastHitFromY = -1;

  // Dodge state
  private dodgeTimer = 0;
  private dodgeDuration = 0.34;
  private dodgeCd = 0;
  private dodgeVx = 0;
  private dodgeVy = 0;
  private playerHitFlash = 0;

  // Buffs & Flask active timers
  private bloodRageTimer = 0;
  private aegisWardTimer = 0;
  private flaskBuffTimers: number[] = [0, 0, 0, 0];

  // Skill cooldowns
  private skillCds: Record<SkillSlotKey, number> = {
    LMB: 0,
    RMB: 0,
    Q: 0,
    E: 0,
    R: 0,
  };

  // World entities
  private pillars: Pillar[] = [];
  private envProps: EnvProp[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private telegraphs: TelegraphZone[] = [];
  private pools: HazardPool[] = [];
  private effects: VisualEffect[] = [];
  private skillEffects: SkillEffectInstance[] = [];
  private loots: GroundLoot[] = [];

  // Character visual & animation state
  private equipment: Record<EquipSlot, EquipmentItem | null>;
  private appearance: CharacterAppearance;
  private attackAnimTimer = 0;
  private attackAnimMax = 0.28;
  private castAnimTimer = 0;
  private castAnimMax = 0.34;
  private levelUpAnimTimer = 0;
  private levelUpAnimMax = 1.25;
  private drinkTimer = 0;
  private drinkFlaskKind: FlaskKind | null = null;
  private deathAnimTimer = 0;
  private isDying = false;
  private pendingDeathSummary: DeathSummary | null = null;
  private moveAngle = Math.PI * 0.5;
  private locomotionAngle = Math.PI * 0.5;
  private walkPhase = 0;
  private prevSector16: SectorIndex16 | null = 4;
  private prevDirIndex8: SpriteDirectionIndex8 | null = 2;
  private playerKbVx = 0;
  private playerKbVy = 0;
  private moveSpeedRatio = 0;
  private camZoom = 1.38;

  // Dynamic In-Zone Random Events
  private riftEvent: AbyssalRiftEvent | null = null;
  private altarEvent: BloodAltarEvent | null = null;

  // Stage pacing
  private killsInStage = 0;
  private quotaInStage = 20;
  private championsKilledInStage = 0;
  private spawnTimer = 0;
  private packCounter = 0;
  private portalActive = false;
  private portalX = WORLD_W * 0.5;
  private portalY = WORLD_H * 0.25;
  private combatLog: string[] = [];
  private statusWarning: string | null = null;
  private warningTimer = 0;

  // Camera
  private camX = WORLD_W * 0.5;
  private camY = WORLD_H * 0.5;

  private uid = 1;

  constructor(
    canvas: HTMLCanvasElement,
    actId: number,
    stage: ActStageType,
    stats: DerivedStats,
    skillLoadout: Record<SkillSlotKey, SkillId>,
    skillSupports: Record<SkillSlotKey, SupportRuneId[]>,
    flasks: FlaskItem[],
    callbacks: CombatCallbacks,
    waystone: WaystoneItem | null = null,
    equipment?: Record<EquipSlot, EquipmentItem | null>
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;

    // Layer 1 Offscreen Terrain & Decal Canvas
    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = WORLD_W;
    this.decalCanvas.height = WORLD_H;
    this.decalCtx = this.decalCanvas.getContext('2d')!;

    // Layer 3 Dynamic Darkness Canvas
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 640;
    this.lightCanvas.height = 360;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    this.act = getActById(waystone ? waystone.actId : actId);
    this.stage = waystone ? 'ACT_BOSS' : stage;
    this.waystone = waystone;
    this.stats = stats;
    this.skillLoadout = { ...skillLoadout };
    this.skillSupports = {
      LMB: [...skillSupports.LMB],
      RMB: [...skillSupports.RMB],
      Q: [...skillSupports.Q],
      E: [...skillSupports.E],
      R: [...skillSupports.R],
    };
    this.flasks = flasks.map((f) => ({ ...f }));
    this.callbacks = callbacks;
    this.equipment = equipment
      ? { ...equipment }
      : {
          weapon: null,
          helm: null,
          armor: null,
          gloves: null,
          boots: null,
          ring: null,
          amulet: null,
        };
    this.appearance = resolveCharacterAppearance({
      equipment: this.equipment,
      skillLoadout: this.skillLoadout,
      skillSupports: this.skillSupports,
    });

    this.hp = stats.maxHp;
    this.mana = stats.maxMana;
    this.quotaInStage = waystone ? 1 : getStageQuota(actId, stage);

    const isBossStage = this.stage === 'MID_BOSS' || this.stage === 'ACT_BOSS';
    const bossSpawn = computeBossEncounterSpawn(WORLD_W, WORLD_H);
    this.px = isBossStage ? bossSpawn.player.x : WORLD_W * 0.5;
    this.py = isBossStage ? bossSpawn.player.y : WORLD_H * 0.5;

    preloadAllSprites();
    this.buildArena();
    this.bakeStaticTerrainToLayer1();
    this.seedInitialEncounter();
    this.bindEvents();
    this.handleResize();
    const initialCam = computeCameraTarget({
      playerX: this.px,
      playerY: this.py,
      bossPos: isBossStage ? bossSpawn.boss : null,
      viewW: this.canvas.clientWidth || 1280,
      viewH: this.canvas.clientHeight || 720,
      zoom: this.camZoom,
    });
    this.camX = initialCam.x;
    this.camY = initialCam.y;
    this.pushHud(true);
  }

  private nextId(prefix: string): string {
    this.uid += 1;
    return `${prefix}_${this.uid}`;
  }

  private log(msg: string): void {
    this.combatLog = [msg, ...this.combatLog].slice(0, 6);
  }

  private warn(msg: string, duration = 3.2): void {
    this.statusWarning = msg;
    this.warningTimer = duration;
  }

  private hasWaystoneMod(id: WaystoneItem['mods'][number]['id']): boolean {
    return !!this.waystone?.mods.some((m) => m.id === id);
  }

  public updateStatsAndLoadout(
    stats: DerivedStats,
    skillLoadout: Record<SkillSlotKey, SkillId>,
    skillSupports: Record<SkillSlotKey, SupportRuneId[]>,
    flasks: FlaskItem[],
    equipment?: Record<EquipSlot, EquipmentItem | null>
  ): void {
    const hpRatio = this.stats.maxHp > 0 ? this.hp / this.stats.maxHp : 1;
    const mpRatio = this.stats.maxMana > 0 ? this.mana / this.stats.maxMana : 1;
    this.stats = stats;
    this.skillLoadout = { ...skillLoadout };
    this.skillSupports = {
      LMB: [...skillSupports.LMB],
      RMB: [...skillSupports.RMB],
      Q: [...skillSupports.Q],
      E: [...skillSupports.E],
      R: [...skillSupports.R],
    };
    if (equipment) {
      this.equipment = { ...equipment };
    }
    this.appearance = resolveCharacterAppearance({
      equipment: this.equipment,
      skillLoadout: this.skillLoadout,
      skillSupports: this.skillSupports,
    });
    this.flasks = flasks.map((f, idx) => ({
      ...f,
      currentCharges: Math.min(f.maxCharges, this.flasks[idx]?.currentCharges ?? f.currentCharges),
    }));
    this.hp = Math.min(stats.maxHp, Math.max(1, Math.round(stats.maxHp * hpRatio)));
    this.mana = stats.maxMana > 0 ? Math.min(stats.maxMana, Math.round(stats.maxMana * mpRatio)) : 0;
    this.pushHud(true);
  }

  public triggerLevelUpEffect(): void {
    this.levelUpAnimTimer = this.levelUpAnimMax;
    this.effects.push({
      kind: 'NOVA',
      x: this.px,
      y: this.py,
      radius: 18,
      maxRadius: 135,
      color: '#FDE047',
      life: 0.48,
      maxLife: 0.48,
    });
  }

  private getCameraTransform(shakeX = 0, shakeY = 0): CameraTransform {
    const viewW = this.canvas.clientWidth || 1280;
    const viewH = this.canvas.clientHeight || 720;
    this.camZoom = computeCameraZoom(viewW, viewH);
    return {
      camX: this.camX,
      camY: this.camY,
      zoom: this.camZoom,
      viewW,
      viewH,
      shakeX,
      shakeY,
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) {
      this.keys.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.heldSkillLeft = false;
      this.heldSkillRight = false;
      this.canvasMoveTouchId = null;
      this.canvasAttackTouchId = null;
      sfx.setLowHpFilter(false);
    } else {
      this.lastTs = performance.now();
    }
  }

  public setTouchMoveVector(vx: number, vy: number): void {
    const mag = Math.hypot(vx, vy);
    if (mag <= 0.04) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      return;
    }
    const clamped = Math.min(1, mag);
    this.touchMoveX = (vx / mag) * clamped;
    this.touchMoveY = (vy / mag) * clamped;
    this.usingTouchAim = true;
  }

  public setHeldSkill(slot: 'LMB' | 'RMB', held: boolean): void {
    if (slot === 'LMB') this.heldSkillLeft = held;
    else this.heldSkillRight = held;
    if (held) {
      this.usingTouchAim = true;
      if (!this.paused && !this.ended) {
        this.autoAimNearestEnemy();
        this.castSkill(slot);
      }
    }
  }

  private autoAimNearestEnemy(maxRange = 620): boolean {
    const rect = this.canvas.getBoundingClientRect();
    let best: EnemyEntity | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d > maxRange) continue;
      const priorityBias = e.role === 'BOSS' ? -55 : e.tier === 'RARE' ? -30 : 0;
      const score = d + priorityBias;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (best) {
      this.aimAngle = Math.atan2(best.y - this.py, best.x - this.px);
      this.mouseScreenX = (best.x - this.camX) * this.camZoom + rect.width * 0.5;
      this.mouseScreenY = (best.y - this.camY) * this.camZoom + rect.height * 0.5;
      return true;
    }
    if (Math.hypot(this.touchMoveX, this.touchMoveY) > 0.08) {
      this.aimAngle = Math.atan2(this.touchMoveY, this.touchMoveX);
    }
    this.mouseScreenX = (this.px + Math.cos(this.aimAngle) * 220 - this.camX) * this.camZoom + rect.width * 0.5;
    this.mouseScreenY = (this.py + Math.sin(this.aimAngle) * 220 - this.camY) * this.camZoom + rect.height * 0.5;
    return false;
  }

  public triggerFlask(index: number): void {
    if (this.paused || this.ended) return;
    const flask = this.flasks[index];
    if (!flask) return;
    if (flask.currentCharges < flask.chargesPerUse) {
      this.warn(`${flask.name} 충전량이 부족합니다 (적 처치 시 충전)`, 1.5);
      return;
    }
    if (flask.kind === 'LIFE' && this.hp >= this.stats.maxHp) return;
    if (flask.kind === 'MANA' && (this.stats.keystones.bloodMagic || this.mana >= this.stats.maxMana)) {
      return;
    }

    flask.currentCharges -= flask.chargesPerUse;
    sfx.play('flask');
    this.drinkTimer = 0.55;
    this.drinkFlaskKind = flask.kind;

    if (flask.kind === 'LIFE' && flask.healAmount) {
      const gained = Math.min(this.stats.maxHp - this.hp, flask.healAmount);
      this.hp += gained;
      this.spawnText(this.px, this.py - 28, `+${Math.round(gained)} HP`, '#EF4444', false);
    } else if (flask.kind === 'MANA' && flask.manaAmount) {
      const gained = Math.min(this.stats.maxMana - this.mana, flask.manaAmount);
      this.mana += gained;
      this.spawnText(this.px, this.py - 28, `+${Math.round(gained)} MP`, '#60A5FA', false);
    } else if (flask.durationSec) {
      this.flaskBuffTimers[index] = flask.durationSec;
      this.spawnText(
        this.px,
        this.py - 32,
        flask.kind === 'QUICKSILVER' ? '수은 가속!' : '화강암 방벽!',
        '#FACC15',
        false
      );
    }

    this.callbacks.onFlaskChargesSync(this.flasks.map((f) => f.currentCharges));
  }

  public triggerSkillSlot(slot: SkillSlotKey, useAutoAim = false): void {
    if (this.paused || this.ended) return;
    if (useAutoAim || this.usingTouchAim) {
      this.autoAimNearestEnemy();
    }
    this.castSkill(slot);
  }

  public triggerDodge(): void {
    if (this.paused || this.ended) return;
    this.performDodge();
  }

  public interactOrPickup(): void {
    if (this.paused || this.ended) return;

    // 1. Check nearby Loot first
    let bestIdx = -1;
    let bestDist = 115;
    for (let i = 0; i < this.loots.length; i++) {
      const l = this.loots[i];
      const d = Math.hypot(l.x - this.px, l.y - this.py);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1) {
      this.collectLootAtIndex(bestIdx);
      return;
    }

    // 2. Check Abyssal Rift interaction
    if (
      this.riftEvent &&
      this.riftEvent.state === 'IDLE' &&
      Math.hypot(this.riftEvent.x - this.px, this.riftEvent.y - this.py) < 92
    ) {
      this.activateAbyssalRift();
      return;
    }

    // 3. Check Blood Altar interaction (grants free Blood Relic + Chaos Crystal!)
    if (
      this.altarEvent &&
      !this.altarEvent.used &&
      Math.hypot(this.altarEvent.x - this.px, this.altarEvent.y - this.py) < 92
    ) {
      this.activateBloodAltar();
      return;
    }

    // 4. Check Portal
    if (this.portalActive && Math.hypot(this.portalX - this.px, this.portalY - this.py) < 92) {
      this.completeExplorationStage();
    }
  }

  public enterPortalIfReady(): void {
    if (this.portalActive && !this.ended) {
      this.completeExplorationStage();
    }
  }

  public start(): void {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused && !this.ended) {
        if (this.isDying) {
          this.deathAnimTimer += rawDt;
          this.updateEffects(rawDt);
          if (this.deathAnimTimer >= 0.78 && this.pendingDeathSummary) {
            const summary = this.pendingDeathSummary;
            this.pendingDeathSummary = null;
            this.ended = true;
            this.callbacks.onPlayerDeath(summary);
          }
        } else if (this.hitstopTimer > 0) {
          this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
        } else {
          // Perfect Dodge Brief Slow-Motion (timeScale = 0.28)
          let timeScale = 1.0;
          if (this.slowMoTimer > 0) {
            this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
            timeScale = 0.28;
          }
          this.update(rawDt * timeScale, rawDt);
        }
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    sfx.setLowHpFilter(false);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  // ==================== LAYER 1: PERSISTENT TERRAIN & DECALS ====================

  private bakeStaticTerrainToLayer1(): void {
    this.terrainTextureBaked = bakeActTerrain(this.decalCtx, this.act, WORLD_W, WORLD_H);
  }

  private stampDecal(
    x: number,
    y: number,
    kind: 'BLOOD' | 'SCORCH' | 'FROST' | 'CHAOS' | 'BONES',
    scale = 1
  ): void {
    const ctx = this.decalCtx;
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'BLOOD') {
      ctx.fillStyle = 'rgba(110, 14, 22, 0.42)';
      for (let i = 0; i < 4; i++) {
        const ox = (Math.random() - 0.5) * 26 * scale;
        const oy = (Math.random() - 0.5) * 26 * scale;
        const r = (4 + Math.random() * 9) * scale;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'SCORCH') {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 38 * scale);
      grad.addColorStop(0, 'rgba(10, 6, 4, 0.58)');
      grad.addColorStop(0.6, 'rgba(65, 22, 10, 0.24)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 38 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'FROST') {
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.24)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 26 * scale, Math.sin(a) * 26 * scale);
        ctx.stroke();
      }
    } else if (kind === 'CHAOS') {
      ctx.fillStyle = 'rgba(88, 28, 135, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 24 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'BONES') {
      ctx.strokeStyle = 'rgba(205, 196, 180, 0.34)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI;
        const ox = (Math.random() - 0.5) * 22 * scale;
        const oy = (Math.random() - 0.5) * 22 * scale;
        ctx.beginPath();
        ctx.moveTo(ox - Math.cos(a) * 7, oy - Math.sin(a) * 7);
        ctx.lineTo(ox + Math.cos(a) * 7, oy + Math.sin(a) * 7);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private buildArena(): void {
    this.pillars = [];
    const isBoss = this.stage === 'MID_BOSS' || this.stage === 'ACT_BOSS';
    if (isBoss) {
      const cx = WORLD_W * 0.5;
      const cy = WORLD_H * 0.5;
      const dx = 310;
      const dy = 210;
      this.pillars.push(
        { x: cx - dx, y: cy - dy, r: 40 },
        { x: cx + dx, y: cy - dy, r: 40 },
        { x: cx - dx, y: cy + dy, r: 40 },
        { x: cx + dx, y: cy + dy, r: 40 }
      );
    } else {
      const count = 12;
      let seed = this.act.id * 911 + (this.stage === 'DEPTHS' ? 47 : 13);
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < count; i++) {
        const x = 220 + rand() * (WORLD_W - 440);
        const y = 200 + rand() * (WORLD_H - 400);
        if (Math.hypot(x - WORLD_W * 0.5, y - WORLD_H * 0.5) < 190) continue;
        if (Math.hypot(x - this.portalX, y - this.portalY) < 140) continue;
        this.pillars.push({ x, y, r: 30 + rand() * 18 });
      }
    }
    this.envProps = generateActProps(this.act.id, WORLD_W, WORLD_H, this.pillars);
  }

  private seedInitialEncounter(): void {
    if (this.stage === 'MID_BOSS' || this.stage === 'ACT_BOSS') {
      const def = this.stage === 'MID_BOSS' ? this.act.midBoss : this.act.actBoss;
      this.spawnBoss(def);
      sfx.play('bossWarn');
      if (this.waystone) {
        this.warn(`성유물함 변이 결전 (T${this.waystone.tier}): 우버 ${def.name} 출현!`, 4.5);
        this.log(`차원석 속성: ${this.waystone.mods.map((m) => m.label).join(' · ')}`);
      } else {
        this.warn(`${def.name} — ${def.title} 출현!`, 4.0);
        this.log(`“${getBossEncounterLine(this.act.id, def.tier)}”`);
      }
    } else {
      // Spawn initial packs including guaranteed Champion pack within first 30 seconds!
      this.spawnEnemyPack('NORMAL');
      this.spawnEnemyPack('CHAMPION');
      this.spawnEnemyPack(this.stage === 'DEPTHS' ? 'RARE' : 'NORMAL');

      // Spawn Dynamic In-Zone Events: Abyssal Rift + Blood Altar!
      this.riftEvent = {
        x: WORLD_W * 0.28 + Math.random() * 140,
        y: WORLD_H * 0.42 + Math.random() * 180,
        state: 'IDLE',
        timeRemaining: 22,
        kills: 0,
        targetKills: 12,
        spawnCd: 0.4,
      };
      this.altarEvent = {
        x: WORLD_W * 0.72 - Math.random() * 120,
        y: WORLD_H * 0.56 + Math.random() * 140,
        used: false,
      };

      this.log(`액트 ${this.act.id} ${this.act.name} 진입. 적을 처치하거나 심연의 균열을 개방하십시오.`);
    }
  }

  private activateAbyssalRift(): void {
    if (!this.riftEvent || this.riftEvent.state !== 'IDLE') return;
    this.riftEvent.state = 'ACTIVE';
    sfx.play('riftStart');
    this.triggerShake(0.35, 10, 0, -1);
    this.warn('심연의 균열 개방! 22초 동안 쏟아지는 광기의 무리를 처치하십시오!', 4.2);
    this.log('★ 돌발 이벤트: 심연의 균열이 열렸습니다!');
    for (let i = 0; i < 2; i++) {
      this.spawnEnemyPack(i === 0 ? 'CHAMPION' : 'NORMAL', this.riftEvent.x, this.riftEvent.y, true);
    }
  }

  private activateBloodAltar(): void {
    if (!this.altarEvent || this.altarEvent.used) return;
    this.altarEvent.used = true;
    sfx.play('lootUnique');
    this.triggerShake(0.22, 6, 0, -1);
    this.stampDecal(this.altarEvent.x, this.altarEvent.y, 'BLOOD', 1.8);
    this.warn('타락의 제단 봉헌 완료! 핏빛 성유물과 희귀 보상이 강림했습니다!', 3.6);
    this.log('★ 타락의 제단에서 핏빛 성유물을 획득했습니다.');
    this.loots.push({
      id: this.nextId('relic'),
      x: this.altarEvent.x + 20,
      y: this.altarEvent.y + 16,
      currency: { kind: 'bloodRelics', amount: 1 },
      spawnTime: this.elapsedTime,
    });
    this.loots.push({
      id: this.nextId('altar_itm'),
      x: this.altarEvent.x - 24,
      y: this.altarEvent.y + 12,
      item: generateEquipmentItem(this.act.id, 'RARE', 'RARE', undefined, this.getTotalRarityBonus()),
      spawnTime: this.elapsedTime,
    });
  }

  private getTotalRarityBonus(): number {
    return (this.waystone?.rarityBonusPct ?? 0) + this.stats.legacyRarityBonusPct;
  }

  private getActBaseStats(): { hp: number; dmg: number; xp: number } {
    return computeActEnemyBaseStats(this.act.id, this.stage, this.waystone);
  }

  private spawnBoss(def: BossDefinition): void {
    const base = this.getActBaseStats();
    const uberMult = this.waystone ? 1 + this.waystone.tier * 0.16 : 1.0;
    const maxHp = Math.round(base.hp * def.hpMultiplier * uberMult);
    const damage = Math.round(base.dmg * def.damageMultiplier);
    const hasteMult = this.hasWaystoneMod('enemy_haste') ? 1.25 : 1.0;
    const startPhase2 = this.hasWaystoneMod('uber_boss');

    const bossSpawn = computeBossEncounterSpawn(WORLD_W, WORLD_H);
    const boss: EnemyEntity = {
      id: this.nextId('boss'),
      bossDefId: def.id,
      name: this.waystone ? `우버 ${def.name}` : def.name,
      title: def.title,
      tier: def.tier,
      role: 'BOSS',
      element: def.element,
      x: bossSpawn.boss.x,
      y: bossSpawn.boss.y,
      vx: 0,
      vy: 0,
      kbX: 0,
      kbY: 0,
      radius: def.radius,
      hp: maxHp,
      maxHp,
      damage,
      speed: def.speed * hasteMult,
      color: def.color,
      accentColor: def.accentColor,
      modifiers: [],
      attackCd: 1.4,
      specialCd: 2.0,
      hitFlash: 0,
      slowTimer: 0,
      phase: startPhase2 ? 2 : 1,
      patterns: def.patterns,
      phase2Patterns: def.phase2Patterns,
      bossDef: def,
      walkPhase: 0,
      facingX: this.px < bossSpawn.boss.x ? -1 : 1,
      modTimer: 0,
    };
    this.enemies.push(boss);
  }

  private spawnEnemyPack(
    forcedTier?: 'NORMAL' | 'CHAMPION' | 'RARE',
    nearX?: number,
    nearY?: number,
    fromRift = false
  ): void {
    this.packCounter += 1;
    const base = this.getActBaseStats();
    const tier: 'NORMAL' | 'CHAMPION' | 'RARE' =
      forcedTier ??
      (this.packCounter % 5 === 0
        ? 'RARE'
        : this.packCounter % 3 === 0
        ? 'CHAMPION'
        : 'NORMAL');

    let cx = nearX ?? WORLD_W * 0.5;
    let cy = nearY ?? WORLD_H * 0.5;
    if (nearX === undefined) {
      for (let tries = 0; tries < 14; tries++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 340 + Math.random() * 280;
        const tx = Math.max(120, Math.min(WORLD_W - 120, this.px + Math.cos(angle) * dist));
        const ty = Math.max(120, Math.min(WORLD_H - 120, this.py + Math.sin(angle) * dist));
        if (!this.collidesPillar(tx, ty, 36)) {
          cx = tx;
          cy = ty;
          break;
        }
      }
    }

    const arch = this.act.enemies[Math.floor(Math.random() * this.act.enemies.length)];
    const wsHaste = this.hasWaystoneMod('enemy_haste') ? 1.25 : 1.0;

    const eligibleMods = getEligibleRareModifiersForAct(this.act.id);

    if (tier === 'RARE') {
      const modCount = this.act.id >= 6 ? 3 : this.act.id >= 3 ? 2 : 1;
      const mods = [...eligibleMods]
        .sort(() => Math.random() - 0.5)
        .slice(0, modCount);
      const rareHp = Math.round(base.hp * arch.hpScale * 3.8);
      const rareDmg = Math.round(base.dmg * arch.dmgScale * 1.45);
      const speedMult = (mods.includes('hasted') ? 1.35 : 1.0) * wsHaste;

      this.enemies.push({
        id: this.nextId('rare'),
        name: `희귀 ${arch.name}`,
        tier: 'RARE',
        role: arch.role,
        element: arch.element,
        x: cx,
        y: cy,
        vx: 0,
        vy: 0,
        kbX: 0,
        kbY: 0,
        radius: arch.radius + 7,
        hp: rareHp,
        maxHp: rareHp,
        damage: rareDmg,
        speed: arch.speed * speedMult,
        color: arch.color,
        accentColor: '#FACC15',
        modifiers: mods,
        attackCd: 1.0,
        specialCd: 2.5,
        hitFlash: 0,
        slowTimer: 0,
        phase: 1,
        walkPhase: Math.random() * Math.PI * 2,
        facingX: this.px < cx ? -1 : 1,
        modTimer: 2.6,
        fromRift,
      });

      this.log(
        `희귀 엘리트 출현: ${arch.name} (${mods.map((m) => RARE_MODIFIERS[m].name).join(', ')})`
      );
      for (let i = 0; i < 2; i++) {
        this.spawnSingleEnemy(arch, 'NORMAL', cx + (i === 0 ? -42 : 42), cy + 32, [], fromRift);
      }
      return;
    }

    if (tier === 'CHAMPION') {
      const mod = eligibleMods[Math.floor(Math.random() * eligibleMods.length)];
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        this.spawnSingleEnemy(
          arch,
          'CHAMPION',
          cx + Math.cos(ang) * 44,
          cy + Math.sin(ang) * 44,
          [mod],
          fromRift
        );
      }
      this.log(`챔피언 무리 조우: ${arch.name} (${RARE_MODIFIERS[mod].name})`);
      return;
    }

    const packSize = 4 + (Math.random() < 0.45 ? 1 : 0);
    for (let i = 0; i < packSize; i++) {
      const ang = (i / packSize) * Math.PI * 2 + Math.random() * 0.4;
      this.spawnSingleEnemy(
        arch,
        'NORMAL',
        cx + Math.cos(ang) * 40,
        cy + Math.sin(ang) * 40,
        [],
        fromRift
      );
    }
  }

  private spawnSingleEnemy(
    arch: EnemyArchetype,
    tier: 'NORMAL' | 'CHAMPION',
    x: number,
    y: number,
    modifiers: RareModifierId[],
    fromRift = false
  ): void {
    const base = this.getActBaseStats();
    const isChamp = tier === 'CHAMPION';
    const maxHp = Math.round(base.hp * arch.hpScale * (isChamp ? 2.15 : 1.0));
    const damage = Math.round(base.dmg * arch.dmgScale * (isChamp ? 1.24 : 1.0));
    const wsHaste = this.hasWaystoneMod('enemy_haste') ? 1.25 : 1.0;
    const speedMult = (modifiers.includes('hasted') ? 1.32 : 1.0) * wsHaste;

    this.enemies.push({
      id: this.nextId(isChamp ? 'champ' : 'mob'),
      name: isChamp ? `챔피언 ${arch.name}` : arch.name,
      tier,
      role: arch.role,
      element: arch.element,
      x: Math.max(70, Math.min(WORLD_W - 70, x)),
      y: Math.max(70, Math.min(WORLD_H - 70, y)),
      vx: 0,
      vy: 0,
      kbX: 0,
      kbY: 0,
      radius: arch.radius + (isChamp ? 3 : 0),
      hp: maxHp,
      maxHp,
      damage,
      speed: arch.speed * speedMult,
      color: arch.color,
      accentColor: isChamp ? '#3B82F6' : arch.color,
      modifiers,
      attackCd: 0.7 + Math.random() * 0.6,
      specialCd: 2.2 + Math.random() * 1.4,
      hitFlash: 0,
      slowTimer: 0,
      phase: 1,
      walkPhase: Math.random() * Math.PI * 2,
      facingX: this.px < x ? -1 : 1,
      modTimer: 3.2 + Math.random() * 1.5,
      fromRift,
    });
  }

  private update(dt: number, rawDt: number): void {
    this.elapsedTime += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - rawDt);
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - rawDt);
    if (this.chromaticTimer > 0) this.chromaticTimer = Math.max(0, this.chromaticTimer - rawDt);
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
    if (this.levelUpAnimTimer > 0) this.levelUpAnimTimer = Math.max(0, this.levelUpAnimTimer - rawDt);
    if (this.drinkTimer > 0) {
      this.drinkTimer = Math.max(0, this.drinkTimer - rawDt);
      if (this.drinkTimer <= 0) this.drinkFlaskKind = null;
    }
    if (this.perfectDodgeBuffTimer > 0) {
      this.perfectDodgeBuffTimer = Math.max(0, this.perfectDodgeBuffTimer - dt);
    }
    if (this.warningTimer > 0) {
      this.warningTimer -= rawDt;
      if (this.warningTimer <= 0) this.statusWarning = null;
    }

    // Low-HP Crisis Audio Filter & Abyssal Pulse Heartbeat (HP <= 25%)
    const lowHpPulse = this.hp > 0 && this.hp <= this.stats.maxHp * 0.25;
    sfx.setLowHpFilter(lowHpPulse);
    if (lowHpPulse) {
      this.heartbeatTimer -= rawDt;
      if (this.heartbeatTimer <= 0) {
        sfx.play('heartbeat');
        this.heartbeatTimer = 0.85;
      }
    }

    // Cooldowns & buffs (Abyssal Pulse accelerates dodge cooldown recovery by +30%!)
    const dodgeRecoveryRate = lowHpPulse ? 1.3 : 1.0;
    if (this.dodgeCd > 0) this.dodgeCd = Math.max(0, this.dodgeCd - dt * dodgeRecoveryRate);
    if (this.bloodRageTimer > 0) this.bloodRageTimer = Math.max(0, this.bloodRageTimer - dt);
    if (this.aegisWardTimer > 0) this.aegisWardTimer = Math.max(0, this.aegisWardTimer - dt);
    for (let i = 0; i < this.flaskBuffTimers.length; i++) {
      if (this.flaskBuffTimers[i] > 0) {
        this.flaskBuffTimers[i] = Math.max(0, this.flaskBuffTimers[i] - dt);
      }
    }
    SKILL_SLOT_ORDER.forEach((slot) => {
      if (this.skillCds[slot] > 0) {
        this.skillCds[slot] = Math.max(0, this.skillCds[slot] - dt);
      }
    });

    // Passive HP & Mana regeneration
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.hpRegen * dt);
    if (!this.stats.keystones.bloodMagic) {
      this.mana = Math.min(this.stats.maxMana, this.mana + this.stats.manaRegen * dt);
    }

    // Update world aim angle from screen mouse or touch auto-aim
    if (this.usingTouchAim && !this.mouseDownLeft && !this.mouseDownRight) {
      if (this.heldSkillLeft || this.heldSkillRight) {
        this.autoAimNearestEnemy();
      } else if (Math.hypot(this.touchMoveX, this.touchMoveY) > 0.08) {
        if (!this.autoAimNearestEnemy(440)) {
          this.aimAngle = Math.atan2(this.touchMoveY, this.touchMoveX);
        }
      }
    } else {
      const cam = this.getCameraTransform();
      const worldMouse = screenToWorldPoint(this.mouseScreenX, this.mouseScreenY, cam);
      this.aimAngle = Math.atan2(worldMouse.y - this.py, worldMouse.x - this.px);
    }

    // Player movement & dodge
    this.updatePlayerMovement(dt);
    this.updateAutoPickupCurrencyAndGold();

    // Held primary/secondary attacks (Mouse or Touch Hold)
    if (this.mouseDownLeft || this.heldSkillLeft) this.castSkill('LMB');
    if (this.mouseDownRight || this.heldSkillRight) this.castSkill('RMB');

    // Abyssal Rift Event Tick
    if (this.riftEvent && this.riftEvent.state === 'ACTIVE') {
      this.riftEvent.timeRemaining -= dt;
      this.riftEvent.spawnCd -= dt;
      if (this.riftEvent.spawnCd <= 0 && this.enemies.length < 22) {
        this.spawnEnemyPack(
          Math.random() < 0.45 ? 'CHAMPION' : 'NORMAL',
          this.riftEvent.x + (Math.random() - 0.5) * 160,
          this.riftEvent.y + (Math.random() - 0.5) * 160,
          true
        );
        this.riftEvent.spawnCd = 3.2;
      }
      if (this.riftEvent.kills >= this.riftEvent.targetKills || this.riftEvent.timeRemaining <= 0) {
        const won = this.riftEvent.kills >= this.riftEvent.targetKills;
        this.riftEvent.state = 'COMPLETED';
        if (won) {
          sfx.play('lootUnique');
          this.triggerShake(0.3, 9, 0, -1);
          this.warn('심연의 균열 제압 성공! 희귀 장비와 제작 파편이 쏟아집니다!', 4.2);
          this.log('★ 심연의 균열 완료 — 대량 전리품 보상!');
          this.spawnRiftRewardExplosion(this.riftEvent.x, this.riftEvent.y);
        } else {
          this.warn('심연의 균열이 닫혔습니다.', 2.5);
        }
      }
    }

    // Exploration stage spawning
    if (this.stage === 'OUTSKIRTS' || this.stage === 'DEPTHS') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < 16 && !this.portalActive) {
        this.spawnEnemyPack();
        this.spawnTimer = 4.2;
      }
      if (!this.portalActive && this.killsInStage >= this.quotaInStage) {
        this.portalActive = true;
        sfx.play('victory');
        this.warn('차원문이 열렸습니다! 황금 차원문으로 이동하거나 상단 버튼으로 진입하세요.', 5.0);
        this.log('구역 정화 완료 — 다음 관문 차원문 개방!');
      }
      if (
        this.portalActive &&
        Math.hypot(this.px - this.portalX, this.py - this.portalY) < 42
      ) {
        this.completeExplorationStage();
        return;
      }
    }

    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateTelegraphs(dt);
    this.updatePools(dt);
    this.updateEffects(dt);

    // Smooth camera follow (blends toward active boss so boss stays in frame)
    const activeBoss = this.enemies.find((e) => e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS');
    const viewW = this.canvas.clientWidth || 1280;
    const viewH = this.canvas.clientHeight || 720;
    this.camZoom = computeCameraZoom(viewW, viewH);
    const camTarget = computeCameraTarget({
      playerX: this.px,
      playerY: this.py,
      bossPos: activeBoss ? { x: activeBoss.x, y: activeBoss.y } : null,
      viewW,
      viewH,
      zoom: this.camZoom,
    });
    const lerp = 1 - Math.exp(-8.5 * rawDt);
    this.camX += (camTarget.x - this.camX) * lerp;
    this.camY += (camTarget.y - this.camY) * lerp;

    // Throttled HUD sync (~20Hz)
    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.05) {
      this.hudTimer = 0;
      this.pushHud(false);
    }
  }

  private spawnRiftRewardExplosion(rx: number, ry: number): void {
    for (let i = 0; i < 2; i++) {
      this.loots.push({
        id: this.nextId('rift_eq'),
        x: rx + (Math.random() - 0.5) * 90,
        y: ry + (Math.random() - 0.5) * 90,
        item: generateEquipmentItem(
          this.act.id,
          i === 0 ? 'MID_BOSS' : 'RARE',
          undefined,
          undefined,
          this.getTotalRarityBonus() + 65
        ),
        spawnTime: this.elapsedTime,
      });
    }
    this.loots.push({
      id: this.nextId('rift_c1'),
      x: rx + 26,
      y: ry - 18,
      currency: { kind: 'chaosShards', amount: 2 },
      spawnTime: this.elapsedTime,
    });
    this.loots.push({
      id: this.nextId('rift_c2'),
      x: rx - 28,
      y: ry + 20,
      currency: { kind: 'regalShards', amount: 2 },
      spawnTime: this.elapsedTime,
    });
    if (this.act.id >= 6 || Math.random() < 0.35) {
      this.loots.push({
        id: this.nextId('rift_ws'),
        x: rx,
        y: ry + 32,
        waystone: generateWaystone(Math.max(1, Math.ceil(this.act.id / 2))),
        spawnTime: this.elapsedTime,
      });
    }
  }

  private getEffectiveMoveSpeed(): number {
    let bonus = 1;
    if (this.bloodRageTimer > 0) bonus += 0.15;
    if (this.flaskBuffTimers[2] > 0) bonus += 0.35;
    return this.stats.moveSpeed * bonus;
  }

  private getEffectiveAttackSpeed(): number {
    let mult = this.stats.attackSpeed;
    if (this.bloodRageTimer > 0) mult *= 1.3;
    return mult;
  }

  private updatePlayerMovement(dt: number): void {
    const playerRadius = 16;
    if (Math.hypot(this.playerKbVx, this.playerKbVy) > 3) {
      this.moveEntityWithCollisions(this.playerKbVx * dt, this.playerKbVy * dt, playerRadius);
      const kbDecay = Math.exp(-14 * dt);
      this.playerKbVx *= kbDecay;
      this.playerKbVy *= kbDecay;
    } else {
      this.playerKbVx = 0;
      this.playerKbVy = 0;
    }

    if (this.dodgeTimer > 0) {
      const prevX = this.px;
      const prevY = this.py;
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      this.moveSpeedRatio = 1.4;
      this.moveAngle = Math.atan2(this.dodgeVy, this.dodgeVx);
      this.locomotionAngle = stepAngleToward(this.locomotionAngle, this.moveAngle, 26 * dt);
      this.moveEntityWithCollisions(this.dodgeVx * dt, this.dodgeVy * dt, playerRadius);
      const dodgeMoved = Math.hypot(this.px - prevX, this.py - prevY);
      this.walkPhase = (this.walkPhase + dodgeMoved / 20.5) % 8;
      const resolved = resolve16WayDirection(
        this.locomotionAngle,
        this.prevSector16,
        this.prevDirIndex8
      );
      this.prevSector16 = resolved.sector16;
      this.prevDirIndex8 = resolved.primary.dirIndex8;
      if (Math.random() < 0.72) {
        this.effects.push({
          kind: 'AFTERIMAGE',
          x: this.px,
          y: this.py,
          angle: this.locomotionAngle,
          radius: playerRadius,
          color: this.chromaticTimer > 0 ? '#38BDF8' : '#E5C77B',
          life: 0.26,
          maxLife: 0.26,
          dodgeProgress: 1 - this.dodgeTimer / this.dodgeDuration,
        });
      }
      return;
    }

    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    if (ix !== 0 || iy !== 0) {
      const prevX = this.px;
      const prevY = this.py;
      const len = Math.hypot(ix, iy);
      const analogScale = Math.min(1, len);
      const spd = this.getEffectiveMoveSpeed() * analogScale;
      this.moveAngle = Math.atan2(iy, ix);
      this.locomotionAngle = stepAngleToward(this.locomotionAngle, this.moveAngle, 18 * dt);
      this.moveEntityWithCollisions((ix / len) * spd * dt, (iy / len) * spd * dt, playerRadius);
      const actualMoved = Math.hypot(this.px - prevX, this.py - prevY);
      const actualSpeed = dt > 0.0001 ? actualMoved / dt : 0;
      this.moveSpeedRatio = Math.min(
        1.4,
        actualSpeed / Math.max(120, this.stats.moveSpeed)
      );
      this.walkPhase = (this.walkPhase + actualMoved / 20.5) % 8;
      const resolved = resolve16WayDirection(
        this.locomotionAngle,
        this.prevSector16,
        this.prevDirIndex8
      );
      this.prevSector16 = resolved.sector16;
      this.prevDirIndex8 = resolved.primary.dirIndex8;
    } else {
      this.moveSpeedRatio = 0;
    }
  }

  private updateAutoPickupCurrencyAndGold(): void {
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const l = this.loots[i];
      if (l.item || l.waystone) continue;
      if (Math.hypot(l.x - this.px, l.y - this.py) <= 62) {
        this.collectLootAtIndex(i);
      }
    }
  }

  private moveEntityWithCollisions(dx: number, dy: number, radius: number): void {
    let nx = Math.max(radius + 26, Math.min(WORLD_W - radius - 26, this.px + dx));
    let ny = Math.max(radius + 26, Math.min(WORLD_H - radius - 26, this.py + dy));

    for (const p of this.pillars) {
      const dist = Math.hypot(nx - p.x, ny - p.y);
      const minDist = radius + p.r;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        nx += ((nx - p.x) / dist) * push;
        ny += ((ny - p.y) / dist) * push;
      }
    }
    this.px = nx;
    this.py = ny;
  }

  private collidesPillar(x: number, y: number, r: number): boolean {
    for (const p of this.pillars) {
      if (Math.hypot(x - p.x, y - p.y) < p.r + r) return true;
    }
    return false;
  }

  /**
   * Detects if an imminent lethal threat (projectile, detonating telegraph, or charging enemy)
   * is within 0.18s of striking the Exile — triggering AAA Perfect Dodge (Just Dodge)!
   */
  private isThreatImminent(): boolean {
    for (const p of this.projectiles) {
      if (p.fromPlayer) continue;
      if (Math.hypot(p.x - this.px, p.y - this.py) < 76) return true;
    }
    for (const tg of this.telegraphs) {
      if (tg.fromPlayer) continue;
      const timeLeft = tg.delay - tg.elapsed;
      if (timeLeft <= 0.24 && timeLeft >= 0) {
        if (tg.kind === 'CIRCLE' && Math.hypot(this.px - tg.x, this.py - tg.y) <= tg.radius + 20) {
          return true;
        }
        if (tg.kind === 'LINE' && tg.tx !== undefined && tg.ty !== undefined) {
          if (pointToSegmentDist(this.px, this.py, tg.x, tg.y, tg.tx, tg.ty) <= (tg.width ?? 40) * 0.6 + 18) {
            return true;
          }
        }
      }
    }
    for (const e of this.enemies) {
      if (e.chargeState && Math.hypot(e.x - this.px, e.y - this.py) < e.radius + 78) return true;
      if (e.attackCd <= 0.18 && Math.hypot(e.x - this.px, e.y - this.py) < e.radius + 42) return true;
    }
    return false;
  }

  private performDodge(): void {
    if (this.dodgeCd > 0 || this.dodgeTimer > 0) return;

    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const angle = ix !== 0 || iy !== 0 ? Math.atan2(iy, ix) : this.aimAngle;
    const dashSpeed = Math.max(545, this.getEffectiveMoveSpeed() * 2.55);
    this.dodgeVx = Math.cos(angle) * dashSpeed;
    this.dodgeVy = Math.sin(angle) * dashSpeed;
    this.dodgeTimer = this.dodgeDuration;
    this.dodgeCd = this.stats.dodgeCooldown;

    if (this.isThreatImminent()) {
      // PERFECT DODGE (JUST DODGE)!
      this.slowMoTimer = 0.2;
      this.chromaticTimer = 0.34;
      this.perfectDodgeBuffTimer = 3.5;
      sfx.play('perfectDodge');
      if (this.stats.keystones.bloodMagic) {
        this.hp = Math.min(this.stats.maxHp, this.hp + Math.round(this.stats.maxHp * 0.08));
      } else {
        this.mana = Math.min(this.stats.maxMana, this.mana + 18);
      }
      this.effects.push({
        kind: 'NOVA',
        x: this.px,
        y: this.py,
        radius: 16,
        maxRadius: 96,
        color: '#38BDF8',
        life: 0.32,
        maxLife: 0.32,
      });
      this.spawnText(this.px, this.py - 34, '완벽한 회피! (+45% 치명타)', '#38BDF8', true);
    } else {
      sfx.play('dodge');
    }

    if (this.stats.uniqueEffects.has('frost_trail')) {
      const fx = this.px;
      const fy = this.py;
      this.stampDecal(fx, fy, 'FROST', 1.3);
      this.effects.push({
        kind: 'NOVA',
        x: fx,
        y: fy,
        radius: 18,
        maxRadius: 115,
        color: '#58A6FF',
        life: 0.35,
        maxLife: 0.35,
      });
      const dmg = this.rollPlayerDamage(0.95).damage;
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - fx, e.y - fy) <= 115 + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 2.8);
          this.damageEnemy(e, dmg, 'COLD', false, [], 0, 0);
        }
      }
    }
  }

  private rollPlayerDamage(
    skillMult: number,
    weaponBonus = 1,
    extraCritChance = 0
  ): { damage: number; isCrit: boolean } {
    return computePlayerHitDamage({
      stats: this.stats,
      skillMult,
      weaponBonus,
      extraCritChance,
      perfectDodgeActive: this.perfectDodgeBuffTimer > 0,
    });
  }

  private castSkill(slot: SkillSlotKey): void {
    if (this.dodgeTimer > 0) return;
    if (this.skillCds[slot] > 0) return;

    const skillId = this.skillLoadout[slot];
    const skill = SKILLS[skillId];
    if (!skill) return;

    const supports = this.skillSupports[slot] ?? [];
    const atkSpd = this.getEffectiveAttackSpeed();
    const computed = computeSkillManaAndCd(skill, supports, atkSpd);

    // Resource check (Blood Magic vs Mana)
    if (computed.manaCost > 0) {
      if (this.stats.keystones.bloodMagic) {
        const hpCost = Math.max(2, Math.round(computed.manaCost * 0.35));
        if (this.hp <= hpCost + 2) {
          this.warn('피의 마법: 생명력이 부족합니다!', 1.1);
          return;
        }
        this.hp -= hpCost;
      } else {
        if (this.mana < computed.manaCost) {
          if (slot !== 'LMB') {
            this.warn('마나가 부족합니다 (2번 마나 플라스크 사용)', 1.2);
          }
          return;
        }
        this.mana -= computed.manaCost;
      }
    }

    this.skillCds[slot] = computed.cooldown;

    const weaponBonus =
      skill.preferredWeapon === 'ANY' || skill.preferredWeapon === this.stats.weaponType
        ? 1.2
        : 1.0;

    const hasMulti = supports.includes('multi_proj');
    const hasChain = supports.includes('chain_fork');
    const projSpeedMult = supports.includes('swift_cast') ? 1.24 : 1.0;
    const extraProjs = (hasMulti ? 2 : 0) + this.stats.extraProjectiles;
    const meleeRadiusMult = hasMulti ? 1.25 : 1.0;

    const cam = this.getCameraTransform();
    const worldTarget = screenToWorldPoint(this.mouseScreenX, this.mouseScreenY, cam);
    const targetX = worldTarget.x;
    const targetY = worldTarget.y;
    const dirX = Math.cos(this.aimAngle);
    const dirY = Math.sin(this.aimAngle);

    if (skill.category === 'SPELL' || skill.category === 'BUFF') {
      this.castAnimMax = Math.min(0.42, Math.max(0.24, computed.cooldown * 0.45));
      this.castAnimTimer = this.castAnimMax;
    } else {
      this.attackAnimMax = Math.min(0.36, Math.max(0.2, computed.cooldown * 0.6));
      this.attackAnimTimer = this.attackAnimMax;
    }
    if (this.moveSpeedRatio <= 0.08 && skill.category !== 'BUFF') {
      this.locomotionAngle = this.aimAngle;
      const resolved = resolve16WayDirection(
        this.locomotionAngle,
        this.prevSector16,
        this.prevDirIndex8
      );
      this.prevSector16 = resolved.sector16;
      this.prevDirIndex8 = resolved.primary.dirIndex8;
    }

    switch (skillId) {
      case 'heavy_strike': {
        sfx.play('swing');
        const range = skill.range * meleeRadiusMult;
        this.skillEffects.push({
          kind: 'HEAVY_CONE',
          x: this.px,
          y: this.py,
          angle: this.aimAngle,
          radius: range,
          color: skill.color,
          life: 0.24,
          maxLife: 0.24,
          supports,
        });
        let hitAny = false;
        for (const e of [...this.enemies]) {
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const dist = Math.hypot(dx, dy);
          if (dist <= range + e.radius) {
            const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - this.aimAngle));
            if (diff <= 1.18) {
              const { damage, isCrit } = this.rollPlayerDamage(
                computed.damageMult,
                weaponBonus,
                computed.extraCrit
              );
              this.damageEnemy(e, damage, skill.element, isCrit, supports, dirX, dirY, true);
              hitAny = true;
            }
          }
        }
        if (hitAny && !this.stats.keystones.bloodMagic) {
          this.mana = Math.min(this.stats.maxMana, this.mana + 5);
        }
        break;
      }

      case 'whirlwind_slash': {
        sfx.play('swing');
        const range = skill.range * meleeRadiusMult;
        this.skillEffects.push({
          kind: 'WHIRLWIND_RING',
          x: this.px,
          y: this.py,
          radius: 30,
          maxRadius: range,
          color: '#DC2626',
          life: 0.3,
          maxLife: 0.3,
          supports,
        });
        for (const e of [...this.enemies]) {
          const d = Math.hypot(e.x - this.px, e.y - this.py) || 1;
          if (d <= range + e.radius) {
            const { damage, isCrit } = this.rollPlayerDamage(
              computed.damageMult,
              weaponBonus,
              computed.extraCrit
            );
            this.damageEnemy(
              e,
              damage,
              skill.element,
              isCrit,
              supports,
              (e.x - this.px) / d,
              (e.y - this.py) / d,
              true
            );
          }
        }
        break;
      }

      case 'sunder_slam': {
        sfx.play('fire');
        this.triggerShake(0.18, 8, dirX, dirY);
        const slamX = this.px + dirX * 95;
        const slamY = this.py + dirY * 95;
        const rad = 118 * meleeRadiusMult;
        this.stampDecal(slamX, slamY, 'SCORCH', 1.45);
        this.skillEffects.push({
          kind: 'SUNDER_FISSURE',
          x: this.px,
          y: this.py,
          angle: this.aimAngle,
          radius: 132 * meleeRadiusMult,
          color: '#EF6838',
          life: 0.44,
          maxLife: 0.44,
          supports,
        });
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - slamX, e.y - slamY) <= rad + e.radius) {
            const { damage, isCrit } = this.rollPlayerDamage(
              computed.damageMult,
              weaponBonus,
              computed.extraCrit
            );
            e.slowTimer = Math.max(e.slowTimer, 2.2);
            this.damageEnemy(e, damage, skill.element, isCrit, supports, dirX, dirY, true);
          }
        }
        break;
      }

      case 'twin_shot': {
        sfx.play('arrow');
        const count = 2 + extraProjs;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.14;
          const ang = this.aimAngle + spread;
          const { damage } = this.rollPlayerDamage(computed.damageMult, weaponBonus, computed.extraCrit);
          this.projectiles.push({
            id: this.nextId('p'),
            fromPlayer: true,
            skillId: 'twin_shot',
            x: this.px + Math.cos(ang) * 18,
            y: this.py + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 690 * projSpeedMult,
            vy: Math.sin(ang) * 690 * projSpeedMult,
            radius: 5,
            damage,
            element: skill.element,
            color: '#F3EDE2',
            life: 0.85,
            pierce: false,
            chainsLeft: hasChain ? 2 : 0,
            critBonus: computed.extraCrit,
            supports,
            hitIds: new Set(),
          });
        }
        break;
      }

      case 'rain_of_arrows': {
        sfx.play('arrow');
        const dist = Math.min(skill.range, Math.hypot(targetX - this.px, targetY - this.py));
        const rx = this.px + dirX * dist;
        const ry = this.py + dirY * dist;
        const rad = 112 * meleeRadiusMult;
        const dmg = this.rollPlayerDamage(computed.damageMult, weaponBonus, computed.extraCrit).damage;
        this.skillEffects.push({
          kind: 'RAIN_FALL',
          x: rx,
          y: ry,
          radius: rad,
          color: '#C89B3C',
          life: 0.52,
          maxLife: 0.52,
          seed: this.elapsedTime * 13,
          supports,
        });
        this.telegraphs.push({
          id: this.nextId('ptg'),
          fromPlayer: true,
          kind: 'CIRCLE',
          x: rx,
          y: ry,
          radius: rad,
          delay: 0.42,
          elapsed: 0,
          damage: dmg,
          element: 'PHYSICAL',
          color: '#C89B3C',
          supports,
          sourceName: '화살 폭우',
          sourceTier: 'NORMAL',
        });
        break;
      }

      case 'venom_flurry': {
        sfx.play('chaos');
        const count = 5 + extraProjs;
        this.skillEffects.push({
          kind: 'VENOM_SLASH',
          x: this.px,
          y: this.py,
          angle: this.aimAngle,
          radius: 46,
          color: '#22C55E',
          life: 0.24,
          maxLife: 0.24,
          supports,
        });
        for (let i = 0; i < count; i++) {
          const ang = this.aimAngle + (i - (count - 1) / 2) * 0.13;
          const { damage } = this.rollPlayerDamage(computed.damageMult, weaponBonus, computed.extraCrit);
          this.projectiles.push({
            id: this.nextId('p'),
            fromPlayer: true,
            skillId: 'venom_flurry',
            x: this.px + Math.cos(ang) * 16,
            y: this.py + Math.sin(ang) * 16,
            vx: Math.cos(ang) * 600 * projSpeedMult,
            vy: Math.sin(ang) * 600 * projSpeedMult,
            radius: 5,
            damage,
            element: 'CHAOS',
            color: '#4ADE80',
            life: 0.68,
            pierce: false,
            chainsLeft: hasChain ? 2 : 0,
            critBonus: computed.extraCrit,
            supports,
            hitIds: new Set(),
          });
        }
        break;
      }

      case 'fireball': {
        sfx.play('fire');
        const count = 1 + extraProjs;
        for (let i = 0; i < count; i++) {
          const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.19;
          const ang = this.aimAngle + spread;
          const { damage } = this.rollPlayerDamage(computed.damageMult, weaponBonus, computed.extraCrit);
          this.projectiles.push({
            id: this.nextId('p'),
            fromPlayer: true,
            skillId: 'fireball',
            x: this.px + Math.cos(ang) * 20,
            y: this.py + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 530 * projSpeedMult,
            vy: Math.sin(ang) * 530 * projSpeedMult,
            radius: 10,
            damage,
            element: 'FIRE',
            color: '#F97316',
            life: 1.05,
            pierce: false,
            explodeRadius: 88,
            chainsLeft: hasChain ? 2 : 0,
            critBonus: computed.extraCrit,
            supports,
            hitIds: new Set(),
          });
        }
        break;
      }

      case 'arc_lightning': {
        sfx.play('lightning');
        const candidates = this.enemies
          .filter((e) => Math.hypot(e.x - this.px, e.y - this.py) <= skill.range)
          .sort(
            (a, b) =>
              Math.hypot(a.x - targetX, a.y - targetY) - Math.hypot(b.x - targetX, b.y - targetY)
          );
        if (candidates.length === 0) {
          this.skillEffects.push({
            kind: 'ARC_BOLT',
            x: this.px,
            y: this.py,
            radius: 220,
            color: '#FACC15',
            life: 0.24,
            maxLife: 0.24,
            points: [
              { x: this.px, y: this.py },
              { x: this.px + dirX * 220, y: this.py + dirY * 220 },
            ],
          });
          break;
        }
        const maxBounces = 4 + (hasChain ? 3 : 0);
        const hitSet = new Set<string>();
        const chainPoints: { x: number; y: number }[] = [{ x: this.px, y: this.py }];
        let cur: EnemyEntity | undefined = candidates[0];
        for (let bounce = 0; bounce < maxBounces && cur; bounce++) {
          hitSet.add(cur.id);
          chainPoints.push({ x: cur.x, y: cur.y });
          const { damage, isCrit } = this.rollPlayerDamage(
            computed.damageMult * Math.max(0.55, 1 - bounce * 0.08),
            weaponBonus,
            computed.extraCrit
          );
          const targetRef: EnemyEntity = cur;
          this.damageEnemy(targetRef, damage, 'LIGHTNING', isCrit, supports, dirX, dirY);
          cur = this.enemies
            .filter(
              (e) =>
                !hitSet.has(e.id) &&
                e.hp > 0 &&
                Math.hypot(e.x - targetRef.x, e.y - targetRef.y) <= 240
            )
            .sort(
              (a, b) =>
                Math.hypot(a.x - targetRef.x, a.y - targetRef.y) -
                Math.hypot(b.x - targetRef.x, b.y - targetRef.y)
            )[0];
        }
        this.skillEffects.push({
          kind: 'ARC_BOLT',
          x: this.px,
          y: this.py,
          radius: 240,
          color: '#FDE047',
          life: 0.28,
          maxLife: 0.28,
          points: chainPoints,
        });
        break;
      }

      case 'frost_nova': {
        sfx.play('frost');
        const rad = skill.range * meleeRadiusMult;
        this.stampDecal(this.px, this.py, 'FROST', 1.6);
        this.skillEffects.push({
          kind: 'FROST_RING',
          x: this.px,
          y: this.py,
          radius: 22,
          maxRadius: rad,
          color: '#58A6FF',
          life: 0.4,
          maxLife: 0.4,
          supports,
        });
        for (const e of [...this.enemies]) {
          const d = Math.hypot(e.x - this.px, e.y - this.py) || 1;
          if (d <= rad + e.radius) {
            const { damage, isCrit } = this.rollPlayerDamage(
              computed.damageMult,
              weaponBonus,
              computed.extraCrit
            );
            e.slowTimer = Math.max(e.slowTimer, 3.6);
            this.damageEnemy(
              e,
              damage,
              'COLD',
              isCrit,
              supports,
              (e.x - this.px) / d,
              (e.y - this.py) / d
            );
          }
        }
        break;
      }

      case 'bone_spear': {
        sfx.play('chaos');
        const count = 1 + extraProjs;
        for (let i = 0; i < count; i++) {
          const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.14;
          const ang = this.aimAngle + spread;
          const { damage } = this.rollPlayerDamage(
            computed.damageMult,
            weaponBonus,
            18 + computed.extraCrit
          );
          this.projectiles.push({
            id: this.nextId('p'),
            fromPlayer: true,
            skillId: 'bone_spear',
            x: this.px + Math.cos(ang) * 18,
            y: this.py + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 760 * projSpeedMult,
            vy: Math.sin(ang) * 760 * projSpeedMult,
            radius: 8,
            damage,
            element: 'CHAOS',
            color: '#E9D5FF',
            life: 0.85,
            pierce: true,
            critBonus: 18 + computed.extraCrit,
            supports,
            hitIds: new Set(),
          });
        }
        break;
      }

      case 'blood_rage': {
        sfx.play('buff');
        this.bloodRageTimer = 6.0;
        this.spawnText(this.px, this.py - 30, '피의 격노!', '#DC2626', true);
        break;
      }

      case 'aegis_ward': {
        sfx.play('buff');
        this.aegisWardTimer = 4.5;
        this.spawnText(this.px, this.py - 30, '강철 수호진!', '#C89B3C', true);
        break;
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    rawDamage: number,
    element: ElementType,
    isCrit: boolean,
    supports: SupportRuneId[] = [],
    hitDirX = 0,
    hitDirY = 0,
    isHeavyMelee = false
  ): void {
    if (e.hp <= 0) return;

    let dmg = rawDamage;
    if (e.modifiers.includes('armored')) {
      dmg = Math.round(dmg * 0.72);
    }
    if (this.stats.uniqueEffects.has('execute_low_hp') && e.hp / e.maxHp <= 0.22) {
      dmg = Math.round(dmg * 1.45);
    }

    dmg = Math.max(1, dmg);
    e.hp -= dmg;
    e.hitFlash = 0.085;

    const sparkCount = isCrit ? 9 : isHeavyMelee ? 6 : 4;
    const baseImpactAng =
      hitDirX !== 0 || hitDirY !== 0
        ? Math.atan2(hitDirY, hitDirX)
        : Math.atan2(e.y - this.py, e.x - this.px);
    for (let i = 0; i < sparkCount; i++) {
      const spAng = baseImpactAng + (Math.random() - 0.5) * 1.4;
      const spSpd = (isCrit ? 115 : 78) + Math.random() * 125;
      this.effects.push({
        kind: 'PARTICLE',
        x: e.x + (Math.random() - 0.5) * e.radius * 0.7,
        y: e.y + (Math.random() - 0.5) * e.radius * 0.7,
        vx: Math.cos(spAng) * spSpd,
        vy: Math.sin(spAng) * spSpd,
        radius: isCrit ? 3.8 : 2.6,
        color: isCrit ? '#FDE047' : ELEMENT_LABELS[element].color,
        life: 0.28,
        maxLife: 0.28,
      });
    }

    // Physical Knockback (non-bosses recoil sharply; bosses resist)
    const kbForce = e.role === 'BOSS' ? 28 : isHeavyMelee || isCrit ? 190 : 95;
    if (hitDirX !== 0 || hitDirY !== 0) {
      e.kbX += hitDirX * kbForce;
      e.kbY += hitDirY * kbForce;
    }

    // Frostbite Support Rune chill
    if (supports.includes('frostbite_rune')) {
      e.slowTimer = Math.max(e.slowTimer, 3.5);
    }

    // AAA Hit-stop & Directional Screen Shake on Crits & Heavy Melee
    if (isCrit) {
      sfx.play('crit');
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.044);
      this.triggerShake(0.12, 5.5, hitDirX, hitDirY);
    } else if (isHeavyMelee) {
      sfx.play('hit');
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.028);
      this.triggerShake(0.08, 3.2, hitDirX, hitDirY);
    } else {
      sfx.play('hit');
    }

    this.spawnText(
      e.x + (Math.random() - 0.5) * 22,
      e.y - e.radius - 10,
      isCrit ? `✦ ${dmg}!` : `${dmg}`,
      isCrit ? '#FDE047' : ELEMENT_LABELS[element].color,
      isCrit
    );

    // Life Leech (Character + Blood Rage + Life Leech Support Rune)
    const runeLeech = supports.includes('life_leech_rune') ? 6 : 0;
    const effectiveLeech = this.stats.leechPct + (this.bloodRageTimer > 0 ? 6 : 0) + runeLeech;
    if (effectiveLeech > 0) {
      const heal = Math.min(this.stats.maxHp * 0.09, (dmg * effectiveLeech) / 100);
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
    }

    // Support Rune: Crit Lightning Nova!
    if (isCrit && supports.includes('crit_lightning')) {
      sfx.play('lightning');
      this.effects.push({
        kind: 'NOVA',
        x: e.x,
        y: e.y,
        radius: 14,
        maxRadius: 112,
        color: '#FACC15',
        life: 0.25,
        maxLife: 0.25,
      });
      const novaDmg = Math.max(4, Math.round(dmg * 0.45));
      for (const other of [...this.enemies]) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) < 112) {
          other.hp -= novaDmg;
          other.hitFlash = 0.06;
          this.spawnText(other.x, other.y - other.radius - 6, `${novaDmg}`, '#FACC15', false);
          if (other.hp <= 0) this.onEnemyKilled(other, supports);
        }
      }
    }

    // Unique effect: ember_nova_on_crit
    if (isCrit && this.stats.uniqueEffects.has('ember_nova_on_crit')) {
      this.stampDecal(e.x, e.y, 'SCORCH', 0.9);
      this.effects.push({
        kind: 'NOVA',
        x: e.x,
        y: e.y,
        radius: 14,
        maxRadius: 96,
        color: '#F97316',
        life: 0.25,
        maxLife: 0.25,
      });
      const splash = Math.max(2, Math.round(dmg * 0.35));
      for (const other of [...this.enemies]) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) < 96) {
          other.hp -= splash;
          other.hitFlash = 0.06;
          if (other.hp <= 0) this.onEnemyKilled(other, supports);
        }
      }
    }

    // Boss Phase 2 transition at 50% HP
    if (
      e.tier === 'ACT_BOSS' &&
      e.phase === 1 &&
      e.hp > 0 &&
      e.hp <= e.maxHp * 0.5 &&
      e.phase2Patterns
    ) {
      e.phase = 2;
      e.speed *= 1.15;
      e.damage = Math.round(e.damage * 1.15);
      sfx.play('bossWarn');
      this.triggerShake(0.38, 12, 0, 1);
      this.warn(`${e.name} 광폭화 — 2페이즈 돌입!`, 3.6);
      this.log(`${e.name}이(가) 2페이즈에 돌입하며 전장을 뒤흔듭니다!`);
      this.refillFlasks(10);
      this.effects.push({
        kind: 'NOVA',
        x: e.x,
        y: e.y,
        radius: 30,
        maxRadius: 260,
        color: e.accentColor,
        life: 0.55,
        maxLife: 0.55,
      });
    }

    if (e.hp <= 0) {
      this.onEnemyKilled(e, supports);
    }
  }

  private onEnemyKilled(e: EnemyEntity, killingSupports: SupportRuneId[] = []): void {
    const idx = this.enemies.findIndex((x) => x.id === e.id);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    // Stamp permanent battle aftermath onto Layer 1 Offscreen Decal Canvas!
    this.stampDecal(e.x, e.y, e.element === 'CHAOS' ? 'CHAOS' : 'BLOOD', e.role === 'BOSS' ? 2.1 : 1.0);
    if (Math.random() < 0.65) {
      this.stampDecal(e.x, e.y, 'BONES', e.role === 'BOSS' ? 1.8 : 0.9);
    }

    // Support Rune: Corpse Chain Explosion!
    if (killingSupports.includes('corpse_explode')) {
      sfx.play('corpseExplode');
      this.stampDecal(e.x, e.y, 'SCORCH', 1.3);
      this.effects.push({
        kind: 'NOVA',
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: 122,
        color: '#EF4444',
        life: 0.3,
        maxLife: 0.3,
      });
      const ceDmg = Math.max(8, Math.round(e.maxHp * 0.22));
      for (const other of [...this.enemies]) {
        if (other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 122 + other.radius) {
          other.hp -= ceDmg;
          other.hitFlash = 0.06;
          this.spawnText(other.x, other.y - other.radius - 8, `${ceDmg} 폭발!`, '#F97316', true);
          if (other.hp <= 0) this.onEnemyKilled(other, killingSupports);
        }
      }
    }

    // Molten death explosion modifier
    if (e.modifiers.includes('molten') || e.role === 'BOMBER') {
      this.telegraphs.push({
        id: this.nextId('molten'),
        fromPlayer: false,
        kind: 'CIRCLE',
        x: e.x,
        y: e.y,
        radius: 96,
        delay: 0.85,
        elapsed: 0,
        damage: Math.round(e.damage * 1.65),
        element: 'FIRE',
        color: '#EF4444',
        sourceName: `${e.name} (화염 폭발)`,
        sourceTier: e.tier,
      });
    }

    if (
      (e.tier === 'CHAMPION' || e.tier === 'RARE') &&
      this.stats.uniqueEffects.has('dodge_reset_on_kill')
    ) {
      this.dodgeCd = 0;
    }

    for (let i = 0; i < (e.tier === 'ACT_BOSS' ? 28 : 9); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 150;
      this.effects.push({
        kind: 'PARTICLE',
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 3 + Math.random() * 3.5,
        color: e.accentColor,
        life: 0.45,
        maxLife: 0.45,
      });
    }

    const base = this.getActBaseStats();
    const xpMult =
      e.tier === 'ACT_BOSS'
        ? 11
        : e.tier === 'MID_BOSS'
        ? 6.5
        : e.tier === 'RARE'
        ? 3.4
        : e.tier === 'CHAMPION'
        ? 1.9
        : 1.0;

    this.callbacks.onGainXp(Math.round(base.xp * xpMult), this.act.recommendedLevel);
    this.callbacks.onKillRecorded(e.tier, e.bossDefId);

    const flaskCharge =
      e.tier === 'ACT_BOSS'
        ? 25
        : e.tier === 'MID_BOSS'
        ? 15
        : e.tier === 'RARE'
        ? 7
        : e.tier === 'CHAMPION'
        ? 3
        : 1.5;
    this.refillFlasks(flaskCharge);

    this.killsInStage += 1;
    if (e.tier === 'CHAMPION' || e.tier === 'RARE') {
      this.championsKilledInStage += 1;
    }
    if (e.fromRift && this.riftEvent && this.riftEvent.state === 'ACTIVE') {
      this.riftEvent.kills += 1;
    }

    this.dropLootForEnemy(e);

    if (
      (this.stage === 'MID_BOSS' && e.tier === 'MID_BOSS') ||
      (this.stage === 'ACT_BOSS' && e.tier === 'ACT_BOSS')
    ) {
      this.ended = true;
      sfx.setLowHpFilter(false);
      sfx.play('victory');
      this.triggerShake(0.45, 13, 0, -1);
      const defeatLines = getBossDefeatLines(this.act.id, e.tier);
      this.log(`${e.name}: “${defeatLines.lastWords}”`);
      this.log(`추방자: “${defeatLines.exileLine}”`);
      this.callbacks.onBossDefeated?.({
        actId: this.act.id,
        tier: e.tier,
        bossName: e.name,
        bossDefId: e.bossDefId,
      });
      const xpBonus = Math.round(base.xp * (e.tier === 'ACT_BOSS' ? 14 : 8));
      const goldBonus = Math.round(45 + this.act.id * 38 * (e.tier === 'ACT_BOSS' ? 1.8 : 1.0));
      setTimeout(() => {
        this.callbacks.onStageVictory({
          bossName: e.name,
          bossDefId: e.bossDefId,
          xpBonus,
          goldBonus,
        });
      }, 1700);
    }
  }

  private dropLootForEnemy(e: EnemyEntity): void {
    const rarityBonus = this.getTotalRarityBonus();

    const dropGold = (amt: number) => {
      this.loots.push({
        id: this.nextId('gold'),
        x: e.x + (Math.random() - 0.5) * 44,
        y: e.y + (Math.random() - 0.5) * 44,
        gold: amt,
        spawnTime: this.elapsedTime,
      });
    };

    const dropCurrency = (kind: keyof CraftingCurrencies, amount: number) => {
      this.loots.push({
        id: this.nextId('cur'),
        x: e.x + (Math.random() - 0.5) * 52,
        y: e.y + (Math.random() - 0.5) * 52,
        currency: { kind, amount },
        spawnTime: this.elapsedTime,
      });
      if (kind === 'bloodRelics') {
        sfx.play('lootUnique');
        this.log(`★ 핏빛 성유물 드롭!`);
      } else if (kind === 'chaosShards') {
        sfx.play('lootRare');
      }
    };

    const dropEquip = () => {
      const item = generateEquipmentItem(this.act.id, e.tier, undefined, undefined, rarityBonus);
      this.loots.push({
        id: this.nextId('loot'),
        x: e.x + (Math.random() - 0.5) * 60,
        y: e.y + (Math.random() - 0.5) * 60,
        item,
        spawnTime: this.elapsedTime,
      });
      if (item.rarity === 'UNIQUE') {
        sfx.play('lootUnique');
        this.log(`★ 유니크 성유물 드롭: ${item.name}!`);
      } else if (item.rarity === 'RARE') {
        sfx.play('lootRare');
      } else {
        sfx.play('lootCommon');
      }
    };

    if (e.tier === 'ACT_BOSS') {
      dropGold(Math.round(85 + this.act.id * 48));
      for (let i = 0; i < (this.waystone ? 4 : 3); i++) dropEquip();
      dropCurrency('chaosShards', 2 + Math.floor(this.act.id / 3));
      if (this.act.id >= 3 || this.waystone) dropCurrency('bloodRelics', 1);
      if (this.act.id >= 8 || this.waystone) {
        const nextWsTier = this.waystone ? Math.min(10, this.waystone.tier + 1) : 1;
        this.loots.push({
          id: this.nextId('ws_drop'),
          x: e.x,
          y: e.y + 28,
          waystone: generateWaystone(nextWsTier),
          spawnTime: this.elapsedTime,
        });
        sfx.play('lootUnique');
      }
    } else if (e.tier === 'MID_BOSS') {
      dropGold(Math.round(52 + this.act.id * 30));
      for (let i = 0; i < 2; i++) dropEquip();
      dropCurrency('regalShards', 1);
      dropCurrency('chaosShards', 1 + Math.floor(this.act.id / 4));
      if (Math.random() < 0.35) dropCurrency('bloodRelics', 1);
    } else if (e.tier === 'RARE') {
      dropGold(Math.round(26 + this.act.id * 16));
      dropEquip();
      if (Math.random() < 0.48) dropEquip();
      if (Math.random() < 0.45) dropCurrency('regalShards', 1);
      if (Math.random() < 0.4) dropCurrency('chaosShards', 1);
      if (Math.random() < 0.14) dropCurrency('bloodRelics', 1);
    } else if (e.tier === 'CHAMPION') {
      if (Math.random() < 0.6) dropGold(Math.round(14 + this.act.id * 9));
      if (Math.random() < 0.44) dropEquip();
      if (Math.random() < 0.25) dropCurrency('transmuteShards', 1);
    } else {
      if (Math.random() < 0.28) dropGold(Math.round(6 + this.act.id * 4));
      if (Math.random() < 0.11) dropEquip();
      if (Math.random() < 0.08) dropCurrency('transmuteShards', 1);
    }
  }

  private refillFlasks(amount: number): void {
    this.flasks.forEach((f) => {
      f.currentCharges = Math.min(f.maxCharges, Number((f.currentCharges + amount).toFixed(1)));
    });
    this.callbacks.onFlaskChargesSync(this.flasks.map((f) => f.currentCharges));
  }

  private damagePlayer(
    rawDamage: number,
    element: ElementType,
    sourceName: string,
    sourceTier: EnemyTier,
    attacker?: EnemyEntity
  ): void {
    if (this.ended) return;

    if (this.dodgeTimer > 0) {
      this.spawnText(this.px, this.py - 26, '구르기 회피!', '#C89B3C', false);
      return;
    }

    if (this.stats.evasion > 0 && Math.random() * 100 < this.stats.evasion) {
      this.spawnText(this.px, this.py - 26, '회피', '#93C5FD', false);
      return;
    }

    const graniteActive = this.flaskBuffTimers[3] > 0;
    const graniteArmor = graniteActive ? this.flasks[3]?.armorBonus ?? 0 : 0;
    const graniteRes = graniteActive ? this.flasks[3]?.allResBonus ?? 0 : 0;

    const { finalHpDamage, manaAbsorbed } = computeMitigatedPlayerDamage({
      rawDamage,
      element,
      stats: this.stats,
      currentMana: this.mana,
      graniteArmorBonus: graniteArmor,
      graniteResBonus: graniteRes,
      aegisWardActive: this.aegisWardTimer > 0,
    });
    this.mana -= manaAbsorbed;
    const finalDmg = finalHpDamage;

    this.hp -= finalDmg;
    this.playerHitFlash = 0.26;
    const kickX = attacker ? (this.px - attacker.x) / (Math.hypot(this.px - attacker.x, this.py - attacker.y) || 1) : 0;
    const kickY = attacker ? (this.py - attacker.y) / (Math.hypot(this.px - attacker.x, this.py - attacker.y) || 1) : 1;
    this.lastHitFromX = -kickX;
    this.lastHitFromY = -kickY;
    this.playerKbVx += kickX * 195;
    this.playerKbVy += kickY * 195;
    this.triggerShake(0.16, 6.5, kickX, kickY);
    sfx.play('playerHit');
    this.spawnText(this.px, this.py - 28, `-${finalDmg}`, '#FB7185', finalDmg > this.stats.maxHp * 0.2);

    if (attacker && attacker.modifiers.includes('vampiric') && attacker.hp > 0) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(attacker.maxHp * 0.08));
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDying = true;
      this.deathAnimTimer = 0;
      sfx.setLowHpFilter(false);
      sfx.play('death');
      this.pushHud(true);
      this.pendingDeathSummary = {
        actId: this.act.id,
        stage: this.stage,
        waystoneName: this.waystone?.name,
        killerName: sourceName,
        killerTier: sourceTier,
        damageElement: element,
        xpLost: 0,
        xpLostPct: this.waystone || this.act.id >= 6 ? 10 : 5,
      };
    }
  }

  private finalizeEnemyLocomotion(
    e: EnemyEntity,
    locoStartX: number,
    locoStartY: number,
    dt: number
  ): void {
    const instVx = dt > 0.0001 ? (e.x - locoStartX) / dt : 0;
    const instVy = dt > 0.0001 ? (e.y - locoStartY) / dt : 0;
    const blend = 1 - Math.exp(-16 * dt);
    e.vx += (instVx - e.vx) * blend;
    e.vy += (instVy - e.vy) * blend;

    const stepDist = Math.hypot(e.x - locoStartX, e.y - locoStartY);
    const strideUnit = e.tier === 'ACT_BOSS' ? 24 : e.tier === 'MID_BOSS' ? 19 : 14;
    e.walkPhase += stepDist / strideUnit;

    if (Math.abs(instVx) > 14) {
      e.facingX = instVx < 0 ? -1 : 1;
    } else if (Math.hypot(instVx, instVy) < 8 && Math.abs(this.px - e.x) > 12) {
      e.facingX = this.px < e.x ? -1 : 1;
    }
  }

  private updateEnemies(dt: number): void {
    const wsExtraProj = this.hasWaystoneMod('extra_proj') ? 2 : 0;

    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.specialCd > 0) e.specialCd -= dt;

      if (Math.abs(e.kbX) > 2 || Math.abs(e.kbY) > 2) {
        this.moveEnemyWithCollisions(e, e.kbX * dt, e.kbY * dt);
        e.kbX *= Math.exp(-10 * dt);
        e.kbY *= Math.exp(-10 * dt);
      }

      const locoStartX = e.x;
      const locoStartY = e.y;

      if (e.modifiers.includes('regenerating')) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.022 * dt);
      }

      if (e.modifiers.length > 0) {
        e.modTimer -= dt;
        if (e.modTimer <= 0) {
          e.modTimer = 4.4;
          if (e.modifiers.includes('storm_caller')) {
            this.telegraphs.push({
              id: this.nextId('sc'),
              fromPlayer: false,
              kind: 'CIRCLE',
              x: this.px,
              y: this.py,
              radius: 66,
              delay: 0.9,
              elapsed: 0,
              damage: Math.round(e.damage * 1.4),
              element: 'LIGHTNING',
              color: '#FACC15',
              sourceName: `${e.name} (낙뢰)`,
              sourceTier: e.tier,
            });
          } else if (e.modifiers.includes('frost_nova')) {
            this.telegraphs.push({
              id: this.nextId('fn'),
              fromPlayer: false,
              kind: 'CIRCLE',
              x: e.x,
              y: e.y,
              radius: 125,
              delay: 0.95,
              elapsed: 0,
              damage: Math.round(e.damage * 1.3),
              element: 'COLD',
              color: '#60A5FA',
              sourceName: `${e.name} (서리 파동)`,
              sourceTier: e.tier,
            });
          } else if (e.modifiers.includes('chaos_aura')) {
            this.pools.push({
              x: e.x,
              y: e.y,
              radius: 75,
              dps: Math.round(e.damage * 0.65),
              element: 'CHAOS',
              color: '#A855F7',
              life: 4.5,
              maxLife: 4.5,
              tickTimer: 0.3,
              sourceName: `${e.name} (혼돈 장판)`,
              sourceTier: e.tier,
            });
          }
        }
      }

      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angToPlayer = Math.atan2(dy, dx);
      const slowFactor = e.slowTimer > 0 ? 0.5 : 1.0;
      const berserkMult = e.modifiers.includes('berserk') && e.hp < e.maxHp * 0.5 ? 1.45 : 1.0;

      if (e.chargeState) {
        e.chargeState.timeLeft -= dt;
        const nx = Math.max(e.radius + 26, Math.min(WORLD_W - e.radius - 26, e.x + e.chargeState.vx * dt));
        const ny = Math.max(e.radius + 26, Math.min(WORLD_H - e.radius - 26, e.y + e.chargeState.vy * dt));
        if (!this.collidesPillar(nx, ny, e.radius * 0.7)) {
          e.x = nx;
          e.y = ny;
        } else {
          e.chargeState.timeLeft = 0;
        }
        if (Math.hypot(this.px - e.x, this.py - e.y) <= e.radius + 16) {
          this.damagePlayer(
            Math.round(e.damage * 1.35 * berserkMult),
            e.element,
            e.name,
            e.tier,
            e
          );
          e.chargeState.timeLeft = 0;
        }
        if (e.chargeState.timeLeft <= 0) {
          e.chargeState = undefined;
        }
        this.finalizeEnemyLocomotion(e, locoStartX, locoStartY, dt);
        continue;
      }

      if (e.role === 'BOSS') {
        if (dist > e.radius + 70) {
          const step = e.speed * slowFactor * dt;
          this.moveEnemyWithCollisions(e, (dx / dist) * step, (dy / dist) * step);
        }
        if (dist <= e.radius + 24 && e.attackCd <= 0) {
          this.damagePlayer(Math.round(e.damage * 0.9), e.element, e.name, e.tier, e);
          e.attackCd = 1.15;
        }
        if (e.specialCd <= 0) {
          const pool =
            e.phase === 2 && e.phase2Patterns && e.phase2Patterns.length > 0
              ? e.phase2Patterns
              : e.patterns ?? ['SLAM_RING'];
          const pat = pool[Math.floor(Math.random() * pool.length)];
          this.executeBossPattern(e, pat, angToPlayer);
          const hasteCd = this.hasWaystoneMod('enemy_haste') ? 0.8 : 1.0;
          e.specialCd = (e.phase === 2 ? 2.1 : 2.8) * hasteCd;
        }
        this.finalizeEnemyLocomotion(e, locoStartX, locoStartY, dt);
        continue;
      }

      const desiredDist =
        e.role === 'RANGED' || e.role === 'CASTER' ? 275 : e.radius + 18;

      if (dist > desiredDist) {
        const step = e.speed * slowFactor * dt;
        this.moveEnemyWithCollisions(e, (dx / dist) * step, (dy / dist) * step);
      } else if ((e.role === 'RANGED' || e.role === 'CASTER') && dist < 150) {
        const step = e.speed * 0.65 * slowFactor * dt;
        this.moveEnemyWithCollisions(e, -(dx / dist) * step, -(dy / dist) * step);
      }

      if (e.role === 'MELEE' || e.role === 'BOMBER') {
        if (dist <= e.radius + 24 && e.attackCd <= 0) {
          if (e.role === 'BOMBER') {
            this.telegraphs.push({
              id: this.nextId('bmb'),
              fromPlayer: false,
              kind: 'CIRCLE',
              x: e.x,
              y: e.y,
              radius: 92,
              delay: 0.72,
              elapsed: 0,
              damage: Math.round(e.damage * 1.65 * berserkMult),
              element: e.element,
              color: '#EF4444',
              sourceName: e.name,
              sourceTier: e.tier,
            });
            e.attackCd = 2.6;
          } else {
            this.damagePlayer(Math.round(e.damage * berserkMult), e.element, e.name, e.tier, e);
            e.attackCd = e.modifiers.includes('hasted') ? 0.8 : 1.15;
          }
        }
      } else if (e.role === 'CHARGER') {
        if (dist < 320 && dist > 80 && e.specialCd <= 0) {
          const tx = e.x + Math.cos(angToPlayer) * 320;
          const ty = e.y + Math.sin(angToPlayer) * 320;
          this.telegraphs.push({
            id: this.nextId('chg'),
            fromPlayer: false,
            kind: 'LINE',
            x: e.x,
            y: e.y,
            tx,
            ty,
            radius: 26,
            width: 34,
            delay: 0.65,
            elapsed: 0,
            damage: 0,
            element: e.element,
            color: '#EF4444',
            sourceName: e.name,
            sourceTier: e.tier,
            onDetonate: () => {
              if (e.hp <= 0) return;
              e.chargeState = {
                vx: Math.cos(angToPlayer) * 520,
                vy: Math.sin(angToPlayer) * 520,
                timeLeft: 0.55,
              };
            },
          });
          e.specialCd = 3.6;
        } else if (dist <= e.radius + 22 && e.attackCd <= 0) {
          this.damagePlayer(Math.round(e.damage * berserkMult), e.element, e.name, e.tier, e);
          e.attackCd = 1.1;
        }
      } else if (e.role === 'RANGED' || e.role === 'CASTER') {
        if (dist < 490 && e.attackCd <= 0) {
          const projCount = (e.modifiers.includes('multi_proj') ? 3 : 1) + wsExtraProj;
          const spd = e.role === 'CASTER' ? 285 : 345;
          for (let i = 0; i < projCount; i++) {
            const offset = projCount === 1 ? 0 : (i - (projCount - 1) / 2) * 0.2;
            const ang = angToPlayer + offset;
            this.projectiles.push({
              id: this.nextId('ep'),
              fromPlayer: false,
              x: e.x + Math.cos(ang) * (e.radius + 4),
              y: e.y + Math.sin(ang) * (e.radius + 4),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: e.role === 'CASTER' ? 7 : 5,
              damage: Math.round(e.damage * berserkMult),
              element: e.element,
              color: ELEMENT_LABELS[e.element].color,
              life: 2.2,
              pierce: false,
              hitIds: new Set(),
              sourceName: e.name,
              sourceTier: e.tier,
            });
          }
          e.attackCd = e.modifiers.includes('hasted') ? 1.25 : 1.75;
        }
      }

      this.finalizeEnemyLocomotion(e, locoStartX, locoStartY, dt);
    }
  }

  private executeBossPattern(boss: EnemyEntity, pattern: BossPatternType, angToPlayer: number): void {
    const elemColor = ELEMENT_LABELS[boss.element].color;
    const extraP = this.hasWaystoneMod('extra_proj') ? 2 : 0;

    switch (pattern) {
      case 'SLAM_RING': {
        this.telegraphs.push({
          id: this.nextId('bslam'),
          fromPlayer: false,
          kind: 'CIRCLE',
          x: boss.x,
          y: boss.y,
          radius: 175,
          delay: 1.05,
          elapsed: 0,
          damage: Math.round(boss.damage * 1.55),
          element: boss.element,
          color: '#EF4444',
          sourceName: `${boss.name} (대지 강타)`,
          sourceTier: boss.tier,
        });
        break;
      }

      case 'CHARGE_LANE': {
        const tx = boss.x + Math.cos(angToPlayer) * 440;
        const ty = boss.y + Math.sin(angToPlayer) * 440;
        this.telegraphs.push({
          id: this.nextId('bchg'),
          fromPlayer: false,
          kind: 'LINE',
          x: boss.x,
          y: boss.y,
          tx,
          ty,
          radius: 36,
          width: boss.radius * 1.9,
          delay: 0.78,
          elapsed: 0,
          damage: 0,
          element: boss.element,
          color: '#EF4444',
          sourceName: `${boss.name} (파쇄 돌진)`,
          sourceTier: boss.tier,
          onDetonate: () => {
            if (boss.hp <= 0) return;
            boss.chargeState = {
              vx: Math.cos(angToPlayer) * 620,
              vy: Math.sin(angToPlayer) * 620,
              timeLeft: 0.65,
            };
          },
        });
        break;
      }

      case 'CONE_VOLLEY': {
        const count = (boss.phase === 2 ? 7 : 5) + extraP;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 0.2;
          const ang = angToPlayer + offset;
          this.projectiles.push({
            id: this.nextId('bp'),
            fromPlayer: false,
            x: boss.x + Math.cos(ang) * boss.radius,
            y: boss.y + Math.sin(ang) * boss.radius,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            radius: 8,
            damage: Math.round(boss.damage * 1.05),
            element: boss.element,
            color: elemColor,
            life: 2.6,
            pierce: false,
            hitIds: new Set(),
            sourceName: `${boss.name} (탄막)`,
            sourceTier: boss.tier,
          });
        }
        break;
      }

      case 'BULLET_SPIRAL': {
        const spokes = (boss.phase === 2 ? 12 : 9) + extraP;
        const baseAng = this.elapsedTime * 1.7;
        for (let i = 0; i < spokes; i++) {
          const ang = baseAng + (i / spokes) * Math.PI * 2;
          this.projectiles.push({
            id: this.nextId('bsp'),
            fromPlayer: false,
            x: boss.x + Math.cos(ang) * boss.radius,
            y: boss.y + Math.sin(ang) * boss.radius,
            vx: Math.cos(ang) * 265,
            vy: Math.sin(ang) * 265,
            radius: 8,
            damage: Math.round(boss.damage * 1.0),
            element: boss.element,
            color: boss.accentColor,
            life: 3.1,
            pierce: false,
            hitIds: new Set(),
            sourceName: `${boss.name} (나선 파동)`,
            sourceTier: boss.tier,
          });
        }
        break;
      }

      case 'METEOR_RAIN': {
        const count = boss.phase === 2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const mx =
            i === 0
              ? this.px
              : Math.max(120, Math.min(WORLD_W - 120, this.px + (Math.random() - 0.5) * 340));
          const my =
            i === 0
              ? this.py
              : Math.max(120, Math.min(WORLD_H - 120, this.py + (Math.random() - 0.5) * 340));
          this.telegraphs.push({
            id: this.nextId('bmet'),
            fromPlayer: false,
            kind: 'CIRCLE',
            x: mx,
            y: my,
            radius: 82,
            delay: 1.0 + i * 0.14,
            elapsed: 0,
            damage: Math.round(boss.damage * 1.45),
            element: boss.element,
            color: elemColor,
            sourceName: `${boss.name} (파멸 폭격)`,
            sourceTier: boss.tier,
          });
        }
        break;
      }

      case 'POISON_POOLS': {
        for (let i = 0; i < 3; i++) {
          const tx =
            i === 0
              ? this.px
              : Math.max(120, Math.min(WORLD_W - 120, this.px + (Math.random() - 0.5) * 280));
          const ty =
            i === 0
              ? this.py
              : Math.max(120, Math.min(WORLD_H - 120, this.py + (Math.random() - 0.5) * 280));
          this.telegraphs.push({
            id: this.nextId('bpool'),
            fromPlayer: false,
            kind: 'CIRCLE',
            x: tx,
            y: ty,
            radius: 84,
            delay: 0.9,
            elapsed: 0,
            damage: Math.round(boss.damage * 0.8),
            element: boss.element,
            color: '#A855F7',
            sourceName: `${boss.name} (부식 장판)`,
            sourceTier: boss.tier,
            spawnPool: true,
          });
        }
        break;
      }

      case 'NOVA_BURST': {
        this.telegraphs.push({
          id: this.nextId('bnova'),
          fromPlayer: false,
          kind: 'RING',
          x: boss.x,
          y: boss.y,
          radius: 235,
          delay: 1.05,
          elapsed: 0,
          damage: Math.round(boss.damage * 1.4),
          element: boss.element,
          color: elemColor,
          sourceName: `${boss.name} (확산 노바)`,
          sourceTier: boss.tier,
        });
        break;
      }

      case 'CROSS_BEAM': {
        const baseA = angToPlayer;
        const arms = boss.phase === 2 ? 4 : 2;
        for (let i = 0; i < arms; i++) {
          const a = baseA + (i * Math.PI) / arms;
          this.telegraphs.push({
            id: this.nextId('bbeam'),
            fromPlayer: false,
            kind: 'LINE',
            x: boss.x - Math.cos(a) * 460,
            y: boss.y - Math.sin(a) * 460,
            tx: boss.x + Math.cos(a) * 460,
            ty: boss.y + Math.sin(a) * 460,
            radius: 26,
            width: 44,
            delay: 1.0,
            elapsed: 0,
            damage: Math.round(boss.damage * 1.5),
            element: boss.element,
            color: elemColor,
            sourceName: `${boss.name} (심판의 광선)`,
            sourceTier: boss.tier,
          });
        }
        break;
      }

      case 'SUMMON_PACK': {
        if (this.enemies.length < 7) {
          const arch = this.act.enemies[Math.floor(Math.random() * this.act.enemies.length)];
          for (let i = 0; i < 2; i++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnSingleEnemy(
              arch,
              'NORMAL',
              boss.x + Math.cos(ang) * 95,
              boss.y + Math.sin(ang) * 95,
              []
            );
          }
          this.log(`${boss.name}이(가) 하수인을 소환했습니다!`);
        }
        break;
      }
    }
  }

  private moveEnemyWithCollisions(e: EnemyEntity, dx: number, dy: number): void {
    let nx = Math.max(e.radius + 26, Math.min(WORLD_W - e.radius - 26, e.x + dx));
    let ny = Math.max(e.radius + 26, Math.min(WORLD_H - e.radius - 26, e.y + dy));

    for (const p of this.pillars) {
      const dist = Math.hypot(nx - p.x, ny - p.y);
      const minDist = e.radius + p.r;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        nx += ((nx - p.x) / dist) * push;
        ny += ((ny - p.y) / dist) * push;
      }
    }

    for (const other of this.enemies) {
      if (other.id === e.id) continue;
      const dist = Math.hypot(nx - other.x, ny - other.y);
      const minDist = e.radius + other.radius;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) * 0.35;
        nx += ((nx - other.x) / dist) * push;
        ny += ((ny - other.y) / dist) * push;
      }
    }

    e.x = nx;
    e.y = ny;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (
        p.life <= 0 ||
        p.x < 20 ||
        p.x > WORLD_W - 20 ||
        p.y < 20 ||
        p.y > WORLD_H - 20 ||
        this.collidesPillar(p.x, p.y, p.radius * 0.6)
      ) {
        if (p.explodeRadius && p.fromPlayer) {
          this.explodePlayerProjectile(p);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let consumed = false;
        const pLen = Math.hypot(p.vx, p.vy) || 1;
        const hitDx = p.vx / pLen;
        const hitDy = p.vy / pLen;
        for (const e of [...this.enemies]) {
          if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
          if (Math.hypot(p.x - e.x, p.y - e.y) <= p.radius + e.radius) {
            p.hitIds.add(e.id);
            const perfectBonus = this.perfectDodgeBuffTimer > 0 ? 45 : 0;
            const isCrit = Math.random() * 100 < this.stats.critChance + (p.critBonus ?? 0) + perfectBonus;
            const dmg = isCrit ? Math.round(p.damage * this.stats.critMulti) : p.damage;
            if (p.explodeRadius) {
              this.explodePlayerProjectile(p);
            } else {
              this.damageEnemy(e, dmg, p.element, isCrit, p.supports ?? [], hitDx, hitDy);
            }

            // Support Rune: Chain Fork bounce to nearest unhit enemy!
            if ((p.chainsLeft ?? 0) > 0) {
              const nextTarget = this.enemies
                .filter(
                  (other) =>
                    !p.hitIds.has(other.id) &&
                    other.hp > 0 &&
                    Math.hypot(other.x - p.x, other.y - p.y) <= 290
                )
                .sort(
                  (a, b) =>
                    Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)
                )[0];
              if (nextTarget) {
                p.chainsLeft = (p.chainsLeft ?? 1) - 1;
                const ang = Math.atan2(nextTarget.y - p.y, nextTarget.x - p.x);
                p.vx = Math.cos(ang) * pLen;
                p.vy = Math.sin(ang) * pLen;
                p.life = Math.max(p.life, 0.5);
                continue;
              }
            }

            if (!p.pierce) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) this.projectiles.splice(i, 1);
      } else {
        if (Math.hypot(p.x - this.px, p.y - this.py) <= p.radius + 14) {
          this.damagePlayer(
            p.damage,
            p.element,
            p.sourceName ?? '적 투사체',
            p.sourceTier ?? 'NORMAL'
          );
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private explodePlayerProjectile(p: Projectile): void {
    const rad = p.explodeRadius ?? 80;
    this.stampDecal(p.x, p.y, 'SCORCH', 1.0);
    this.effects.push({
      kind: 'NOVA',
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: rad,
      color: p.color,
      life: 0.28,
      maxLife: 0.28,
    });
    for (const e of [...this.enemies]) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
        const perfectBonus = this.perfectDodgeBuffTimer > 0 ? 45 : 0;
        const isCrit = Math.random() * 100 < this.stats.critChance + (p.critBonus ?? 0) + perfectBonus;
        const dmg = isCrit ? Math.round(p.damage * this.stats.critMulti) : p.damage;
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
        this.damageEnemy(e, dmg, p.element, isCrit, p.supports ?? [], (e.x - p.x) / d, (e.y - p.y) / d);
      }
    }
  }

  private updateTelegraphs(dt: number): void {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      if (tg.elapsed >= tg.delay) {
        this.detonateTelegraph(tg);
        this.telegraphs.splice(i, 1);
      }
    }
  }

  private detonateTelegraph(tg: TelegraphZone): void {
    if (tg.onDetonate) {
      tg.onDetonate();
      return;
    }

    if (tg.fromPlayer) {
      this.effects.push({
        kind: 'NOVA',
        x: tg.x,
        y: tg.y,
        radius: 16,
        maxRadius: tg.radius,
        color: tg.color,
        life: 0.34,
        maxLife: 0.34,
      });
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - tg.x, e.y - tg.y) <= tg.radius + e.radius) {
          const isCrit = Math.random() * 100 < this.stats.critChance;
          const dmg = isCrit ? Math.round(tg.damage * this.stats.critMulti) : tg.damage;
          this.damageEnemy(e, dmg, tg.element, isCrit, tg.supports ?? [], 0, 1);
        }
      }
      return;
    }

    this.triggerShake(0.2, 8, 0, 1);
    sfx.play(tg.element === 'LIGHTNING' ? 'lightning' : tg.element === 'COLD' ? 'frost' : 'fire');
    if (tg.element === 'FIRE') this.stampDecal(tg.x, tg.y, 'SCORCH', 1.3);
    else if (tg.element === 'COLD') this.stampDecal(tg.x, tg.y, 'FROST', 1.3);

    if (tg.spawnPool) {
      this.pools.push({
        x: tg.x,
        y: tg.y,
        radius: tg.radius,
        dps: Math.round(tg.damage * 0.72),
        element: tg.element,
        color: tg.color,
        life: 5.5,
        maxLife: 5.5,
        tickTimer: 0.25,
        sourceName: tg.sourceName,
        sourceTier: tg.sourceTier,
      });
    }

    if (tg.kind === 'CIRCLE') {
      this.effects.push({
        kind: 'NOVA',
        x: tg.x,
        y: tg.y,
        radius: 18,
        maxRadius: tg.radius,
        color: tg.color,
        life: 0.32,
        maxLife: 0.32,
      });
      if (Math.hypot(this.px - tg.x, this.py - tg.y) <= tg.radius + 10) {
        this.damagePlayer(tg.damage, tg.element, tg.sourceName, tg.sourceTier);
      }
    } else if (tg.kind === 'RING') {
      this.effects.push({
        kind: 'NOVA',
        x: tg.x,
        y: tg.y,
        radius: 65,
        maxRadius: tg.radius,
        color: tg.color,
        life: 0.35,
        maxLife: 0.35,
      });
      const d = Math.hypot(this.px - tg.x, this.py - tg.y);
      if (d <= tg.radius + 10 && d >= 58) {
        this.damagePlayer(tg.damage, tg.element, tg.sourceName, tg.sourceTier);
      }
    } else if (tg.kind === 'LINE' && tg.tx !== undefined && tg.ty !== undefined) {
      this.effects.push({
        kind: 'CHAIN',
        x: tg.x,
        y: tg.y,
        color: tg.color,
        life: 0.26,
        maxLife: 0.26,
        points: [
          { x: tg.x, y: tg.y },
          { x: tg.tx, y: tg.ty },
        ],
      });
      const distToSeg = pointToSegmentDist(this.px, this.py, tg.x, tg.y, tg.tx, tg.ty);
      if (distToSeg <= (tg.width ?? 40) * 0.5 + 10) {
        this.damagePlayer(tg.damage, tg.element, tg.sourceName, tg.sourceTier);
      }
    }
  }

  private updatePools(dt: number): void {
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const pool = this.pools[i];
      pool.life -= dt;
      if (pool.life <= 0) {
        this.pools.splice(i, 1);
        continue;
      }
      pool.tickTimer -= dt;
      if (pool.tickTimer <= 0) {
        pool.tickTimer = 0.5;
        if (Math.hypot(this.px - pool.x, this.py - pool.y) <= pool.radius) {
          this.damagePlayer(
            Math.max(2, Math.round(pool.dps * 0.5)),
            pool.element,
            pool.sourceName,
            pool.sourceTier
          );
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.effects.splice(i, 1);
        continue;
      }
      if (fx.kind === 'TEXT') {
        fx.x += (fx.vx ?? 0) * dt;
        fx.y += (fx.vy ?? -56) * dt;
        if (fx.vy !== undefined) {
          fx.vy += 155 * dt;
        }
      } else if (fx.kind === 'PARTICLE' && fx.vx !== undefined && fx.vy !== undefined) {
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        fx.vx *= 0.94;
        fx.vy *= 0.94;
      }
    }
    for (let i = this.skillEffects.length - 1; i >= 0; i--) {
      const sfxInst = this.skillEffects[i];
      sfxInst.life -= dt;
      if (sfxInst.life <= 0) {
        this.skillEffects.splice(i, 1);
        continue;
      }
      if (sfxInst.kind === 'GOLD_TRAIL') {
        sfxInst.tx = this.px;
        sfxInst.ty = this.py - 8;
      }
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, big: boolean): void {
    this.effects.push({
      kind: 'TEXT',
      x,
      y,
      vx: (Math.random() - 0.5) * (big ? 38 : 26),
      vy: big ? -104 : -78,
      text,
      color,
      big,
      life: big ? 0.96 : 0.76,
      maxLife: big ? 0.96 : 0.76,
    });
  }

  private triggerShake(duration: number, mag: number, dirX = 0, dirY = 0): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeDirX = dirX;
    this.shakeDirY = dirY;
  }

  private completeExplorationStage(): void {
    if (this.ended) return;
    this.ended = true;
    sfx.setLowHpFilter(false);
    sfx.play('victory');
    const base = this.getActBaseStats();
    this.callbacks.onStageVictory({
      xpBonus: Math.round(base.xp * 4.2),
      goldBonus: Math.round(30 + this.act.id * 18),
    });
  }

  private collectLootAtIndex(idx: number): void {
    const loot = this.loots[idx];
    if (!loot) return;
    const accepted = this.callbacks.onLootPicked({
      item: loot.item,
      waystone: loot.waystone,
      gold: loot.gold,
      currency: loot.currency,
    });
    if (!accepted) {
      this.warn('인벤토리가 가득 찼습니다! (I 키로 불필요한 장비를 분해하세요)', 2.4);
      return;
    }
    if (loot.item) {
      this.spawnText(loot.x, loot.y - 14, `+ ${loot.item.name}`, RARITY_META[loot.item.rarity].color, false);
    } else if (loot.waystone) {
      this.spawnText(loot.x, loot.y - 14, `+ ${loot.waystone.name}`, '#F97316', true);
    } else if (loot.gold) {
      this.skillEffects.push({
        kind: 'GOLD_TRAIL',
        x: loot.x,
        y: loot.y,
        tx: this.px,
        ty: this.py - 8,
        radius: 5,
        color: '#FACC15',
        life: 0.28,
        maxLife: 0.28,
      });
      this.spawnText(loot.x, loot.y - 14, `+${loot.gold} 골드`, '#EAB308', false);
    } else if (loot.currency) {
      const meta = CURRENCY_META[loot.currency.kind];
      this.skillEffects.push({
        kind: 'GOLD_TRAIL',
        x: loot.x,
        y: loot.y,
        tx: this.px,
        ty: this.py - 8,
        radius: 6,
        color: meta.color,
        life: 0.32,
        maxLife: 0.32,
      });
      this.spawnText(loot.x, loot.y - 14, `+${loot.currency.amount} ${meta.name}`, meta.color, false);
    }
    this.loots.splice(idx, 1);
  }

  private pushHud(force: boolean): void {
    if (!force && this.ended) return;

    let bossInfo: HudEnemyBossInfo | null = null;
    const boss = this.enemies.find((e) => e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS');
    const rare = this.enemies.find((e) => e.tier === 'RARE');
    const featured = boss ?? rare ?? null;
    if (featured) {
      bossInfo = {
        name: featured.name,
        title: featured.title ?? (featured.tier === 'RARE' ? '희귀 엘리트 몬스터' : '보스'),
        tier: featured.tier,
        hp: Math.max(0, Math.round(featured.hp)),
        maxHp: featured.maxHp,
        phase: featured.phase,
        modifiers: featured.modifiers.map((m) => RARE_MODIFIERS[m].name),
        element: featured.element,
      };
    }

    const activeBuffs: ActiveBuffInfo[] = [];
    if (this.perfectDodgeBuffTimer > 0) {
      activeBuffs.push({
        id: 'perfect_dodge',
        label: '완벽한 회피 (+45% 치명타)',
        remaining: this.perfectDodgeBuffTimer,
        duration: 3.5,
        color: '#38BDF8',
      });
    }
    if (this.bloodRageTimer > 0) {
      activeBuffs.push({
        id: 'blood_rage',
        label: '피의 격노',
        remaining: this.bloodRageTimer,
        duration: 6,
        color: '#DC2626',
      });
    }
    if (this.aegisWardTimer > 0) {
      activeBuffs.push({
        id: 'aegis_ward',
        label: '강철 수호진',
        remaining: this.aegisWardTimer,
        duration: 4.5,
        color: '#C89B3C',
      });
    }
    if (this.flaskBuffTimers[2] > 0) {
      activeBuffs.push({
        id: 'quicksilver',
        label: '수은 가속',
        remaining: this.flaskBuffTimers[2],
        duration: 4.5,
        color: '#60A5FA',
      });
    }
    if (this.flaskBuffTimers[3] > 0) {
      activeBuffs.push({
        id: 'granite',
        label: '화강암 방벽',
        remaining: this.flaskBuffTimers[3],
        duration: 4.5,
        color: '#EAB308',
      });
    }

    const minimap: MinimapEntity[] = [
      { x: this.px / WORLD_W, y: this.py / WORLD_H, kind: 'PLAYER' },
    ];
    for (const e of this.enemies) {
      minimap.push({
        x: e.x / WORLD_W,
        y: e.y / WORLD_H,
        kind:
          e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS'
            ? 'BOSS'
            : e.tier === 'RARE'
            ? 'RARE'
            : e.tier === 'CHAMPION'
            ? 'CHAMPION'
            : 'NORMAL',
      });
    }
    if (this.riftEvent && this.riftEvent.state !== 'COMPLETED') {
      minimap.push({ x: this.riftEvent.x / WORLD_W, y: this.riftEvent.y / WORLD_H, kind: 'RIFT' });
    }
    if (this.altarEvent && !this.altarEvent.used) {
      minimap.push({ x: this.altarEvent.x / WORLD_W, y: this.altarEvent.y / WORLD_H, kind: 'ALTAR' });
    }
    if (this.portalActive) {
      minimap.push({ x: this.portalX / WORLD_W, y: this.portalY / WORLD_H, kind: 'PORTAL' });
    }
    for (const l of this.loots) {
      if (
        (l.item && (l.item.rarity === 'RARE' || l.item.rarity === 'UNIQUE')) ||
        l.waystone ||
        l.currency?.kind === 'bloodRelics'
      ) {
        minimap.push({ x: l.x / WORLD_W, y: l.y / WORLD_H, kind: 'LOOT' });
      }
    }

    const nearbyLootCount = this.loots.filter(
      (l) => Math.hypot(l.x - this.px, l.y - this.py) < 120
    ).length;

    let nearbyEventPrompt: string | null = null;
    if (
      this.riftEvent &&
      this.riftEvent.state === 'IDLE' &&
      Math.hypot(this.riftEvent.x - this.px, this.riftEvent.y - this.py) < 98
    ) {
      nearbyEventPrompt = '심연의 균열 개방 [F]';
    } else if (
      this.altarEvent &&
      !this.altarEvent.used &&
      Math.hypot(this.altarEvent.x - this.px, this.altarEvent.y - this.py) < 98
    ) {
      nearbyEventPrompt = '타락의 제단 봉헌 [F]';
    }

    const atkSpd = this.getEffectiveAttackSpeed();
    const skillCooldowns = {} as Record<SkillSlotKey, { remaining: number; max: number }>;
    SKILL_SLOT_ORDER.forEach((slot) => {
      const sk = SKILLS[this.skillLoadout[slot]];
      const c = computeSkillManaAndCd(sk, this.skillSupports[slot] ?? [], atkSpd);
      skillCooldowns[slot] = { remaining: this.skillCds[slot], max: c.cooldown };
    });

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.stats.maxHp,
      mana: Math.round(this.mana),
      maxMana: this.stats.maxMana,
      lowHpPulse: this.hp > 0 && this.hp <= this.stats.maxHp * 0.25,
      perfectDodgeTimer: this.perfectDodgeBuffTimer,
      dodgeCooldownRemaining: this.dodgeCd,
      dodgeCooldownMax: this.stats.dodgeCooldown,
      isDodging: this.dodgeTimer > 0,
      skillCooldowns,
      flasks: this.flasks.map((f, i) => ({
        currentCharges: Math.floor(f.currentCharges),
        maxCharges: f.maxCharges,
        activeRemaining: this.flaskBuffTimers[i] ?? 0,
      })),
      killsInStage: this.killsInStage,
      quotaInStage: this.quotaInStage,
      championsKilledInStage: this.championsKilledInStage,
      portalActive: this.portalActive,
      bossInfo,
      activeBuffs,
      minimap,
      nearbyLootCount,
      nearbyEventPrompt,
      riftState:
        this.riftEvent && this.riftEvent.state === 'ACTIVE'
          ? {
              active: true,
              timeRemaining: Math.max(0, this.riftEvent.timeRemaining),
              kills: this.riftEvent.kills,
              targetKills: this.riftEvent.targetKills,
            }
          : null,
      statusWarning: this.statusWarning,
      combatLog: this.combatLog,
    });
  }

  // ==================== 4-LAYER RENDERING PIPELINE ====================

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w === 0 || h === 0) return;

    ctx.save();
    ctx.fillStyle = this.act.palette.floor;
    ctx.fillRect(0, 0, w, h);

    // Directional Screen Shake & Dynamic Camera Zoom
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      const decay = Math.min(1, this.shakeTime * 6);
      const jitter = (Math.random() - 0.5) * this.shakeMag * 0.9;
      sx = (this.shakeDirX * this.shakeMag * 0.8 + jitter) * decay;
      sy = (this.shakeDirY * this.shakeMag * 0.8 + jitter) * decay;
    }
    const cam = this.getCameraTransform(sx, sy);

    ctx.translate(w * 0.5 + sx, h * 0.5 + sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.camX, -cam.camY);

    // [LAYER 1]: Blit Static Terrain & Persistent Battle Decals Offscreen Canvas
    if (!this.terrainTextureBaked && isActFloorTextureReady(this.act.id)) {
      this.bakeStaticTerrainToLayer1();
    }
    ctx.drawImage(this.decalCanvas, 0, 0);
    renderEnvProps(ctx, this.envProps, this.elapsedTime, this.act.palette.accent);

    // [LAYER 2]: Active Combat Entities
    for (const pool of this.pools) {
      const alpha = Math.min(0.45, (pool.life / pool.maxLife) * 0.5);
      const grad = ctx.createRadialGradient(pool.x, pool.y, 6, pool.x, pool.y, pool.radius);
      grad.addColorStop(0, hexToRgba(pool.color, alpha));
      grad.addColorStop(1, hexToRgba(pool.color, 0.04));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(pool.color, alpha + 0.22);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Dynamic Event Monoliths: Abyssal Rift & Blood Altar
    if (this.riftEvent && this.riftEvent.state !== 'COMPLETED') {
      this.renderRiftMonolith(ctx, this.riftEvent);
    }
    if (this.altarEvent && !this.altarEvent.used) {
      this.renderBloodAltar(ctx, this.altarEvent);
    }

    if (this.portalActive) {
      this.renderPortal(ctx);
    }

    for (const tg of this.telegraphs) {
      this.renderTelegraph(ctx, tg);
    }

    for (const p of this.pillars) {
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(p.x + 8, p.y + 10, p.r, p.r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.act.palette.wall;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.act.palette.wallHighlight;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(200, 155, 60, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.renderLoots(ctx);

    for (const fx of this.effects) {
      if (fx.kind === 'AFTERIMAGE') {
        const a = (fx.life / fx.maxLife) * 0.48;
        renderArchivistRig(ctx, {
          x: fx.x,
          y: fx.y,
          scale: 1.0,
          aimAngle: fx.angle ?? this.aimAngle,
          moveAngle: fx.angle ?? this.locomotionAngle,
          moveSpeedRatio: 1.2,
          walkPhase: this.walkPhase,
          elapsedTime: this.elapsedTime,
          animState: 'DODGE',
          attackProgress: 0,
          castProgress: 0,
          dodgeProgress: fx.dodgeProgress ?? 0.5,
          hitProgress: 0,
          deathProgress: 0,
          levelUpProgress: 0,
          drinkTimer: 0,
          drinkFlaskKind: null,
          appearance: this.appearance,
          isAfterimage: true,
          afterimageAlpha: a,
          afterimageTint: fx.color,
        });
      }
    }

    for (const e of this.enemies) {
      this.renderEnemy(ctx, e);
    }

    this.renderPlayer(ctx);

    for (const p of this.projectiles) {
      renderShapedProjectile(ctx, p, this.elapsedTime);
    }

    for (const sfxInst of this.skillEffects) {
      renderSkillEffectInstance(ctx, sfxInst);
    }

    this.renderUpperEffects(ctx);

    ctx.restore();

    // [LAYER 3]: Real-Time Dynamic Darkness & Torch/Projectile Light Radius Overlay
    this.renderDynamicLightingLayer(ctx, w, h, cam);

    // Post-FX: Perfect Dodge Chromatic Rim, Low-HP Abyssal Pulse Vignette, Hit Flash
    if (this.chromaticTimer > 0) {
      const a = Math.min(0.45, this.chromaticTimer * 1.4);
      ctx.strokeStyle = `rgba(56, 189, 248, ${a})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, w, h);
    }

    if (this.hp > 0 && this.hp <= this.stats.maxHp * 0.25) {
      const beat = 0.26 + Math.abs(Math.sin(this.elapsedTime * 5.2)) * 0.28;
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(160, 12, 24, ${beat})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.playerHitFlash > 0) {
      const hitAlpha = Math.min(0.58, this.playerHitFlash * 1.9);
      const hitVig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.28,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      hitVig.addColorStop(0, 'rgba(0,0,0,0)');
      hitVig.addColorStop(1, `rgba(200, 22, 36, ${hitAlpha})`);
      ctx.fillStyle = hitVig;
      ctx.fillRect(0, 0, w, h);

      const dirAng = Math.atan2(this.lastHitFromY, this.lastHitFromX);
      ctx.save();
      ctx.strokeStyle = `rgba(248, 113, 113, ${hitAlpha * 1.2})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.16, dirAng - 0.55, dirAng + 0.55);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderDynamicLightingLayer(
    mainCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    cam: CameraTransform
  ): void {
    const scale = 0.5;
    const lw = Math.max(160, Math.floor(viewW * scale));
    const lh = Math.max(100, Math.floor(viewH * scale));
    if (this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
    }
    const lctx = this.lightCtx;
    const riftActive = this.riftEvent?.state === 'ACTIVE';

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    // Atmospheric dark fantasy shadow layer — raised visibility so floor props and silhouettes read clearly
    lctx.fillStyle = riftActive ? 'rgba(6, 2, 14, 0.56)' : 'rgba(5, 4, 9, 0.38)';
    lctx.fillRect(0, 0, lw, lh);

    // Punch dynamic radial lights using destination-out
    lctx.globalCompositeOperation = 'destination-out';
    const punchLight = (wx: number, wy: number, radius: number, strength = 1) => {
      const sxScreen = (wx - cam.camX) * cam.zoom + viewW * 0.5 + cam.shakeX;
      const syScreen = (wy - cam.camY) * cam.zoom + viewH * 0.5 + cam.shakeY;
      const sx = sxScreen * scale;
      const sy = syScreen * scale;
      const sr = radius * cam.zoom * scale;
      if (sx + sr < 0 || sx - sr > lw || sy + sr < 0 || sy - sr > lh) return;
      const g = lctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.65, `rgba(0,0,0,${strength * 0.45})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, sr, 0, Math.PI * 2);
      lctx.fill();
    };

    // 1. Exile flickering warm torchlight radius
    const flicker = Math.sin(this.elapsedTime * 11) * 10 + Math.cos(this.elapsedTime * 7) * 6;
    punchLight(this.px, this.py, 340 + flicker, 1.0);

    // 1b. Environment torches & braziers illuminate the battlefield
    for (const prop of this.envProps) {
      if (prop.kind === 'TORCH' || prop.kind === 'BRAZIER') {
        punchLight(prop.x, prop.y - 12, 135, 0.72);
      }
    }

    // 2. Every flying elemental projectile lights up the floor as it travels!
    for (const p of this.projectiles) {
      punchLight(p.x, p.y, p.fromPlayer ? 115 : 80, 0.85);
    }

    // 3. Bosses, Rares, Champions glow faintly through the gloom
    for (const e of this.enemies) {
      if (e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS') {
        punchLight(e.x, e.y, 230, 0.95);
      } else if (e.tier === 'RARE' || e.tier === 'CHAMPION') {
        punchLight(e.x, e.y, 125, 0.72);
      }
    }

    // 4. Special Events, Portal, and High-Tier Loot Beams
    if (this.riftEvent && this.riftEvent.state !== 'COMPLETED') {
      punchLight(this.riftEvent.x, this.riftEvent.y, 175, 0.88);
    }
    if (this.altarEvent && !this.altarEvent.used) {
      punchLight(this.altarEvent.x, this.altarEvent.y, 135, 0.8);
    }
    if (this.portalActive) {
      punchLight(this.portalX, this.portalY, 190, 0.95);
    }
    for (const l of this.loots) {
      if (l.item?.rarity === 'UNIQUE' || l.waystone || l.currency?.kind === 'bloodRelics') {
        punchLight(l.x, l.y - 20, 130, 0.9);
      }
    }

    mainCtx.save();
    mainCtx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);

    // Subtle warm amber torch halo around player
    const pxScreen = (this.px - cam.camX) * cam.zoom + viewW * 0.5 + cam.shakeX;
    const pyScreen = (this.py - cam.camY) * cam.zoom + viewH * 0.5 + cam.shakeY;
    const warmR = 250 * cam.zoom;
    const warm = mainCtx.createRadialGradient(pxScreen, pyScreen, 10, pxScreen, pyScreen, warmR);
    warm.addColorStop(0, 'rgba(255, 195, 110, 0.08)');
    warm.addColorStop(1, 'rgba(255, 180, 90, 0)');
    mainCtx.fillStyle = warm;
    mainCtx.beginPath();
    mainCtx.arc(pxScreen, pyScreen, warmR, 0, Math.PI * 2);
    mainCtx.fill();
    mainCtx.restore();
  }

  private renderRiftMonolith(ctx: CanvasRenderingContext2D, r: AbyssalRiftEvent): void {
    const pulse = 1 + Math.sin(this.elapsedTime * 5) * 0.1;
    const grad = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, 58 * pulse);
    grad.addColorStop(0, 'rgba(192, 132, 252, 0.92)');
    grad.addColorStop(0.55, 'rgba(126, 34, 206, 0.42)');
    grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 58 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '600 12px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E9D5FF';
    ctx.fillText(
      r.state === 'IDLE' ? '심연의 균열 [F 개방]' : `균열 개방 중 (${r.kills}/${r.targetKills})`,
      r.x,
      r.y - 38
    );
  }

  private renderBloodAltar(ctx: CanvasRenderingContext2D, a: BloodAltarEvent): void {
    const pulse = 1 + Math.sin(this.elapsedTime * 3.5) * 0.08;
    const grad = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, 46 * pulse);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
    grad.addColorStop(0.6, 'rgba(153, 27, 27, 0.35)');
    grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 46 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x - 16, a.y - 16, 32, 32);

    ctx.font = '600 12px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FECACA';
    ctx.fillText('타락의 제단 [F 봉헌]', a.x, a.y - 28);
  }

  private renderPortal(ctx: CanvasRenderingContext2D): void {
    const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08;
    const grad = ctx.createRadialGradient(
      this.portalX,
      this.portalY,
      4,
      this.portalX,
      this.portalY,
      54 * pulse
    );
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.92)');
    grad.addColorStop(0.55, 'rgba(200, 155, 60, 0.45)');
    grad.addColorStop(1, 'rgba(200, 155, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.portalX, this.portalY, 54 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.portalX, this.portalY, 34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '600 13px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('차원문 열림 (이동 또는 F)', this.portalX, this.portalY - 44);
  }

  private renderTelegraph(ctx: CanvasRenderingContext2D, tg: TelegraphZone): void {
    const pct = Math.min(1, tg.elapsed / tg.delay);
    const fillAlpha = tg.fromPlayer ? 0.18 : 0.16 + pct * 0.24;

    if (tg.kind === 'CIRCLE') {
      ctx.fillStyle = hexToRgba(tg.color, fillAlpha);
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hexToRgba(tg.color, 0.24);
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hexToRgba(tg.color, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tg.kind === 'RING') {
      ctx.strokeStyle = hexToRgba(tg.color, 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(tg.color, 0.42);
      ctx.lineWidth = Math.max(8, (tg.radius - 60) * pct * 0.35);
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, 60 + (tg.radius - 60) * pct, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tg.kind === 'LINE' && tg.tx !== undefined && tg.ty !== undefined) {
      ctx.save();
      ctx.strokeStyle = hexToRgba(tg.color, 0.22 + pct * 0.25);
      ctx.lineWidth = tg.width ?? 40;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y);
      ctx.lineTo(tg.tx, tg.ty);
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(tg.color, 0.92);
      ctx.lineWidth = Math.max(2, (tg.width ?? 40) * pct * 0.24);
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y);
      ctx.lineTo(tg.tx, tg.ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderLoots(ctx: CanvasRenderingContext2D): void {
    for (const l of this.loots) {
      const rarity = l.item?.rarity;
      const isUnique =
        rarity === 'UNIQUE' || !!l.waystone || l.currency?.kind === 'bloodRelics';
      const isRare = rarity === 'RARE' || l.currency?.kind === 'chaosShards' || l.currency?.kind === 'regalShards';
      const isMagic = rarity === 'MAGIC' || l.currency?.kind === 'transmuteShards';

      const color = l.item
        ? RARITY_META[l.item.rarity].color
        : l.waystone
        ? '#F97316'
        : l.currency
        ? CURRENCY_META[l.currency.kind].color
        : '#EAB308';

      const beamH = isUnique ? 210 : isRare ? 115 : isMagic ? 64 : 36;
      const beamW = isUnique ? 18 : isRare ? 10 : 6;
      const beamAlpha = isUnique ? 0.78 : isRare ? 0.48 : isMagic ? 0.3 : 0.16;

      const grad = ctx.createLinearGradient(l.x, l.y, l.x, l.y - beamH);
      grad.addColorStop(0, hexToRgba(color, beamAlpha));
      grad.addColorStop(1, hexToRgba(color, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(l.x - beamW * 0.5, l.y - beamH, beamW, beamH);

      if (isUnique) {
        const ringPulse = 1 + Math.sin(this.elapsedTime * 5) * 0.14;
        ctx.strokeStyle = hexToRgba(color, 0.9);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(l.x, l.y + 2, 16 * ringPulse, 7 * ringPulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(l.x, l.y, isUnique ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      const label = l.item
        ? isUnique
          ? `★ ${l.item.name}`
          : l.item.name
        : l.waystone
        ? `★ ${l.waystone.name}`
        : l.currency
        ? `${CURRENCY_META[l.currency.kind].name} x${l.currency.amount}`
        : `${l.gold} 골드`;

      ctx.font = isUnique
        ? '700 12px "Noto Serif KR", "Noto Sans KR", sans-serif'
        : '600 11px "Noto Sans KR", sans-serif';
      const tw = ctx.measureText(label).width + (isUnique ? 20 : 14);
      const th = isUnique ? 22 : 18;
      const boxY = l.y - (isUnique ? 32 : 26);

      ctx.fillStyle = isUnique ? 'rgba(38, 15, 8, 0.96)' : 'rgba(11, 10, 14, 0.9)';
      ctx.fillRect(l.x - tw * 0.5, boxY, tw, th);
      ctx.strokeStyle = isUnique ? '#FDBA74' : hexToRgba(color, 0.82);
      ctx.lineWidth = isUnique ? 1.8 : 1;
      ctx.strokeRect(l.x - tw * 0.5, boxY, tw, th);

      ctx.fillStyle = isUnique ? '#FED7AA' : color;
      ctx.textAlign = 'center';
      ctx.fillText(label, l.x, boxY + (isUnique ? 15 : 13));
    }
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    renderDistinctEnemy(
      ctx,
      {
        id: e.id,
        actId: this.act.id,
        name: e.name,
        title: e.title,
        tier: e.tier,
        role: e.role,
        element: e.element,
        x: e.x,
        y: e.y,
        vx: e.vx,
        vy: e.vy,
        radius: e.radius,
        hp: e.hp,
        maxHp: e.maxHp,
        color: e.color,
        accentColor: e.accentColor,
        modifiers: e.modifiers,
        hitFlash: e.hitFlash,
        slowTimer: e.slowTimer,
        phase: e.phase,
        chargeActive: Boolean(e.chargeState),
        walkPhase: e.walkPhase,
        facingX: e.facingX,
      },
      this.px,
      this.py,
      this.elapsedTime
    );
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    if (this.stats.legacyDamageBonusPct >= 4.5 && !this.isDying) {
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        this.px,
        this.py + 14,
        24 + Math.sin(this.elapsedTime * 3) * 2,
        10.5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    if (this.perfectDodgeBuffTimer > 0 && !this.isDying) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 14, 22, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const animState = resolveCharacterAnimState({
      isDead: this.isDying || this.hp <= 0,
      levelUpTimer: this.levelUpAnimTimer,
      dodgeTimer: this.dodgeTimer,
      hitFlashTimer: this.playerHitFlash,
      castAnimTimer: this.castAnimTimer,
      attackAnimTimer: this.attackAnimTimer,
      moveSpeedRatio: this.moveSpeedRatio,
    });

    const resolvedDirection = resolve16WayDirection(
      this.locomotionAngle,
      this.prevSector16,
      this.prevDirIndex8
    );

    renderArchivistRig(ctx, {
      x: this.px,
      y: this.py,
      scale: 1.0,
      aimAngle: this.aimAngle,
      moveAngle: this.locomotionAngle,
      moveSpeedRatio: this.moveSpeedRatio,
      walkPhase: this.walkPhase,
      resolvedDirection,
      hitRecoilX: -this.lastHitFromX,
      hitRecoilY: -this.lastHitFromY,
      elapsedTime: this.elapsedTime,
      animState,
      attackProgress:
        this.attackAnimMax > 0
          ? Math.max(0, Math.min(1, 1 - this.attackAnimTimer / this.attackAnimMax))
          : 0,
      castProgress:
        this.castAnimMax > 0
          ? Math.max(0, Math.min(1, 1 - this.castAnimTimer / this.castAnimMax))
          : 0,
      dodgeProgress:
        this.dodgeDuration > 0
          ? Math.max(0, Math.min(1, 1 - this.dodgeTimer / this.dodgeDuration))
          : 0,
      hitProgress:
        this.playerHitFlash > 0
          ? Math.max(0, Math.min(1, this.playerHitFlash / 0.26))
          : 0,
      deathProgress: Math.max(0, Math.min(1, this.deathAnimTimer / 0.78)),
      levelUpProgress:
        this.levelUpAnimMax > 0
          ? Math.max(0, Math.min(1, this.levelUpAnimTimer / this.levelUpAnimMax))
          : 0,
      drinkTimer: this.drinkTimer,
      drinkFlaskKind: this.drinkFlaskKind,
      appearance: this.appearance,
    });

    if (!this.isDying) {
      renderPlayerBuffOverlays(
        ctx,
        this.px,
        this.py,
        this.elapsedTime,
        this.bloodRageTimer,
        this.aegisWardTimer
      );
    }
  }

  private renderUpperEffects(ctx: CanvasRenderingContext2D): void {
    for (const fx of this.effects) {
      const t = fx.life / fx.maxLife;
      if (fx.kind === 'SLASH' && fx.angle !== undefined && fx.radius !== undefined) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(fx.color, t * 0.9);
        ctx.lineWidth = 10 * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * 0.72, fx.angle - 1.0, fx.angle + 1.0);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'NOVA' && fx.radius !== undefined && fx.maxRadius !== undefined) {
        const curR = fx.radius + (fx.maxRadius - fx.radius) * (1 - t);
        ctx.save();
        ctx.strokeStyle = hexToRgba(fx.color, t * 0.95);
        ctx.lineWidth = 4 * t + 1;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = hexToRgba(fx.color, t * 0.2);
        ctx.fill();
        ctx.restore();
      } else if (fx.kind === 'CHAIN' && fx.points && fx.points.length >= 2) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(fx.color, t);
        ctx.lineWidth = 4;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(fx.points[0].x, fx.points[0].y);
        for (let i = 1; i < fx.points.length; i++) {
          const prev = fx.points[i - 1];
          const cur = fx.points[i];
          const midX = (prev.x + cur.x) * 0.5 + (Math.random() - 0.5) * 18;
          const midY = (prev.y + cur.y) * 0.5 + (Math.random() - 0.5) * 18;
          ctx.lineTo(midX, midY);
          ctx.lineTo(cur.x, cur.y);
        }
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'PARTICLE') {
        ctx.fillStyle = hexToRgba(fx.color, t);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, (fx.radius ?? 3) * t, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'TEXT' && fx.text) {
        const age = 1 - t;
        const pop =
          age < 0.18
            ? 1 + Math.sin((age / 0.18) * Math.PI) * (fx.big ? 0.34 : 0.16)
            : 1;
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.scale(pop, pop);
        ctx.globalAlpha = Math.min(1, t * 1.5);
        ctx.font = fx.big
          ? '700 19px "JetBrains Mono", "Noto Sans KR", sans-serif'
          : '600 14px "JetBrains Mono", "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(7, 6, 10, 0.92)';
        ctx.lineWidth = fx.big ? 4 : 3;
        ctx.strokeText(fx.text, 0, 0);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, 0, 0);
        ctx.restore();
      }
    }
  }

  // ==================== INPUT HANDLERS ====================

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat && ['Space', 'KeyF'].includes(e.code)) {
      return;
    }

    if (this.paused || this.ended) return;

    this.keys.add(e.code);

    if (e.code === 'Space') {
      e.preventDefault();
      this.performDodge();
    } else if (e.code === 'KeyQ') {
      this.castSkill('Q');
    } else if (e.code === 'KeyE') {
      this.castSkill('E');
    } else if (e.code === 'KeyR') {
      this.castSkill('R');
    } else if (e.code === 'Digit1') {
      this.triggerFlask(0);
    } else if (e.code === 'Digit2') {
      this.triggerFlask(1);
    } else if (e.code === 'Digit3') {
      this.triggerFlask(2);
    } else if (e.code === 'Digit4') {
      this.triggerFlask(3);
    } else if (e.code === 'KeyF') {
      this.interactOrPickup();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.usingTouchAim = false;
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  };

  private tryInteractAtWorldPoint(wx: number, wy: number): boolean {
    if (
      this.portalActive &&
      Math.hypot(wx - this.portalX, wy - this.portalY) < 62 &&
      Math.hypot(this.px - this.portalX, this.py - this.portalY) < 200
    ) {
      this.completeExplorationStage();
      return true;
    }
    if (
      this.riftEvent &&
      this.riftEvent.state === 'IDLE' &&
      Math.hypot(wx - this.riftEvent.x, wy - this.riftEvent.y) < 54 &&
      Math.hypot(this.px - this.riftEvent.x, this.py - this.riftEvent.y) < 185
    ) {
      this.activateAbyssalRift();
      return true;
    }
    if (
      this.altarEvent &&
      !this.altarEvent.used &&
      Math.hypot(wx - this.altarEvent.x, wy - this.altarEvent.y) < 54 &&
      Math.hypot(this.px - this.altarEvent.x, this.py - this.altarEvent.y) < 185
    ) {
      this.activateBloodAltar();
      return true;
    }
    for (let i = 0; i < this.loots.length; i++) {
      const l = this.loots[i];
      if (Math.abs(wx - l.x) < 72 && Math.abs(wy - (l.y - 16)) < 28) {
        if (Math.hypot(l.x - this.px, l.y - this.py) < 235) {
          this.collectLootAtIndex(i);
          return true;
        }
        this.warn('아이템에 더 가까이 다가가서 획득하세요', 1.4);
        return true;
      }
    }
    return false;
  }

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.paused || this.ended) return;
    const rect = this.canvas.getBoundingClientRect();
    this.usingTouchAim = false;
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;

    if (e.button === 0) {
      const cam = this.getCameraTransform();
      const worldPt = screenToWorldPoint(this.mouseScreenX, this.mouseScreenY, cam);
      if (this.tryInteractAtWorldPoint(worldPt.x, worldPt.y)) {
        return;
      }
      this.mouseDownLeft = true;
      this.castSkill('LMB');
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.castSkill('RMB');
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDownLeft = false;
    if (e.button === 2) this.mouseDownRight = false;
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.paused || this.ended) return;
    if (e.cancelable) e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();

    const cam = this.getCameraTransform();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const sx = t.clientX - rect.left;
      const sy = t.clientY - rect.top;
      const worldPt = screenToWorldPoint(sx, sy, cam);

      if (this.tryInteractAtWorldPoint(worldPt.x, worldPt.y)) {
        continue;
      }

      if (sx < rect.width * 0.48 && this.canvasMoveTouchId === null) {
        this.canvasMoveTouchId = t.identifier;
        this.canvasMoveOriginX = sx;
        this.canvasMoveOriginY = sy;
        this.usingTouchAim = true;
      } else if (this.canvasAttackTouchId === null) {
        this.canvasAttackTouchId = t.identifier;
        this.usingTouchAim = false;
        this.mouseScreenX = sx;
        this.mouseScreenY = sy;
        this.mouseDownLeft = true;
        this.castSkill('LMB');
      }
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.paused || this.ended) return;
    if (e.cancelable) e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const sx = t.clientX - rect.left;
      const sy = t.clientY - rect.top;
      if (t.identifier === this.canvasMoveTouchId) {
        const dx = (sx - this.canvasMoveOriginX) / 42;
        const dy = (sy - this.canvasMoveOriginY) / 42;
        this.setTouchMoveVector(dx, dy);
      } else if (t.identifier === this.canvasAttackTouchId) {
        this.usingTouchAim = false;
        this.mouseScreenX = sx;
        this.mouseScreenY = sy;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.canvasMoveTouchId) {
        this.canvasMoveTouchId = null;
        this.touchMoveX = 0;
        this.touchMoveY = 0;
      } else if (t.identifier === this.canvasAttackTouchId) {
        this.canvasAttackTouchId = null;
        this.mouseDownLeft = false;
        this.usingTouchAim = true;
      }
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.heldSkillLeft = false;
    this.heldSkillRight = false;
    this.canvasMoveTouchId = null;
    this.canvasAttackTouchId = null;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.canvas.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.handleTouchEnd);
    this.canvas.addEventListener('touchcancel', this.handleTouchEnd);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('touchstart', this.handleTouchStart);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    this.canvas.removeEventListener('touchend', this.handleTouchEnd);
    this.canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }
}

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(220, 38, 38, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
