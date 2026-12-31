import {
  ActStageType,
  DerivedStats,
  ElementType,
  RareModifierId,
  WaystoneItem,
} from './types';
import { ALL_RARE_MODIFIER_IDS, STAGE_ORDER } from './data/acts';

export interface NextCampaignDestination {
  actId: number;
  stage: ActStageType;
  isCampaignEnd: boolean;
}

export function getNextCampaignDestination(
  actId: number,
  stage: ActStageType
): NextCampaignDestination {
  const clampedAct = Math.max(1, Math.min(10, Math.round(actId)));
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx >= 0 && idx < STAGE_ORDER.length - 1) {
    return {
      actId: clampedAct,
      stage: STAGE_ORDER[idx + 1],
      isCampaignEnd: false,
    };
  }
  if (clampedAct < 10) {
    return {
      actId: clampedAct + 1,
      stage: 'OUTSKIRTS',
      isCampaignEnd: false,
    };
  }
  return {
    actId: 10,
    stage: 'ACT_BOSS',
    isCampaignEnd: true,
  };
}

export function computeActEnemyBaseStats(
  actId: number,
  stage: ActStageType,
  waystone: WaystoneItem | null = null
): { hp: number; dmg: number; xp: number } {
  const a = waystone ? Math.max(10, 9 + waystone.tier) : Math.max(1, actId);
  const depthMult = stage === 'DEPTHS' || stage === 'ACT_BOSS' ? 1.15 : 1.0;
  const wsHpMult = waystone?.mods.some((m) => m.id === 'enemy_hp') ? 1.45 : 1.0;
  const wsDmgMult = waystone?.mods.some((m) => m.id === 'enemy_damage') ? 1.28 : 1.0;
  const wsXpMult = 1 + (waystone?.xpBonusPct ?? 0) / 100;

  const hp = Math.round((42 + Math.pow(a, 2.26) * 24) * depthMult * wsHpMult);
  const dmg = Math.round((9 + Math.pow(a, 1.75) * 5.6) * depthMult * wsDmgMult);
  const xp = Math.round((22 + Math.pow(a, 1.75) * 14) * depthMult * wsXpMult);
  return { hp, dmg, xp };
}

export function getEligibleRareModifiersForAct(actId: number): RareModifierId[] {
  if (actId <= 1) {
    return ['hasted', 'frost_nova', 'vampiric', 'armored', 'regenerating'];
  }
  if (actId === 2) {
    return [
      'hasted',
      'molten',
      'frost_nova',
      'vampiric',
      'armored',
      'berserk',
      'regenerating',
    ];
  }
  return ALL_RARE_MODIFIER_IDS;
}

export function computePlayerHitDamage(params: {
  stats: Pick<DerivedStats, 'baseDamageMin' | 'baseDamageMax' | 'critChance' | 'critMulti'>;
  skillMult: number;
  weaponBonus?: number;
  extraCritChance?: number;
  perfectDodgeActive?: boolean;
  damageRoll?: number;
  critRollPct?: number;
}): { damage: number; isCrit: boolean } {
  const {
    stats,
    skillMult,
    weaponBonus = 1,
    extraCritChance = 0,
    perfectDodgeActive = false,
    damageRoll = Math.random(),
    critRollPct = Math.random() * 100,
  } = params;

  const clampedRoll = Math.max(0, Math.min(1, damageRoll));
  const base =
    stats.baseDamageMin + clampedRoll * (stats.baseDamageMax - stats.baseDamageMin);
  const perfectBonus = perfectDodgeActive ? 45 : 0;
  const totalCritChance = stats.critChance + extraCritChance + perfectBonus;
  const isCrit = critRollPct < totalCritChance;
  const critFactor = isCrit ? stats.critMulti : 1;
  const damage = Math.max(1, Math.round(base * skillMult * weaponBonus * critFactor));
  return { damage, isCrit };
}

export function computeMitigatedPlayerDamage(params: {
  rawDamage: number;
  element: ElementType;
  stats: Pick<
    DerivedStats,
    | 'armor'
    | 'fireRes'
    | 'coldRes'
    | 'lightningRes'
    | 'chaosRes'
    | 'maxResCap'
    | 'keystones'
    | 'uniqueEffects'
  >;
  currentMana: number;
  graniteArmorBonus?: number;
  graniteResBonus?: number;
  aegisWardActive?: boolean;
}): { finalHpDamage: number; manaAbsorbed: number } {
  const {
    rawDamage,
    element,
    stats,
    currentMana,
    graniteArmorBonus = 0,
    graniteResBonus = 0,
    aegisWardActive = false,
  } = params;

  const safeRaw = Math.max(0, rawDamage);
  const aegisRes = aegisWardActive ? 15 : 0;

  let mitigated = safeRaw;
  if (element === 'PHYSICAL') {
    const totalArmor = Math.max(0, stats.armor + graniteArmorBonus);
    const denom = totalArmor + safeRaw * 6.5 + 45;
    const reduction = denom > 0 ? totalArmor / denom : 0;
    mitigated = safeRaw * (1 - Math.min(0.75, reduction));
  } else {
    const baseRes =
      element === 'FIRE'
        ? stats.fireRes
        : element === 'COLD'
        ? stats.coldRes
        : element === 'LIGHTNING'
        ? stats.lightningRes
        : stats.chaosRes;
    const effRes = Math.max(
      -60,
      Math.min(stats.maxResCap, baseRes + graniteResBonus + aegisRes)
    );
    mitigated = safeRaw * (1 - effRes / 100);
  }

  if (aegisWardActive) {
    mitigated *= 0.68;
  }

  let finalHpDamage = Math.max(1, Math.round(mitigated));
  let manaAbsorbed = 0;

  if (
    stats.uniqueEffects.has('mana_shield') &&
    !stats.keystones.bloodMagic &&
    currentMana > 0
  ) {
    manaAbsorbed = Math.min(currentMana, Math.round(finalHpDamage * 0.18));
    finalHpDamage -= manaAbsorbed;
  }

  return { finalHpDamage, manaAbsorbed };
}
