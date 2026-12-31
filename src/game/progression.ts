import {
  AccountCodex,
  DerivedStats,
  EquipSlot,
  EquipmentItem,
  PlayerProfile,
  StatBonus,
  WeaponType,
} from './types';
import {
  createFlasksForAct,
  createStarterArmor,
  createStarterWeapon,
  mergeStatBonus,
} from './data/items';
import { STAGE_ORDER } from './data/acts';
import { PASSIVE_NODE_MAP } from './data/passiveTree';
import { DEFAULT_SKILL_LOADOUT, DEFAULT_SKILL_SUPPORTS, SKILLS } from './data/skills';

const STORAGE_KEY = 'ashen_covenant_save_v1';
const CODEX_STORAGE_KEY = 'ashen_covenant_codex_v1';

export function xpRequiredForLevel(level: number): number {
  return Math.round(240 * Math.pow(level, 1.92) + 85 * Math.pow(1.135, level));
}

export function computeAdjustedXp(
  rawXp: number,
  playerLevel: number,
  zoneRecommendedLevel: number
): number {
  const diff = playerLevel - zoneRecommendedLevel;
  if (diff <= 3) return Math.max(1, Math.round(rawXp));
  const penalty = Math.max(0.12, 1 - (diff - 3) * 0.14);
  return Math.max(1, Math.round(rawXp * penalty));
}

export function applyDeathXpPenalty(
  profile: PlayerProfile,
  actId: number,
  isWaystone = false
): {
  updated: PlayerProfile;
  xpLost: number;
  xpLostPct: number;
} {
  const pct = isWaystone || actId >= 6 ? 10 : 5;
  const needed = xpRequiredForLevel(profile.level);
  const targetLoss = Math.round((needed * pct) / 100);
  const actualLoss = Math.min(profile.xp, targetLoss);

  const updated: PlayerProfile = {
    ...profile,
    xp: Math.max(0, profile.xp - actualLoss),
    totalDeaths: profile.totalDeaths + 1,
    flasks: profile.flasks.map((f) => ({ ...f, currentCharges: f.maxCharges })),
  };

  return { updated, xpLost: actualLoss, xpLostPct: pct };
}

export function grantPlayerXp(
  profile: PlayerProfile,
  amount: number
): { updated: PlayerProfile; leveledUp: boolean; newLevel: number } {
  let xp = profile.xp + Math.max(0, Math.round(amount));
  let level = profile.level;
  let passivePoints = profile.passivePoints;
  let leveledUp = false;

  while (level < 100 && xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    passivePoints += 1;
    leveledUp = true;
  }

  return {
    updated: {
      ...profile,
      level,
      xp,
      passivePoints,
    },
    leveledUp,
    newLevel: level,
  };
}

export function createEmptyCodex(): AccountCodex {
  return {
    discoveredUniques: [],
    defeatedBosses: [],
    reliquaryClears: 0,
    highestWaystoneTier: 0,
  };
}

export function loadCodex(): AccountCodex {
  try {
    const raw = localStorage.getItem(CODEX_STORAGE_KEY);
    if (!raw) return createEmptyCodex();
    const parsed = JSON.parse(raw) as Partial<AccountCodex>;
    return {
      discoveredUniques: Array.isArray(parsed.discoveredUniques) ? parsed.discoveredUniques : [],
      defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
      reliquaryClears: typeof parsed.reliquaryClears === 'number' ? parsed.reliquaryClears : 0,
      highestWaystoneTier:
        typeof parsed.highestWaystoneTier === 'number' ? parsed.highestWaystoneTier : 0,
    };
  } catch {
    return createEmptyCodex();
  }
}

export function saveCodex(codex: AccountCodex): void {
  try {
    localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify(codex));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeDerivedStats(
  profile: PlayerProfile,
  codex?: AccountCodex
): DerivedStats {
  const sum: StatBonus = {};
  const uniqueEffects = new Set<NonNullable<EquipmentItem['uniqueEffectId']>>();

  // 1. Equipment + Corrupted Implicits
  (Object.keys(profile.equipment) as EquipSlot[]).forEach((slot) => {
    const item = profile.equipment[slot];
    if (!item) return;
    mergeStatBonus(sum, item.implicit.stats);
    if (item.corruptedImplicit) {
      mergeStatBonus(sum, item.corruptedImplicit.stats);
    }
    item.affixes.forEach((a) => mergeStatBonus(sum, a.stats));
    if (item.uniqueEffectId) {
      uniqueEffects.add(item.uniqueEffectId);
    }
  });

  // 2. Passive Tree
  const keystones = {
    bloodMagic: false,
    ironReflexes: false,
    elementalOverload: false,
    berserkerOath: false,
  };

  profile.unlockedNodes.forEach((nodeId) => {
    const node = PASSIVE_NODE_MAP[nodeId];
    if (!node) return;
    mergeStatBonus(sum, node.stats);
    if (node.keystoneId === 'blood_magic') keystones.bloodMagic = true;
    if (node.keystoneId === 'iron_reflexes') keystones.ironReflexes = true;
    if (node.keystoneId === 'elemental_overload') keystones.elementalOverload = true;
    if (node.keystoneId === 'berserker_oath') keystones.berserkerOath = true;
  });

  // 3. Codex Account Legacy Bonuses
  const legacyDamageBonusPct = codex ? Math.min(20, codex.discoveredUniques.length * 1.5) : 0;
  const legacyRarityBonusPct = codex ? Math.min(40, codex.defeatedBosses.length * 2) : 0;

  // 4. Abyss Curses (Act 5 = -20%, Act 9 = -40% total)
  const cursePenalty = profile.progress.act9CurseActive
    ? 40
    : profile.progress.act5CurseActive
    ? 20
    : 0;

  const baseHp = 108 + (profile.level - 1) * 15 + (sum.maxHp ?? 0);
  const maxHp = Math.max(45, Math.round(baseHp * (1 + (sum.maxHpPct ?? 0) / 100)));

  const maxMana = keystones.bloodMagic
    ? 0
    : Math.max(30, Math.round(58 + (profile.level - 1) * 5 + (sum.maxMana ?? 0)));

  const hpRegen = Number((2.0 + (sum.hpRegen ?? 0)).toFixed(1));
  const manaRegen = Number((6.0 + (sum.manaRegen ?? 0)).toFixed(1));

  const flatDamage = 8 + (profile.level - 1) * 1.4 + (sum.physDamage ?? 0) + (sum.elemDamage ?? 0);
  const dmgMult = 1 + ((sum.damagePct ?? 0) + legacyDamageBonusPct) / 100;
  const baseDamageMin = Math.max(4, Math.round(flatDamage * dmgMult * 0.86));
  const baseDamageMax = Math.max(6, Math.round(flatDamage * dmgMult * 1.16));

  const attackSpeed = Number(
    Math.min(2.8, Math.max(0.65, 1 + (sum.attackSpeedPct ?? 0) / 100)).toFixed(2)
  );

  const critChance = Math.min(88, Math.max(5, Math.round(6 + (sum.critChancePct ?? 0))));
  const critMulti = keystones.elementalOverload
    ? 1.35
    : Number((1.5 + (sum.critMultiPct ?? 0) / 100).toFixed(2));

  const avgHit = (baseDamageMin + baseDamageMax) * 0.5;
  const critFactor = 1 + (critChance / 100) * (critMulti - 1);
  const estimatedDps = Math.round(avgHit * critFactor * attackSpeed * 2.1);

  const rawEvasion = Math.min(68, Math.max(0, Math.round(5 + (sum.evasionPct ?? 0))));
  let armorBase = 15 + (sum.armor ?? 0);
  if (keystones.ironReflexes) {
    armorBase += rawEvasion * 7.5;
  }
  const armor = Math.round(armorBase * (1 + (sum.armorPct ?? 0) / 100));
  const evasion = keystones.ironReflexes ? 0 : rawEvasion;

  const maxResCap = Math.min(85, 75 + (sum.maxResBonus ?? 0));
  const allRes = sum.allRes ?? 0;
  const clampRes = (v: number) => Math.max(-60, Math.min(maxResCap, Math.round(v)));

  const fireRes = clampRes(allRes + (sum.fireRes ?? 0) - cursePenalty);
  const coldRes = clampRes(allRes + (sum.coldRes ?? 0) - cursePenalty);
  const lightningRes = clampRes(allRes + (sum.lightningRes ?? 0) - cursePenalty);
  const chaosRes = clampRes((sum.chaosRes ?? 0) - Math.round(cursePenalty * 0.75));

  const moveSpeed = Math.round(215 * (1 + Math.min(70, sum.moveSpeedPct ?? 0) / 100));

  let leechPct = sum.leechPct ?? 0;
  if (uniqueEffects.has('leech_double')) {
    leechPct *= 2;
  }

  const dodgeCooldown = Number(
    Math.max(0.5, 1.35 * (1 - Math.min(55, sum.dodgeCooldownPct ?? 0) / 100)).toFixed(2)
  );

  const weaponType: WeaponType = profile.equipment.weapon?.weaponType ?? 'SWORD';
  const extraProjectiles = sum.extraProjectiles ?? 0;

  return {
    maxHp,
    maxMana,
    hpRegen,
    manaRegen,
    baseDamageMin,
    baseDamageMax,
    estimatedDps,
    attackSpeed,
    critChance,
    critMulti,
    armor,
    evasion,
    fireRes,
    coldRes,
    lightningRes,
    chaosRes,
    maxResCap,
    extraProjectiles,
    moveSpeed,
    leechPct: Number(leechPct.toFixed(1)),
    dodgeCooldown,
    weaponType,
    keystones,
    uniqueEffects,
    cursePenalty,
    legacyDamageBonusPct,
    legacyRarityBonusPct,
  };
}

/**
 * Computes live stat deltas (DPS %, HP, Armor, 4 Resistances) if `candidate` were equipped.
 */
export function simulateEquipDelta(
  profile: PlayerProfile,
  candidate: EquipmentItem,
  codex?: AccountCodex
): {
  dpsPctDelta: number;
  hpDelta: number;
  armorDelta: number;
  fireResDelta: number;
  coldResDelta: number;
  lightningResDelta: number;
  chaosResDelta: number;
  nextFireRes: number;
  nextColdRes: number;
  nextLightningRes: number;
  nextChaosRes: number;
  maxResCap: number;
} {
  const cur = computeDerivedStats(profile, codex);
  const simulated: PlayerProfile = {
    ...profile,
    equipment: { ...profile.equipment, [candidate.slot]: candidate },
  };
  const next = computeDerivedStats(simulated, codex);
  const dpsPctDelta =
    cur.estimatedDps > 0
      ? Number((((next.estimatedDps - cur.estimatedDps) / cur.estimatedDps) * 100).toFixed(1))
      : 0;
  return {
    dpsPctDelta,
    hpDelta: next.maxHp - cur.maxHp,
    armorDelta: next.armor - cur.armor,
    fireResDelta: next.fireRes - cur.fireRes,
    coldResDelta: next.coldRes - cur.coldRes,
    lightningResDelta: next.lightningRes - cur.lightningRes,
    chaosResDelta: next.chaosRes - cur.chaosRes,
    nextFireRes: next.fireRes,
    nextColdRes: next.coldRes,
    nextLightningRes: next.lightningRes,
    nextChaosRes: next.chaosRes,
    maxResCap: next.maxResCap,
  };
}

export function createStarterProfile(): PlayerProfile {
  return {
    name: '잿빛 추방자',
    level: 1,
    xp: 0,
    passivePoints: 1,
    unlockedNodes: ['origin'],
    gold: 80,
    currencies: {
      transmuteShards: 3,
      regalShards: 1,
      chaosShards: 2,
      bloodRelics: 1,
    },
    chaosShards: 2,
    equipment: {
      weapon: createStarterWeapon('SWORD'),
      helm: null,
      armor: createStarterArmor(),
      gloves: null,
      boots: null,
      ring: null,
      amulet: null,
    },
    inventory: [
      createStarterWeapon('BOW'),
      createStarterWeapon('STAFF'),
      createStarterWeapon('DAGGER'),
    ],
    waystones: [],
    flasks: createFlasksForAct(1),
    skillLoadout: { ...DEFAULT_SKILL_LOADOUT },
    skillSupports: {
      LMB: [...DEFAULT_SKILL_SUPPORTS.LMB],
      RMB: [...DEFAULT_SKILL_SUPPORTS.RMB],
      Q: [...DEFAULT_SKILL_SUPPORTS.Q],
      E: [...DEFAULT_SKILL_SUPPORTS.E],
      R: [...DEFAULT_SKILL_SUPPORTS.R],
    },
    currentAct: 1,
    currentStage: 'OUTSKIRTS',
    progress: {
      highestActUnlocked: 1,
      clearedStages: [],
      act5CurseActive: false,
      act9CurseActive: false,
      reliquaryUnlocked: false,
    },
    totalKills: 0,
    totalDeaths: 0,
    championsSlain: 0,
    bossesSlain: 0,
  };
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadProfile(): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (
      !parsed ||
      typeof parsed.level !== 'number' ||
      !Number.isFinite(parsed.level) ||
      !parsed.equipment ||
      !parsed.progress
    ) {
      return null;
    }
    const starter = createStarterProfile();
    const chaos = parsed.currencies?.chaosShards ?? parsed.chaosShards ?? 2;
    const rawNodes = Array.isArray(parsed.unlockedNodes)
      ? parsed.unlockedNodes.filter((id): id is string => typeof id === 'string' && Boolean(PASSIVE_NODE_MAP[id]))
      : [];
    const unlockedNodes = rawNodes.includes('origin') ? rawNodes : ['origin', ...rawNodes];

    const clampedAct =
      typeof parsed.currentAct === 'number' && Number.isFinite(parsed.currentAct)
        ? Math.max(1, Math.min(10, Math.round(parsed.currentAct)))
        : 1;
    const validStage =
      parsed.currentStage && STAGE_ORDER.includes(parsed.currentStage)
        ? parsed.currentStage
        : 'OUTSKIRTS';
    const highestAct =
      typeof parsed.progress.highestActUnlocked === 'number' &&
      Number.isFinite(parsed.progress.highestActUnlocked)
        ? Math.max(1, Math.min(10, Math.round(parsed.progress.highestActUnlocked)))
        : 1;

    const validFlasks =
      Array.isArray(parsed.flasks) && parsed.flasks.length === 4
        ? parsed.flasks
        : createFlasksForAct(Math.max(1, Math.min(10, highestAct)));

    const sanitizeSkill = (slot: keyof typeof DEFAULT_SKILL_LOADOUT) => {
      const candidate = parsed.skillLoadout?.[slot];
      return candidate && SKILLS[candidate] ? candidate : DEFAULT_SKILL_LOADOUT[slot];
    };

    return {
      ...starter,
      ...parsed,
      level: Math.max(1, Math.min(100, Math.round(parsed.level))),
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.round(parsed.xp)) : 0,
      passivePoints:
        typeof parsed.passivePoints === 'number' && Number.isFinite(parsed.passivePoints)
          ? Math.max(0, Math.round(parsed.passivePoints))
          : starter.passivePoints,
      unlockedNodes,
      gold:
        typeof parsed.gold === 'number' && Number.isFinite(parsed.gold)
          ? Math.max(0, Math.round(parsed.gold))
          : starter.gold,
      currencies: {
        transmuteShards: parsed.currencies?.transmuteShards ?? 3,
        regalShards: parsed.currencies?.regalShards ?? 1,
        chaosShards: chaos,
        bloodRelics: parsed.currencies?.bloodRelics ?? 1,
      },
      chaosShards: chaos,
      equipment: {
        weapon: parsed.equipment.weapon ?? null,
        helm: parsed.equipment.helm ?? null,
        armor: parsed.equipment.armor ?? null,
        gloves: parsed.equipment.gloves ?? null,
        boots: parsed.equipment.boots ?? null,
        ring: parsed.equipment.ring ?? null,
        amulet: parsed.equipment.amulet ?? null,
      },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory.slice(0, 28) : [],
      waystones: Array.isArray(parsed.waystones) ? parsed.waystones : [],
      flasks: validFlasks,
      skillLoadout: {
        LMB: sanitizeSkill('LMB'),
        RMB: sanitizeSkill('RMB'),
        Q: sanitizeSkill('Q'),
        E: sanitizeSkill('E'),
        R: sanitizeSkill('R'),
      },
      skillSupports: {
        LMB: Array.isArray(parsed.skillSupports?.LMB) ? parsed.skillSupports.LMB : [...DEFAULT_SKILL_SUPPORTS.LMB],
        RMB: Array.isArray(parsed.skillSupports?.RMB) ? parsed.skillSupports.RMB : [...DEFAULT_SKILL_SUPPORTS.RMB],
        Q: Array.isArray(parsed.skillSupports?.Q) ? parsed.skillSupports.Q : [...DEFAULT_SKILL_SUPPORTS.Q],
        E: Array.isArray(parsed.skillSupports?.E) ? parsed.skillSupports.E : [...DEFAULT_SKILL_SUPPORTS.E],
        R: Array.isArray(parsed.skillSupports?.R) ? parsed.skillSupports.R : [...DEFAULT_SKILL_SUPPORTS.R],
      },
      currentAct: Math.min(clampedAct, highestAct),
      currentStage: validStage,
      progress: {
        ...starter.progress,
        ...parsed.progress,
        highestActUnlocked: highestAct,
        clearedStages: Array.isArray(parsed.progress.clearedStages) ? parsed.progress.clearedStages : [],
        reliquaryUnlocked:
          parsed.progress.reliquaryUnlocked ??
          (parsed.progress.clearedStages?.includes('10:ACT_BOSS') || false),
      },
    };
  } catch {
    return null;
  }
}

export function clearSavedProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
