import {
  SkillDefinition,
  SkillId,
  SkillSlotKey,
  SupportRuneDef,
  SupportRuneId,
  WeaponType,
} from '../types';
import { SKILL_FLAVOR } from './itemFlavors';

export const WEAPON_TYPE_LABELS: Record<WeaponType | 'ANY', string> = {
  SWORD: '대검 / 도끼',
  BOW: '활',
  STAFF: '지팡이',
  DAGGER: '단검',
  ANY: '모든 무기',
};

export const SKILLS: Record<SkillId, SkillDefinition> = {
  heavy_strike: {
    id: 'heavy_strike',
    name: '분쇄 강타',
    category: 'MELEE',
    element: 'PHYSICAL',
    preferredWeapon: 'SWORD',
    manaCost: 0,
    cooldown: 0.42,
    damageMultiplier: 1.28,
    range: 92,
    description: '전방 넓은 부채꼴을 강하게 베어 물리 피해를 주고 소량의 마나를 회복합니다.',
    flavorText: SKILL_FLAVOR.heavy_strike,
    color: '#E5DDD0',
  },
  whirlwind_slash: {
    id: 'whirlwind_slash',
    name: '피의 회전 베기',
    category: 'MELEE',
    element: 'PHYSICAL',
    preferredWeapon: 'SWORD',
    manaCost: 11,
    cooldown: 0.72,
    damageMultiplier: 1.45,
    range: 108,
    description: '주변 360도를 휩쓰는 회전 참격을 날려 포위한 적들을 베어냅니다.',
    flavorText: SKILL_FLAVOR.whirlwind_slash,
    color: '#DC2626',
  },
  sunder_slam: {
    id: 'sunder_slam',
    name: '대지 분쇄',
    category: 'MELEE',
    element: 'FIRE',
    preferredWeapon: 'SWORD',
    manaCost: 18,
    cooldown: 2.8,
    damageMultiplier: 2.35,
    range: 160,
    description: '전방 대지를 내리쳐 화염 균열 충격파를 일으키고 적을 잠시 둔화시킵니다.',
    flavorText: SKILL_FLAVOR.sunder_slam,
    color: '#EF6838',
  },
  twin_shot: {
    id: 'twin_shot',
    name: '연발 사격',
    category: 'PROJECTILE',
    element: 'PHYSICAL',
    preferredWeapon: 'BOW',
    manaCost: 4,
    cooldown: 0.36,
    damageMultiplier: 0.78,
    range: 560,
    description: '조준 방향으로 날카로운 화살 2발을 연속 발사합니다. 카이팅에 최적화되어 있습니다.',
    flavorText: SKILL_FLAVOR.twin_shot,
    color: '#D6CFC4',
  },
  rain_of_arrows: {
    id: 'rain_of_arrows',
    name: '화살 폭우',
    category: 'PROJECTILE',
    element: 'PHYSICAL',
    preferredWeapon: 'BOW',
    manaCost: 22,
    cooldown: 3.4,
    damageMultiplier: 2.25,
    range: 460,
    description: '커서 위치에 넓은 화살 비를 쏟아 광역 피해를 입힙니다.',
    flavorText: SKILL_FLAVOR.rain_of_arrows,
    color: '#C89B3C',
  },
  venom_flurry: {
    id: 'venom_flurry',
    name: '맹독 칼날 난사',
    category: 'PROJECTILE',
    element: 'CHAOS',
    preferredWeapon: 'DAGGER',
    manaCost: 12,
    cooldown: 0.85,
    damageMultiplier: 0.72,
    range: 420,
    description: '부채꼴로 독 단검 5자루를 투척해 다수의 적에게 혼돈 피해를 입힙니다.',
    flavorText: SKILL_FLAVOR.venom_flurry,
    color: '#A855F7',
  },
  fireball: {
    id: 'fireball',
    name: '지옥 화염구',
    category: 'SPELL',
    element: 'FIRE',
    preferredWeapon: 'STAFF',
    manaCost: 14,
    cooldown: 0.78,
    damageMultiplier: 1.75,
    range: 540,
    description: '적중 시 폭발하는 거대한 화염구를 발사해 주변 적에게 광역 화염 피해를 줍니다.',
    flavorText: SKILL_FLAVOR.fireball,
    color: '#F97316',
  },
  arc_lightning: {
    id: 'arc_lightning',
    name: '연쇄 번개',
    category: 'SPELL',
    element: 'LIGHTNING',
    preferredWeapon: 'STAFF',
    manaCost: 15,
    cooldown: 0.95,
    damageMultiplier: 1.55,
    range: 480,
    description: '가장 가까운 적에게 즉발 번개를 내리꽂고 최대 4마리까지 연쇄 전이됩니다.',
    flavorText: SKILL_FLAVOR.arc_lightning,
    color: '#FACC15',
  },
  frost_nova: {
    id: 'frost_nova',
    name: '서리 고리',
    category: 'SPELL',
    element: 'COLD',
    preferredWeapon: 'STAFF',
    manaCost: 20,
    cooldown: 3.6,
    damageMultiplier: 1.85,
    range: 175,
    description: '자신 주변에 빙결 파동을 방출해 냉기 피해를 주고 적의 이동·공격 속도를 크게 낮춥니다.',
    flavorText: SKILL_FLAVOR.frost_nova,
    color: '#58A6FF',
  },
  bone_spear: {
    id: 'bone_spear',
    name: '관통 뼈 창',
    category: 'SPELL',
    element: 'CHAOS',
    preferredWeapon: 'DAGGER',
    manaCost: 16,
    cooldown: 1.15,
    damageMultiplier: 1.95,
    range: 580,
    description: '모든 적을 관통하며 높은 치명타 확률(+18%)을 지닌 뼈 창을 고속으로 쏘아냅니다.',
    flavorText: SKILL_FLAVOR.bone_spear,
    color: '#E2D9F3',
  },
  blood_rage: {
    id: 'blood_rage',
    name: '피의 격노',
    category: 'BUFF',
    element: 'PHYSICAL',
    preferredWeapon: 'ANY',
    manaCost: 18,
    cooldown: 11.0,
    damageMultiplier: 0,
    range: 0,
    description: '6초 동안 공격/시전 속도 +30%, 이동 속도 +15%, 생명력 흡수 +6%를 얻습니다.',
    flavorText: SKILL_FLAVOR.blood_rage,
    color: '#C82333',
  },
  aegis_ward: {
    id: 'aegis_ward',
    name: '강철 수호진',
    category: 'BUFF',
    element: 'PHYSICAL',
    preferredWeapon: 'ANY',
    manaCost: 22,
    cooldown: 13.0,
    damageMultiplier: 0,
    range: 0,
    description: '4.5초 동안 받는 모든 피해를 32% 감소시키고 모든 원소 저항을 +15% 높입니다.',
    flavorText: SKILL_FLAVOR.aegis_ward,
    color: '#C89B3C',
  },
};

export const SUPPORT_RUNES: Record<SupportRuneId, SupportRuneDef> = {
  multi_proj: {
    id: 'multi_proj',
    name: '다중 투사체 각인',
    shortTag: '다중',
    manaMultiplier: 1.25,
    damageMultiplier: 0.86,
    color: '#F59E0B',
    description: '투사체 스킬의 발사 수를 +2발 추가해 부채꼴 탄막으로 전개합니다 (근접 스킬은 범위 +25%).',
  },
  chain_fork: {
    id: 'chain_fork',
    name: '연쇄 반사 각인',
    shortTag: '연쇄',
    manaMultiplier: 1.2,
    damageMultiplier: 0.92,
    color: '#38BDF8',
    description: '투사체와 주문이 적중 시 인접한 적에게 최대 2회 연쇄 전이되며 튕겨 나갑니다.',
  },
  crit_lightning: {
    id: 'crit_lightning',
    name: '치명타 번개 노바 각인',
    shortTag: '뇌전',
    manaMultiplier: 1.25,
    damageMultiplier: 1.0,
    extraCritChance: 8,
    color: '#FACC15',
    description: '연결된 스킬로 치명타 적중 시 대상 주변에 강력한 번개 충격파 노바를 자동 시전합니다.',
  },
  corpse_explode: {
    id: 'corpse_explode',
    name: '시체 연쇄 폭발 각인',
    shortTag: '폭발',
    manaMultiplier: 1.2,
    damageMultiplier: 1.05,
    color: '#EF4444',
    description: '이 스킬로 적을 처치하면 시체가 폭발해 주변 적에게 처치 대상 최대 체력의 22% 화염 피해를 입힙니다.',
  },
  life_leech_rune: {
    id: 'life_leech_rune',
    name: '피의 갈취 각인',
    shortTag: '흡혈',
    manaMultiplier: 1.15,
    damageMultiplier: 0.96,
    extraLeechPct: 6,
    color: '#DC2626',
    description: '연결된 스킬의 적중 피해에 생명력 흡수 +6%를 추가해 난전 생존력을 극대화합니다.',
  },
  swift_cast: {
    id: 'swift_cast',
    name: '신속 시전 각인',
    shortTag: '신속',
    manaMultiplier: 1.12,
    damageMultiplier: 0.96,
    cooldownMultiplier: 0.78,
    color: '#A3E635',
    description: '연결된 스킬의 재사용 대기시간을 22% 단축하고 투사체 속도를 높입니다.',
  },
  concentrated_aoe: {
    id: 'concentrated_aoe',
    name: '집중된 파괴 각인',
    shortTag: '파괴',
    manaMultiplier: 1.3,
    damageMultiplier: 1.36,
    extraCritChance: 6,
    color: '#C084FC',
    description: '스킬 피해량을 +36%, 치명타 확률을 +6% 증폭시킵니다 (마나 소모 +30%).',
  },
  frostbite_rune: {
    id: 'frostbite_rune',
    name: '혹한의 저주 각인',
    shortTag: '혹한',
    manaMultiplier: 1.15,
    damageMultiplier: 1.08,
    color: '#60A5FA',
    description: '적중 시 적을 3.5초간 빙결 둔화시켜 보스와 챔피언의 패턴을 늦춥니다.',
  },
};

export const ALL_SKILLS: SkillDefinition[] = Object.values(SKILLS);
export const ALL_SUPPORT_RUNES: SupportRuneDef[] = Object.values(SUPPORT_RUNES);

export const DEFAULT_SKILL_LOADOUT: Record<SkillSlotKey, SkillId> = {
  LMB: 'heavy_strike',
  RMB: 'fireball',
  Q: 'whirlwind_slash',
  E: 'frost_nova',
  R: 'aegis_ward',
};

export const DEFAULT_SKILL_SUPPORTS: Record<SkillSlotKey, SupportRuneId[]> = {
  LMB: ['life_leech_rune'],
  RMB: ['multi_proj', 'chain_fork'],
  Q: ['crit_lightning'],
  E: ['corpse_explode'],
  R: ['swift_cast'],
};

export const SKILL_SLOT_ORDER: SkillSlotKey[] = ['LMB', 'RMB', 'Q', 'E', 'R'];

export function computeSkillManaAndCd(
  skill: SkillDefinition,
  supports: SupportRuneId[],
  attackSpeed: number
): { manaCost: number; cooldown: number; damageMult: number; extraCrit: number; extraLeech: number } {
  let manaMult = 1;
  let dmgMult = 1;
  let cdMult = 1;
  let extraCrit = 0;
  let extraLeech = 0;

  for (const rId of supports) {
    const r = SUPPORT_RUNES[rId];
    if (!r) continue;
    manaMult *= r.manaMultiplier;
    dmgMult *= r.damageMultiplier;
    if (r.cooldownMultiplier) cdMult *= r.cooldownMultiplier;
    if (r.extraCritChance) extraCrit += r.extraCritChance;
    if (r.extraLeechPct) extraLeech += r.extraLeechPct;
  }

  const manaCost = skill.manaCost > 0 ? Math.round(skill.manaCost * manaMult) : 0;
  const baseCd =
    skill.category === 'BUFF' ? skill.cooldown : Math.max(0.15, skill.cooldown / attackSpeed);
  const cooldown = Number(Math.max(0.14, baseCd * cdMult).toFixed(2));
  return {
    manaCost,
    cooldown,
    damageMult: skill.damageMultiplier * dmgMult,
    extraCrit,
    extraLeech,
  };
}
