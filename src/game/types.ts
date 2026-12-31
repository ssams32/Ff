export type GamePhase =
  | 'TITLE_MENU'
  | 'SAFE_CAMP'
  | 'PLAYING'
  | 'PAUSED'
  | 'DEAD'
  | 'STAGE_VICTORY';

export type ElementType = 'PHYSICAL' | 'FIRE' | 'COLD' | 'LIGHTNING' | 'CHAOS';

export type WeaponType = 'SWORD' | 'BOW' | 'STAFF' | 'DAGGER';

export type EquipSlot =
  | 'weapon'
  | 'helm'
  | 'armor'
  | 'gloves'
  | 'boots'
  | 'ring'
  | 'amulet';

export type ItemRarity = 'NORMAL' | 'MAGIC' | 'RARE' | 'UNIQUE';

export type ActStageType = 'OUTSKIRTS' | 'MID_BOSS' | 'DEPTHS' | 'ACT_BOSS';

export type EnemyTier = 'NORMAL' | 'CHAMPION' | 'RARE' | 'MID_BOSS' | 'ACT_BOSS';

export type SkillSlotKey = 'LMB' | 'RMB' | 'Q' | 'E' | 'R';

export type SkillId =
  | 'heavy_strike'
  | 'whirlwind_slash'
  | 'sunder_slam'
  | 'twin_shot'
  | 'rain_of_arrows'
  | 'venom_flurry'
  | 'fireball'
  | 'arc_lightning'
  | 'frost_nova'
  | 'bone_spear'
  | 'blood_rage'
  | 'aegis_ward';

export type SupportRuneId =
  | 'multi_proj'
  | 'chain_fork'
  | 'crit_lightning'
  | 'corpse_explode'
  | 'life_leech_rune'
  | 'swift_cast'
  | 'concentrated_aoe'
  | 'frostbite_rune';

export interface SupportRuneDef {
  id: SupportRuneId;
  name: string;
  shortTag: string;
  manaMultiplier: number;
  damageMultiplier: number;
  cooldownMultiplier?: number;
  extraCritChance?: number;
  extraLeechPct?: number;
  color: string;
  description: string;
}

export type RareModifierId =
  | 'hasted'
  | 'molten'
  | 'frost_nova'
  | 'storm_caller'
  | 'vampiric'
  | 'armored'
  | 'multi_proj'
  | 'chaos_aura'
  | 'berserk'
  | 'regenerating';

export interface StatBonus {
  maxHp?: number;
  maxHpPct?: number;
  maxMana?: number;
  hpRegen?: number;
  manaRegen?: number;
  physDamage?: number;
  elemDamage?: number;
  damagePct?: number;
  attackSpeedPct?: number;
  critChancePct?: number;
  critMultiPct?: number;
  armor?: number;
  armorPct?: number;
  evasionPct?: number;
  fireRes?: number;
  coldRes?: number;
  lightningRes?: number;
  chaosRes?: number;
  allRes?: number;
  maxResBonus?: number;
  extraProjectiles?: number;
  moveSpeedPct?: number;
  leechPct?: number;
  dodgeCooldownPct?: number;
}

export interface ItemAffix {
  label: string;
  stats: StatBonus;
  tier?: number; // 1 (best) to 5 (lowest)
  minRoll?: number;
  maxRoll?: number;
  crafted?: boolean; // Bench-crafted affix
}

export interface EquipmentItem {
  id: string;
  name: string;
  baseName: string;
  slot: EquipSlot;
  weaponType?: WeaponType;
  rarity: ItemRarity;
  itemLevel: number;
  requiredLevel: number;
  implicit: ItemAffix;
  affixes: ItemAffix[];
  corrupted?: boolean;
  corruptedImplicit?: ItemAffix;
  uniqueEffect?: string;
  uniqueEffectId?:
    | 'ember_nova_on_crit'
    | 'leech_double'
    | 'dodge_reset_on_kill'
    | 'frost_trail'
    | 'execute_low_hp'
    | 'mana_shield';
  flavorText?: string;
}

export type FlaskKind = 'LIFE' | 'MANA' | 'QUICKSILVER' | 'GRANITE';

export interface FlaskItem {
  id: string;
  name: string;
  kind: FlaskKind;
  tier: number;
  maxCharges: number;
  chargesPerUse: number;
  currentCharges: number;
  healAmount?: number;
  manaAmount?: number;
  durationSec?: number;
  moveSpeedBonusPct?: number;
  armorBonus?: number;
  allResBonus?: number;
  description: string;
  flavorText?: string;
}

export interface SkillDefinition {
  id: SkillId;
  name: string;
  category: 'MELEE' | 'PROJECTILE' | 'SPELL' | 'BUFF';
  element: ElementType;
  preferredWeapon: WeaponType | 'ANY';
  manaCost: number;
  cooldown: number;
  damageMultiplier: number;
  range: number;
  description: string;
  flavorText: string;
  color: string;
}

export interface PassiveNode {
  id: string;
  name: string;
  kind: 'START' | 'SMALL' | 'NOTABLE' | 'KEYSTONE';
  branch: 'ORIGIN' | 'STR' | 'DEX' | 'INT';
  x: number;
  y: number;
  neighbors: string[];
  stats: StatBonus;
  description: string;
  keystoneId?: 'blood_magic' | 'iron_reflexes' | 'elemental_overload' | 'berserker_oath';
}

export type BossPatternType =
  | 'SLAM_RING'
  | 'CHARGE_LANE'
  | 'BULLET_SPIRAL'
  | 'CONE_VOLLEY'
  | 'METEOR_RAIN'
  | 'POISON_POOLS'
  | 'NOVA_BURST'
  | 'SUMMON_PACK'
  | 'CROSS_BEAM';

export interface BossDefinition {
  id: string;
  name: string;
  title: string;
  tier: 'MID_BOSS' | 'ACT_BOSS';
  element: ElementType;
  hpMultiplier: number;
  damageMultiplier: number;
  speed: number;
  radius: number;
  color: string;
  accentColor: string;
  patterns: BossPatternType[];
  phase2Patterns?: BossPatternType[];
  quote: string;
}

export interface EnemyArchetype {
  id: string;
  name: string;
  role: 'MELEE' | 'RANGED' | 'CHARGER' | 'BOMBER' | 'CASTER';
  element: ElementType;
  hpScale: number;
  dmgScale: number;
  speed: number;
  radius: number;
  color: string;
}

export interface ActDefinition {
  id: number; // 1 to 10
  name: string;
  englishTitle: string;
  recommendedLevel: number;
  primaryElement: ElementType;
  description: string;
  palette: {
    floor: string;
    floorTile: string;
    wall: string;
    wallHighlight: string;
    ambient: string;
    accent: string;
  };
  enemies: EnemyArchetype[];
  midBoss: BossDefinition;
  actBoss: BossDefinition;
  curseAfterClear?: {
    label: string;
    resPenalty: number;
  };
}

export interface WaystoneMod {
  id: 'extra_proj' | 'enemy_haste' | 'enemy_damage' | 'enemy_hp' | 'uber_boss';
  label: string;
  rarityBonusPct: number;
  xpBonusPct: number;
}

export interface WaystoneItem {
  id: string;
  name: string;
  tier: number; // 1..10
  actId: number; // mutated act theme 1..10
  mods: WaystoneMod[];
  rarityBonusPct: number;
  xpBonusPct: number;
}

export interface CraftingCurrencies {
  transmuteShards: number; // 변성의 파편
  regalShards: number; // 제왕의 파편
  chaosShards: number; // 혼돈의 결정
  bloodRelics: number; // 핏빛 성유물
}

export interface AccountCodex {
  discoveredUniques: string[]; // unique names
  defeatedBosses: string[]; // boss ids
  reliquaryClears: number;
  highestWaystoneTier: number;
}

export interface CampaignProgress {
  highestActUnlocked: number; // 1..10
  clearedStages: string[];
  act5CurseActive: boolean;
  act9CurseActive: boolean;
  reliquaryUnlocked: boolean;
}

export interface PlayerProfile {
  name: string;
  level: number;
  xp: number;
  passivePoints: number;
  unlockedNodes: string[];
  gold: number;
  currencies: CraftingCurrencies;
  /** Legacy compatibility alias kept synced with currencies.chaosShards */
  chaosShards: number;
  equipment: Record<EquipSlot, EquipmentItem | null>;
  inventory: EquipmentItem[];
  waystones: WaystoneItem[];
  flasks: FlaskItem[];
  skillLoadout: Record<SkillSlotKey, SkillId>;
  skillSupports: Record<SkillSlotKey, SupportRuneId[]>;
  currentAct: number;
  currentStage: ActStageType;
  progress: CampaignProgress;
  totalKills: number;
  totalDeaths: number;
  championsSlain: number;
  bossesSlain: number;
}

export interface DerivedStats {
  maxHp: number;
  maxMana: number;
  hpRegen: number;
  manaRegen: number;
  baseDamageMin: number;
  baseDamageMax: number;
  estimatedDps: number;
  attackSpeed: number;
  critChance: number;
  critMulti: number;
  armor: number;
  evasion: number;
  fireRes: number;
  coldRes: number;
  lightningRes: number;
  chaosRes: number;
  maxResCap: number;
  extraProjectiles: number;
  moveSpeed: number;
  leechPct: number;
  dodgeCooldown: number;
  weaponType: WeaponType;
  keystones: {
    bloodMagic: boolean;
    ironReflexes: boolean;
    elementalOverload: boolean;
    berserkerOath: boolean;
  };
  uniqueEffects: Set<NonNullable<EquipmentItem['uniqueEffectId']>>;
  cursePenalty: number;
  legacyDamageBonusPct: number;
  legacyRarityBonusPct: number;
}

export interface GroundLoot {
  id: string;
  x: number;
  y: number;
  item?: EquipmentItem;
  waystone?: WaystoneItem;
  gold?: number;
  currency?: { kind: keyof CraftingCurrencies; amount: number };
  spawnTime: number;
}

export interface HudEnemyBossInfo {
  name: string;
  title: string;
  tier: EnemyTier;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  modifiers: string[];
  element: ElementType;
}

export interface ActiveBuffInfo {
  id: string;
  label: string;
  remaining: number;
  duration: number;
  color: string;
}

export interface MinimapEntity {
  x: number;
  y: number;
  kind: 'PLAYER' | 'NORMAL' | 'CHAMPION' | 'RARE' | 'BOSS' | 'PORTAL' | 'LOOT' | 'RIFT' | 'ALTAR';
}

export interface RiftHudState {
  active: boolean;
  timeRemaining: number;
  kills: number;
  targetKills: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  lowHpPulse: boolean;
  perfectDodgeTimer: number;
  dodgeCooldownRemaining: number;
  dodgeCooldownMax: number;
  isDodging: boolean;
  skillCooldowns: Record<SkillSlotKey, { remaining: number; max: number }>;
  flasks: { currentCharges: number; maxCharges: number; activeRemaining: number }[];
  killsInStage: number;
  quotaInStage: number;
  championsKilledInStage: number;
  portalActive: boolean;
  bossInfo: HudEnemyBossInfo | null;
  activeBuffs: ActiveBuffInfo[];
  minimap: MinimapEntity[];
  nearbyLootCount: number;
  nearbyEventPrompt: string | null;
  riftState: RiftHudState | null;
  statusWarning: string | null;
  combatLog: string[];
}

export interface DeathSummary {
  actId: number;
  stage: ActStageType;
  waystoneName?: string;
  killerName: string;
  killerTier: EnemyTier;
  damageElement: ElementType;
  xpLost: number;
  xpLostPct: number;
}

export interface StageVictorySummary {
  actId: number;
  stage: ActStageType;
  waystoneName?: string;
  waystoneTier?: number;
  bossName?: string;
  xpGained: number;
  goldGained: number;
  nextActUnlocked?: number;
  curseTriggered?: { label: string; resPenalty: number } | null;
  campaignComplete?: boolean;
  reliquaryNewlyUnlocked?: boolean;
}
