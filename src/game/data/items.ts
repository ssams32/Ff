import {
  CraftingCurrencies,
  EnemyTier,
  EquipSlot,
  EquipmentItem,
  FlaskItem,
  ItemAffix,
  ItemRarity,
  StatBonus,
  WaystoneItem,
  WaystoneMod,
  WeaponType,
} from '../types';
import {
  BASE_EQUIPMENT_FLAVOR,
  BOSS_ITEMS,
  CURRENCY_FLAVOR,
  FLASK_FLAVOR,
  MID_BOSS_RELICS,
} from './itemFlavors';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: '무기',
  helm: '투구',
  armor: '갑옷',
  gloves: '장갑',
  boots: '장화',
  ring: '반지',
  amulet: '목걸이',
};

export const RARITY_META: Record<
  ItemRarity,
  { label: string; color: string; border: string; bg: string }
> = {
  NORMAL: {
    label: '일반',
    color: '#D6CFC4',
    border: '#524B5B',
    bg: 'rgba(28, 24, 34, 0.92)',
  },
  MAGIC: {
    label: '마법',
    color: '#60A5FA',
    border: '#2563EB',
    bg: 'rgba(18, 26, 46, 0.92)',
  },
  RARE: {
    label: '희귀',
    color: '#FACC15',
    border: '#CA8A04',
    bg: 'rgba(38, 30, 14, 0.92)',
  },
  UNIQUE: {
    label: '유니크',
    color: '#F97316',
    border: '#C2410C',
    bg: 'rgba(46, 20, 12, 0.94)',
  },
};

export const CURRENCY_META: Record<
  keyof CraftingCurrencies,
  { name: string; color: string; desc: string; flavorText: string }
> = {
  transmuteShards: {
    name: '변성의 파편',
    color: '#60A5FA',
    desc: '일반 장비를 마법 등급으로 승급하거나 마법 옵션을 재굴림',
    flavorText: CURRENCY_FLAVOR.transmuteShards,
  },
  regalShards: {
    name: '제왕의 파편',
    color: '#EAB308',
    desc: '마법 장비를 희귀 등급으로 승급 (신규 고급 접사 2~3개 추가)',
    flavorText: CURRENCY_FLAVOR.regalShards,
  },
  chaosShards: {
    name: '혼돈의 결정',
    color: '#C084FC',
    desc: '희귀 장비 옵션 전체 재굴림 또는 작업대 저항/생명력 확정 각인',
    flavorText: CURRENCY_FLAVOR.chaosShards,
  },
  bloodRelics: {
    name: '핏빛 성유물',
    color: '#EF4444',
    desc: '피의 제단 타락 크래프팅: 초월 고정 옵션 부여 또는 무작위 변질 (수정 불가)',
    flavorText: CURRENCY_FLAVOR.bloodRelics,
  },
};

export type BenchCraftOptionId = 'fire_res' | 'cold_res' | 'lightning_res' | 'chaos_res' | 'max_hp';

export const BENCH_CRAFT_OPTIONS: {
  id: BenchCraftOptionId;
  label: string;
  affix: ItemAffix;
}[] = [
  {
    id: 'fire_res',
    label: '화염 저항 +24% 각인',
    affix: {
      label: '[각인] 화염 저항 +24%',
      stats: { fireRes: 24 },
      tier: 2,
      minRoll: 24,
      maxRoll: 24,
      crafted: true,
    },
  },
  {
    id: 'cold_res',
    label: '냉기 저항 +24% 각인',
    affix: {
      label: '[각인] 냉기 저항 +24%',
      stats: { coldRes: 24 },
      tier: 2,
      minRoll: 24,
      maxRoll: 24,
      crafted: true,
    },
  },
  {
    id: 'lightning_res',
    label: '번개 저항 +24% 각인',
    affix: {
      label: '[각인] 번개 저항 +24%',
      stats: { lightningRes: 24 },
      tier: 2,
      minRoll: 24,
      maxRoll: 24,
      crafted: true,
    },
  },
  {
    id: 'chaos_res',
    label: '혼돈 저항 +20% 각인',
    affix: {
      label: '[각인] 혼돈 저항 +20%',
      stats: { chaosRes: 20 },
      tier: 2,
      minRoll: 20,
      maxRoll: 20,
      crafted: true,
    },
  },
  {
    id: 'max_hp',
    label: '최대 생명력 +65 각인',
    affix: {
      label: '[각인] 최대 생명력 +65',
      stats: { maxHp: 65 },
      tier: 2,
      minRoll: 65,
      maxRoll: 65,
      crafted: true,
    },
  },
];

interface BaseTemplate {
  slot: EquipSlot;
  weaponType?: WeaponType;
  names: string[];
  implicitFn: (ilvl: number) => ItemAffix;
}

const BASE_TEMPLATES: BaseTemplate[] = [
  {
    slot: 'weapon',
    weaponType: 'SWORD',
    names: ['녹슨 양손검', '강철 대검', '처형자의 도끼', '흑요석 클레이모어', '심연의 대검'],
    implicitFn: (ilvl) => {
      const dmg = Math.round(11 + ilvl * 2.35);
      return { label: `기본 물리 공격력 +${dmg}`, stats: { physDamage: dmg } };
    },
  },
  {
    slot: 'weapon',
    weaponType: 'BOW',
    names: ['사냥꾼의 단궁', '곡궁', '강화 장궁', '뼈조각 합성궁', '공허의 대궁'],
    implicitFn: (ilvl) => {
      const dmg = Math.round(9 + ilvl * 2.05);
      return {
        label: `기본 물리 공격력 +${dmg}, 치명타 +4%`,
        stats: { physDamage: dmg, critChancePct: 4 },
      };
    },
  },
  {
    slot: 'weapon',
    weaponType: 'STAFF',
    names: ['마른 참나무 지팡이', '잿빛 룬 지팡이', '성당 마법봉', '용암핵 지팡이', '영겁의 홀'],
    implicitFn: (ilvl) => {
      const dmg = Math.round(10 + ilvl * 2.25);
      return {
        label: `기본 원소/주문 피해 +${dmg}, 마나 재생 +2`,
        stats: { elemDamage: dmg, manaRegen: 2 },
      };
    },
  },
  {
    slot: 'weapon',
    weaponType: 'DAGGER',
    names: ['무딘 단검', '그림자 비수', '독니 크리스', '서리 송곳니', '심연의 절단기'],
    implicitFn: (ilvl) => {
      const dmg = Math.round(8 + ilvl * 1.95);
      return {
        label: `기본 물리 공격력 +${dmg}, 치명타 +7%, 공속 +8%`,
        stats: { physDamage: dmg, critChancePct: 7, attackSpeedPct: 8 },
      };
    },
  },
  {
    slot: 'helm',
    names: ['가죽 두건', '철제 투구', '심문관의 면갑', '흑철 왕관', '심연의 면류관'],
    implicitFn: (ilvl) => {
      const armor = Math.round(14 + ilvl * 3.1);
      return { label: `기본 방어도 +${armor}`, stats: { armor } };
    },
  },
  {
    slot: 'armor',
    names: ['누더기 외투', '사슬 갑옷', '성전사 판금', '흑요석 흉갑', '불멸의 성약 갑옷'],
    implicitFn: (ilvl) => {
      const armor = Math.round(28 + ilvl * 5.4);
      const hp = Math.round(15 + ilvl * 2.1);
      return {
        label: `기본 방어도 +${armor}, 생명력 +${hp}`,
        stats: { armor, maxHp: hp },
      };
    },
  },
  {
    slot: 'gloves',
    names: ['천 장갑', '징 박힌 장갑', '철갑 건틀릿', '용광로 장갑', '공허의 손아귀'],
    implicitFn: (ilvl) => {
      const armor = Math.round(10 + ilvl * 2.2);
      return { label: `기본 방어도 +${armor}`, stats: { armor } };
    },
  },
  {
    slot: 'boots',
    names: ['낡은 장화', '추적자 부츠', '강철 경갑', '질풍의 각반', '시공의 장화'],
    implicitFn: (ilvl) => {
      const ms = Math.min(22, 6 + Math.floor(ilvl / 5));
      return { label: `기본 이동 속도 +${ms}%`, stats: { moveSpeedPct: ms } };
    },
  },
  {
    slot: 'ring',
    names: ['구리 반지', '루비 반지', '사파이어 반지', '자수정 반지', '성약의 인장'],
    implicitFn: (ilvl) => {
      const res = Math.min(22, 8 + Math.floor(ilvl / 4));
      return { label: `기본 모든 원소 저항 +${res}%`, stats: { allRes: res } };
    },
  },
  {
    slot: 'amulet',
    names: ['뼈 목걸이', '호박 부적', '성유물 펜던트', '마노 목걸이', '심연의 심장석'],
    implicitFn: (ilvl) => {
      const hp = Math.round(18 + ilvl * 2.4);
      return { label: `기본 최대 생명력 +${hp}`, stats: { maxHp: hp } };
    },
  },
];

const RARE_PREFIXES = [
  '파멸의',
  '피투성이',
  '서리 낀',
  '잿빛',
  '불굴의',
  '공허의',
  '심판의',
  '악몽의',
  '고대',
  '타락한',
  '칠흑의',
  '폭풍의',
];

const RARE_SUFFIXES = [
  '서약',
  '송곳니',
  '방벽',
  '속삭임',
  '파쇄자',
  '왕관',
  '장막',
  '징표',
  '갈망',
  '비명',
  '수호자',
  '유산',
];

interface AffixGenerator {
  slots: EquipSlot[];
  make: (ilvl: number, forcedTier?: number) => ItemAffix;
}

/**
 * Generates an integer roll within tier brackets (T1 highest -> T5 lowest)
 * and records tier + [min, max] for Alt-key hardcore inspection.
 */
function rollTieredValue(
  baseMin: number,
  baseMax: number,
  tier: number
): { val: number; min: number; max: number } {
  // Tier 1 = 84%..100%, Tier 2 = 68%..84%, Tier 3 = 52%..68%, Tier 4 = 36%..52%, Tier 5 = 22%..36%
  const t = Math.max(1, Math.min(5, tier));
  const hiFrac = 1 - (t - 1) * 0.16;
  const loFrac = Math.max(0.2, hiFrac - 0.16);
  const span = Math.max(1, baseMax - baseMin);
  const min = Math.max(1, Math.round(baseMin + span * loFrac));
  const max = Math.max(min, Math.round(baseMin + span * hiFrac));
  const val = min + Math.floor(Math.random() * (max - min + 1));
  return { val, min, max };
}

function pickRandomTier(nearMissSlotIndex?: number, totalCount?: number): number {
  // Behavioral Psychology Near-Miss Weighting:
  // On 4+ affix rares, slots 0-2 have elevated T1/T2 chance while the final slot often rolls T4/T5,
  // creating exciting "3x T1 + 1 imperfect" items that invite Chaos/Bench/Corruption crafting!
  if (nearMissSlotIndex !== undefined && totalCount !== undefined && totalCount >= 3) {
    if (nearMissSlotIndex < totalCount - 1) {
      const r = Math.random();
      return r < 0.34 ? 1 : r < 0.72 ? 2 : 3;
    }
    const r = Math.random();
    return r < 0.12 ? 1 : r < 0.3 ? 2 : r < 0.65 ? 4 : 5;
  }
  const r = Math.random();
  return r < 0.16 ? 1 : r < 0.38 ? 2 : r < 0.66 ? 3 : r < 0.86 ? 4 : 5;
}

const AFFIX_POOL: AffixGenerator[] = [
  {
    slots: ['helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(10, Math.round(28 + ilvl * 3.1), tier);
      return { label: `최대 생명력 +${val}`, stats: { maxHp: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['armor', 'amulet', 'helm'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(3, Math.min(20, Math.round(8 + ilvl * 0.25)), tier);
      return { label: `최대 생명력 +${val}%`, stats: { maxHpPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'ring', 'amulet', 'weapon'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(10, Math.round(24 + ilvl * 1.7), tier);
      return { label: `최대 마나 +${val}`, stats: { maxMana: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'gloves', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(4, Math.round(10 + ilvl * 1.45), tier);
      return { label: `물리 공격력 +${val}`, stats: { physDamage: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'ring', 'amulet', 'gloves'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(5, Math.round(12 + ilvl * 1.55), tier);
      return { label: `원소/혼돈 피해 +${val}`, stats: { elemDamage: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'amulet', 'ring'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(6, Math.min(48, Math.round(16 + ilvl * 0.65)), tier);
      return { label: `모든 피해 +${val}%`, stats: { damagePct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'gloves', 'ring'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(4, Math.min(25, Math.round(10 + ilvl * 0.3)), tier);
      return { label: `공격/시전 속도 +${val}%`, stats: { attackSpeedPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'gloves', 'amulet', 'helm'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(3, Math.min(20, Math.round(8 + ilvl * 0.24)), tier);
      return { label: `치명타 확률 +${val}%`, stats: { critChancePct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'amulet', 'gloves'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(10, Math.min(58, Math.round(20 + ilvl * 0.72)), tier);
      return { label: `치명타 피해 배율 +${val}%`, stats: { critMultiPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'gloves', 'boots'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(14, Math.round(35 + ilvl * 4.5), tier);
      return { label: `방어도 +${val}`, stats: { armor: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'gloves', 'boots'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(3, Math.min(18, Math.round(8 + ilvl * 0.2)), tier);
      return { label: `회피율 +${val}%`, stats: { evasionPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(9, Math.min(45, Math.round(20 + ilvl * 0.5)), tier);
      return { label: `화염 저항 +${val}%`, stats: { fireRes: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(9, Math.min(45, Math.round(20 + ilvl * 0.5)), tier);
      return { label: `냉기 저항 +${val}%`, stats: { coldRes: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(9, Math.min(45, Math.round(20 + ilvl * 0.5)), tier);
      return { label: `번개 저항 +${val}%`, stats: { lightningRes: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['helm', 'armor', 'ring', 'amulet', 'boots'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(7, Math.min(36, Math.round(16 + ilvl * 0.42)), tier);
      return { label: `혼돈 저항 +${val}%`, stats: { chaosRes: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['ring', 'amulet', 'armor'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(5, Math.min(22, Math.round(10 + ilvl * 0.26)), tier);
      return { label: `모든 원소 저항 +${val}%`, stats: { allRes: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['boots', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(5, Math.min(24, Math.round(11 + ilvl * 0.24)), tier);
      return { label: `이동 속도 +${val}%`, stats: { moveSpeedPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['weapon', 'ring', 'gloves'],
    make: (_ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(1, 5, tier);
      return { label: `생명력 흡수 +${val}%`, stats: { leechPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['boots', 'ring', 'helm'],
    make: (_ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(4, 16, tier);
      return { label: `회피 쿨타임 ${val}% 단축`, stats: { dodgeCooldownPct: val }, tier, minRoll: min, maxRoll: max };
    },
  },
  {
    slots: ['armor', 'helm', 'ring', 'amulet'],
    make: (ilvl, ft) => {
      const tier = ft ?? pickRandomTier();
      const { val, min, max } = rollTieredValue(2, Math.round(6 + ilvl * 0.22), tier);
      return { label: `초당 생명력 재생 +${val}`, stats: { hpRegen: val }, tier, minRoll: min, maxRoll: max };
    },
  },
];

export interface UniqueBlueprint {
  name: string;
  baseName: string;
  slot: EquipSlot;
  weaponType?: WeaponType;
  minAct: number;
  bossActId?: number;
  bossSourceTier?: 'ACT_BOSS' | 'MID_BOSS';
  implicit: (ilvl: number) => ItemAffix;
  affixes: (ilvl: number) => ItemAffix[];
  uniqueEffect: string;
  uniqueEffectId: EquipmentItem['uniqueEffectId'];
  flavorText: string;
}

const CORE_UNIQUE_BLUEPRINTS: UniqueBlueprint[] = [
  {
    name: '잿불의 심판자',
    baseName: '흑요석 클레이모어',
    slot: 'weapon',
    weaponType: 'SWORD',
    minAct: 1,
    implicit: (ilvl) => ({
      label: `기본 물리 공격력 +${Math.round(16 + ilvl * 2.7)}`,
      stats: { physDamage: Math.round(16 + ilvl * 2.7) },
    }),
    affixes: (ilvl) => [
      { label: `원소/혼돈 피해 +${Math.round(12 + ilvl * 1.4)}`, stats: { elemDamage: Math.round(12 + ilvl * 1.4) }, tier: 1 },
      { label: '치명타 확률 +12%', stats: { critChancePct: 12 }, tier: 1 },
      { label: '화염 저항 +25%', stats: { fireRes: 25 }, tier: 2 },
    ],
    uniqueEffect: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
    uniqueEffectId: 'ember_nova_on_crit',
    flavorText: '“성약이 불타던 밤, 가장 먼저 달궈진 검.”',
  },
  {
    name: '피의 갈망자',
    baseName: '독니 크리스',
    slot: 'weapon',
    weaponType: 'DAGGER',
    minAct: 1,
    implicit: (ilvl) => ({
      label: `기본 물리 공격력 +${Math.round(12 + ilvl * 2.3)}, 치명타 +10%`,
      stats: { physDamage: Math.round(12 + ilvl * 2.3), critChancePct: 10 },
    }),
    affixes: () => [
      { label: '공격/시전 속도 +18%', stats: { attackSpeedPct: 18 }, tier: 1 },
      { label: '생명력 흡수 +5%', stats: { leechPct: 5 }, tier: 1 },
      { label: '혼돈 저항 +22%', stats: { chaosRes: 22 }, tier: 2 },
    ],
    uniqueEffect: '생명력 흡수 효율이 2배로 증가합니다.',
    uniqueEffectId: 'leech_double',
    flavorText: '“피를 흘리게 하라. 그것이 네가 숨 쉬는 이유다.”',
  },
  {
    name: '영원한 겨울의 홀',
    baseName: '영겁의 홀',
    slot: 'weapon',
    weaponType: 'STAFF',
    minAct: 2,
    implicit: (ilvl) => ({
      label: `기본 원소/주문 피해 +${Math.round(15 + ilvl * 2.65)}`,
      stats: { elemDamage: Math.round(15 + ilvl * 2.65) },
    }),
    affixes: (ilvl) => [
      { label: `최대 마나 +${Math.round(35 + ilvl * 1.5)}`, stats: { maxMana: Math.round(35 + ilvl * 1.5) }, tier: 1 },
      { label: '모든 피해 +24%', stats: { damagePct: 24 }, tier: 1 },
      { label: '냉기 저항 +30%', stats: { coldRes: 30 }, tier: 1 },
    ],
    uniqueEffect: '회피 구르기 사용 시 지나간 자리에 적을 둔화시키는 서리 폭발을 남깁니다.',
    uniqueEffectId: 'frost_trail',
    flavorText: '“발드릭의 왕관이 깨지기 전 깎아낸 서리 심장.”',
  },
  {
    name: '사신의 현',
    baseName: '뼈조각 합성궁',
    slot: 'weapon',
    weaponType: 'BOW',
    minAct: 2,
    implicit: (ilvl) => ({
      label: `기본 물리 공격력 +${Math.round(14 + ilvl * 2.45)}, 치명타 +8%`,
      stats: { physDamage: Math.round(14 + ilvl * 2.45), critChancePct: 8 },
    }),
    affixes: () => [
      { label: '공격/시전 속도 +16%', stats: { attackSpeedPct: 16 }, tier: 1 },
      { label: '치명타 피해 배율 +40%', stats: { critMultiPct: 40 }, tier: 1 },
      { label: '이동 속도 +10%', stats: { moveSpeedPct: 10 }, tier: 2 },
    ],
    uniqueEffect: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다(보스 포함).',
    uniqueEffectId: 'execute_low_hp',
    flavorText: '“시위가 울릴 때, 살아남을 심장은 없다.”',
  },
  {
    name: '그림자 추적자의 장화',
    baseName: '시공의 장화',
    slot: 'boots',
    minAct: 1,
    implicit: () => ({ label: '기본 이동 속도 +20%', stats: { moveSpeedPct: 20 } }),
    affixes: () => [
      { label: '회피율 +14%', stats: { evasionPct: 14 }, tier: 1 },
      { label: '회피 쿨타임 22% 단축', stats: { dodgeCooldownPct: 22 }, tier: 1 },
      { label: '번개 저항 +24%', stats: { lightningRes: 24 }, tier: 2 },
    ],
    uniqueEffect: '챔피언 또는 희귀 몬스터 처치 시 회피 구르기 쿨타임이 즉시 초기화됩니다.',
    uniqueEffectId: 'dodge_reset_on_kill',
    flavorText: '“칼날이 닿기 전에 이미 그림자만 남아 있었다.”',
  },
  {
    name: '성약의 검은 흉갑',
    baseName: '불멸의 성약 갑옷',
    slot: 'armor',
    minAct: 3,
    implicit: (ilvl) => ({
      label: `기본 방어도 +${Math.round(50 + ilvl * 6.5)}, 생명력 +${Math.round(40 + ilvl * 3)}`,
      stats: { armor: Math.round(50 + ilvl * 6.5), maxHp: Math.round(40 + ilvl * 3) },
    }),
    affixes: () => [
      { label: '최대 생명력 +14%', stats: { maxHpPct: 14 }, tier: 1 },
      { label: '모든 원소 저항 +22%', stats: { allRes: 22 }, tier: 1 },
      { label: '혼돈 저항 +18%', stats: { chaosRes: 18 }, tier: 2 },
    ],
    uniqueEffect: '받는 피해의 18%를 마나로 대신 흡수합니다.',
    uniqueEffectId: 'mana_shield',
    flavorText: '“재가 되어도 무너지지 않겠다는 마지막 맹세.”',
  },
  {
    name: '심연의 왕관',
    baseName: '심연의 면류관',
    slot: 'helm',
    minAct: 4,
    implicit: (ilvl) => ({
      label: `기본 방어도 +${Math.round(25 + ilvl * 3.8)}`,
      stats: { armor: Math.round(25 + ilvl * 3.8) },
    }),
    affixes: () => [
      { label: '모든 피해 +20%', stats: { damagePct: 20 }, tier: 1 },
      { label: '치명타 확률 +9%', stats: { critChancePct: 9 }, tier: 1 },
      { label: '모든 원소 저항 +16%', stats: { allRes: 16 }, tier: 1 },
    ],
    uniqueEffect: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
    uniqueEffectId: 'ember_nova_on_crit',
    flavorText: '“왕관을 쓴 자는 영원히 어둠을 직시해야 한다.”',
  },
  {
    name: '공허의 서약 반지',
    baseName: '성약의 인장',
    slot: 'ring',
    minAct: 2,
    implicit: () => ({ label: '기본 모든 원소 저항 +18%', stats: { allRes: 18 } }),
    affixes: (ilvl) => [
      { label: `최대 생명력 +${Math.round(35 + ilvl * 2.2)}`, stats: { maxHp: Math.round(35 + ilvl * 2.2) }, tier: 1 },
      { label: '공격/시전 속도 +12%', stats: { attackSpeedPct: 12 }, tier: 1 },
      { label: '혼돈 저항 +24%', stats: { chaosRes: 24 }, tier: 1 },
    ],
    uniqueEffect: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다.',
    uniqueEffectId: 'execute_low_hp',
    flavorText: '“끝을 앞둔 자의 영혼을 가장 빠르게 거두는 인장.”',
  },
  {
    name: '불멸의 심장석',
    baseName: '심연의 심장석',
    slot: 'amulet',
    minAct: 3,
    implicit: (ilvl) => ({
      label: `기본 최대 생명력 +${Math.round(45 + ilvl * 2.8)}`,
      stats: { maxHp: Math.round(45 + ilvl * 2.8) },
    }),
    affixes: () => [
      { label: '초당 생명력 재생 +7.5', stats: { hpRegen: 7.5 }, tier: 1 },
      { label: '모든 원소 저항 +20%', stats: { allRes: 20 }, tier: 1 },
      { label: '생명력 흡수 +3.5%', stats: { leechPct: 3.5 }, tier: 1 },
    ],
    uniqueEffect: '생명력 흡수 효율이 2배로 증가합니다.',
    uniqueEffectId: 'leech_double',
    flavorText: '“고동이 멈추지 않는 한 추방자는 쓰러지지 않는다.”',
  },
  {
    name: '서리송곳니 장갑',
    baseName: '공허의 손아귀',
    slot: 'gloves',
    minAct: 2,
    implicit: (ilvl) => ({
      label: `기본 방어도 +${Math.round(20 + ilvl * 2.8)}`,
      stats: { armor: Math.round(20 + ilvl * 2.8) },
    }),
    affixes: () => [
      { label: '공격/시전 속도 +15%', stats: { attackSpeedPct: 15 }, tier: 1 },
      { label: '치명타 피해 배율 +32%', stats: { critMultiPct: 32 }, tier: 1 },
      { label: '냉기 저항 +28%', stats: { coldRes: 28 }, tier: 1 },
    ],
    uniqueEffect: '회피 구르기 사용 시 지나간 자리에 적을 둔화시키는 서리 폭발을 남깁니다.',
    uniqueEffectId: 'frost_trail',
    flavorText: '“차가운 손길이 닿는 순간 시간마저 얼어붙는다.”',
  },
];

interface BossUniqueSpec {
  slot: EquipSlot;
  baseName: string;
  weaponType?: WeaponType;
  effectId: NonNullable<EquipmentItem['uniqueEffectId']>;
  effectText: string;
}

const BOSS_WEAPON_SPECS: Record<number, BossUniqueSpec> = {
  1: {
    slot: 'weapon',
    weaponType: 'DAGGER',
    baseName: '그림자 비수',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다(보스 포함).',
  },
  2: {
    slot: 'weapon',
    weaponType: 'DAGGER',
    baseName: '독니 크리스',
    effectId: 'leech_double',
    effectText: '생명력 흡수 효율이 2배로 증가합니다.',
  },
  3: {
    slot: 'weapon',
    weaponType: 'SWORD',
    baseName: '처형자의 도끼',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  4: {
    slot: 'weapon',
    weaponType: 'SWORD',
    baseName: '흑요석 클레이모어',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  5: {
    slot: 'weapon',
    weaponType: 'SWORD',
    baseName: '흑요석 클레이모어',
    effectId: 'frost_trail',
    effectText: '회피 구르기 사용 시 지나간 자리에 적을 둔화시키는 서리 폭발을 남깁니다.',
  },
  6: {
    slot: 'weapon',
    weaponType: 'SWORD',
    baseName: '처형자의 도끼',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다(보스 포함).',
  },
  7: {
    slot: 'weapon',
    weaponType: 'BOW',
    baseName: '뼈조각 합성궁',
    effectId: 'leech_double',
    effectText: '생명력 흡수 효율이 2배로 증가합니다.',
  },
  8: {
    slot: 'weapon',
    weaponType: 'STAFF',
    baseName: '용암핵 지팡이',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  9: {
    slot: 'weapon',
    weaponType: 'STAFF',
    baseName: '영겁의 홀',
    effectId: 'mana_shield',
    effectText: '받는 피해의 18%를 마나로 대신 흡수합니다.',
  },
  10: {
    slot: 'weapon',
    weaponType: 'SWORD',
    baseName: '심연의 대검',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다(보스 포함).',
  },
};

const BOSS_ACCESSORY_SPECS: Record<number, BossUniqueSpec> = {
  1: {
    slot: 'ring',
    baseName: '구리 반지',
    effectId: 'mana_shield',
    effectText: '받는 피해의 18%를 마나로 대신 흡수합니다.',
  },
  2: {
    slot: 'amulet',
    baseName: '뼈 목걸이',
    effectId: 'leech_double',
    effectText: '생명력 흡수 효율이 2배로 증가합니다.',
  },
  3: {
    slot: 'amulet',
    baseName: '성유물 펜던트',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  4: {
    slot: 'amulet',
    baseName: '호박 부적',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  5: {
    slot: 'ring',
    baseName: '사파이어 반지',
    effectId: 'frost_trail',
    effectText: '회피 구르기 사용 시 지나간 자리에 적을 둔화시키는 서리 폭발을 남깁니다.',
  },
  6: {
    slot: 'amulet',
    baseName: '마노 목걸이',
    effectId: 'dodge_reset_on_kill',
    effectText: '챔피언 또는 희귀 몬스터 처치 시 회피 구르기 쿨타임이 즉시 초기화됩니다.',
  },
  7: {
    slot: 'ring',
    baseName: '자수정 반지',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다.',
  },
  8: {
    slot: 'amulet',
    baseName: '심연의 심장석',
    effectId: 'mana_shield',
    effectText: '받는 피해의 18%를 마나로 대신 흡수합니다.',
  },
  9: {
    slot: 'ring',
    baseName: '성약의 인장',
    effectId: 'dodge_reset_on_kill',
    effectText: '챔피언 또는 희귀 몬스터 처치 시 회피 구르기 쿨타임이 즉시 초기화됩니다.',
  },
  10: {
    slot: 'amulet',
    baseName: '심연의 심장석',
    effectId: 'leech_double',
    effectText: '생명력 흡수 효율이 2배로 증가합니다.',
  },
};

const MID_BOSS_RELIC_SPECS: Record<number, BossUniqueSpec> = {
  1: {
    slot: 'weapon',
    weaponType: 'DAGGER',
    baseName: '무딘 단검',
    effectId: 'leech_double',
    effectText: '생명력 흡수 효율이 2배로 증가합니다.',
  },
  2: {
    slot: 'amulet',
    baseName: '호박 부적',
    effectId: 'mana_shield',
    effectText: '받는 피해의 18%를 마나로 대신 흡수합니다.',
  },
  3: {
    slot: 'ring',
    baseName: '루비 반지',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다.',
  },
  4: {
    slot: 'armor',
    baseName: '흑요석 흉갑',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  5: {
    slot: 'amulet',
    baseName: '성유물 펜던트',
    effectId: 'frost_trail',
    effectText: '회피 구르기 사용 시 지나간 자리에 적을 둔화시키는 서리 폭발을 남깁니다.',
  },
  6: {
    slot: 'amulet',
    baseName: '마노 목걸이',
    effectId: 'dodge_reset_on_kill',
    effectText: '챔피언 또는 희귀 몬스터 처치 시 회피 구르기 쿨타임이 즉시 초기화됩니다.',
  },
  7: {
    slot: 'gloves',
    baseName: '용광로 장갑',
    effectId: 'execute_low_hp',
    effectText: '체력이 22% 이하인 적에게 주는 피해가 45% 증가합니다.',
  },
  8: {
    slot: 'helm',
    baseName: '흑철 왕관',
    effectId: 'mana_shield',
    effectText: '받는 피해의 18%를 마나로 대신 흡수합니다.',
  },
  9: {
    slot: 'ring',
    baseName: '자수정 반지',
    effectId: 'ember_nova_on_crit',
    effectText: '치명타 적중 시 주변에 화염 폭발 고리를 방출합니다.',
  },
  10: {
    slot: 'weapon',
    weaponType: 'STAFF',
    baseName: '영겁의 홀',
    effectId: 'dodge_reset_on_kill',
    effectText: '챔피언 또는 희귀 몬스터 처치 시 회피 구르기 쿨타임이 즉시 초기화됩니다.',
  },
};

function makeBossUniqueBlueprint(
  entry: { actId: number; kind: 'WEAPON' | 'ACCESSORY' | 'RELIC'; name: string; flavorText: string },
  sourceTier: 'ACT_BOSS' | 'MID_BOSS'
): UniqueBlueprint {
  const spec =
    entry.kind === 'WEAPON'
      ? BOSS_WEAPON_SPECS[entry.actId]
      : entry.kind === 'ACCESSORY'
      ? BOSS_ACCESSORY_SPECS[entry.actId]
      : MID_BOSS_RELIC_SPECS[entry.actId];

  const tpl =
    BASE_TEMPLATES.find(
      (b) => b.slot === spec.slot && (!spec.weaponType || b.weaponType === spec.weaponType)
    ) ?? BASE_TEMPLATES[0];

  return {
    name: entry.name,
    baseName: spec.baseName,
    slot: spec.slot,
    weaponType: spec.weaponType,
    minAct: entry.actId,
    bossActId: entry.actId,
    bossSourceTier: sourceTier,
    implicit: (ilvl) => tpl.implicitFn(ilvl + 2),
    affixes: (ilvl) => {
      if (spec.slot === 'weapon') {
        const flat = Math.round(11 + ilvl * 1.5);
        return [
          spec.weaponType === 'STAFF'
            ? { label: `원소/혼돈 피해 +${flat}`, stats: { elemDamage: flat }, tier: 1 }
            : { label: `물리 공격력 +${flat}`, stats: { physDamage: flat }, tier: 1 },
          { label: '공격/시전 속도 +14%', stats: { attackSpeedPct: 14 }, tier: 1 },
          { label: '치명타 확률 +10%', stats: { critChancePct: 10 }, tier: 1 },
        ];
      }
      const hp = Math.round(28 + ilvl * 2.4);
      const res = Math.min(24, 10 + entry.actId);
      return [
        { label: `최대 생명력 +${hp}`, stats: { maxHp: hp }, tier: 1 },
        { label: `모든 원소 저항 +${res}%`, stats: { allRes: res }, tier: 1 },
        { label: '모든 피해 +16%', stats: { damagePct: 16 }, tier: 1 },
      ];
    },
    uniqueEffect: spec.effectText,
    uniqueEffectId: spec.effectId,
    flavorText: entry.flavorText,
  };
}

const CONFIRMED_FLAVOR_BY_NAME = new Map<string, string>(
  [...BOSS_ITEMS, ...MID_BOSS_RELICS].map((item) => [item.name, item.flavorText])
);

export const UNIQUE_BLUEPRINTS: UniqueBlueprint[] = [
  ...CORE_UNIQUE_BLUEPRINTS.map((bp) => {
    const confirmedFlavor = CONFIRMED_FLAVOR_BY_NAME.get(bp.name);
    return confirmedFlavor ? { ...bp, flavorText: confirmedFlavor } : bp;
  }),
  ...BOSS_ITEMS.map((item) => makeBossUniqueBlueprint(item, 'ACT_BOSS')),
  ...MID_BOSS_RELICS.map((item) => makeBossUniqueBlueprint(item, 'MID_BOSS')),
];

export function getBossPriorityUniques(
  actId: number,
  sourceTier: EnemyTier,
  forcedSlot?: EquipSlot
): UniqueBlueprint[] {
  if (sourceTier !== 'ACT_BOSS' && sourceTier !== 'MID_BOSS') return [];
  return UNIQUE_BLUEPRINTS.filter(
    (u) =>
      u.bossActId === actId &&
      u.bossSourceTier === sourceTier &&
      (!forcedSlot || u.slot === forcedSlot)
  );
}

const CORRUPTED_IMPLICITS: ItemAffix[] = [
  { label: '[타락 초월] 모든 스킬 투사체 +1', stats: { extraProjectiles: 1 }, tier: 1 },
  { label: '[타락 초월] 모든 최대 저항 상한 +3%', stats: { maxResBonus: 3, allRes: 6 }, tier: 1 },
  { label: '[타락 초월] 모든 피해 +24%, 치명타 확률 +6%', stats: { damagePct: 24, critChancePct: 6 }, tier: 1 },
  { label: '[타락 초월] 최대 생명력 +12%, 생명력 흡수 +3%', stats: { maxHpPct: 12, leechPct: 3 }, tier: 1 },
  { label: '[타락 초월] 공격/시전 속도 +14%, 이동 속도 +10%', stats: { attackSpeedPct: 14, moveSpeedPct: 10 }, tier: 1 },
];

let uidCounter = 1;
function makeId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}_${Math.floor(Math.random() * 9999)}`;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateEquipmentItem(
  actId: number,
  sourceTier: EnemyTier,
  forcedRarity?: ItemRarity,
  forcedSlot?: EquipSlot,
  rarityBonusPct = 0
): EquipmentItem {
  const ilvl = Math.max(1, Math.round((actId - 1) * 6 + 2 + Math.random() * 4));
  const reqLv = Math.max(1, ilvl - 2);
  const mult = 1 + rarityBonusPct / 100;

  let rarity: ItemRarity = forcedRarity ?? 'NORMAL';
  if (!forcedRarity) {
    const r = Math.random();
    if (sourceTier === 'ACT_BOSS') {
      rarity = r < Math.min(0.65, 0.38 * mult) ? 'UNIQUE' : 'RARE';
    } else if (sourceTier === 'MID_BOSS') {
      rarity = r < Math.min(0.45, 0.22 * mult) ? 'UNIQUE' : r < 0.88 ? 'RARE' : 'MAGIC';
    } else if (sourceTier === 'RARE') {
      rarity = r < Math.min(0.3, 0.12 * mult) ? 'UNIQUE' : r < 0.68 ? 'RARE' : 'MAGIC';
    } else if (sourceTier === 'CHAMPION') {
      rarity = r < Math.min(0.14, 0.045 * mult) ? 'UNIQUE' : r < 0.36 ? 'RARE' : r < 0.82 ? 'MAGIC' : 'NORMAL';
    } else {
      rarity = r < Math.min(0.04, 0.012 * mult) ? 'UNIQUE' : r < 0.14 ? 'RARE' : r < 0.48 ? 'MAGIC' : 'NORMAL';
    }
  }

  if (rarity === 'UNIQUE') {
    const priorityPool = getBossPriorityUniques(actId, sourceTier, forcedSlot);
    const eligible = UNIQUE_BLUEPRINTS.filter(
      (u) => u.minAct <= actId && (!forcedSlot || u.slot === forcedSlot)
    );
    const bp =
      priorityPool.length > 0 && Math.random() < 0.8
        ? pickRandom(priorityPool)
        : eligible.length > 0
        ? pickRandom(eligible)
        : pickRandom(UNIQUE_BLUEPRINTS);
    return {
      id: makeId('uniq'),
      name: bp.name,
      baseName: bp.baseName,
      slot: bp.slot,
      weaponType: bp.weaponType,
      rarity: 'UNIQUE',
      itemLevel: ilvl,
      requiredLevel: reqLv,
      implicit: bp.implicit(ilvl),
      affixes: bp.affixes(ilvl),
      uniqueEffect: bp.uniqueEffect,
      uniqueEffectId: bp.uniqueEffectId,
      flavorText: bp.flavorText,
    };
  }

  const slotPool = forcedSlot
    ? BASE_TEMPLATES.filter((b) => b.slot === forcedSlot)
    : BASE_TEMPLATES;
  const tpl = pickRandom(slotPool);
  const tierIdx = Math.min(tpl.names.length - 1, Math.floor((actId - 1) / 2));
  const baseName = tpl.names[tierIdx];
  const implicit = tpl.implicitFn(ilvl);

  const affixCount =
    rarity === 'NORMAL'
      ? 0
      : rarity === 'MAGIC'
      ? 1 + (Math.random() < 0.55 ? 1 : 0)
      : 4 + (Math.random() < 0.35 ? 1 : 0);

  const validGens = AFFIX_POOL.filter((g) => g.slots.includes(tpl.slot));
  const shuffled = [...validGens].sort(() => Math.random() - 0.5);
  const affixes: ItemAffix[] = [];
  for (let i = 0; i < Math.min(affixCount, shuffled.length); i++) {
    const t = rarity === 'RARE' ? pickRandomTier(i, affixCount) : pickRandomTier();
    affixes.push(shuffled[i].make(ilvl, t));
  }

  let name = baseName;
  if (rarity === 'MAGIC') {
    name = `${pickRandom(RARE_PREFIXES)} ${baseName}`;
  } else if (rarity === 'RARE') {
    name = `${pickRandom(RARE_PREFIXES)} ${pickRandom(RARE_SUFFIXES)}`;
  }

  return {
    id: makeId('itm'),
    name,
    baseName,
    slot: tpl.slot,
    weaponType: tpl.weaponType,
    rarity,
    itemLevel: ilvl,
    requiredLevel: reqLv,
    implicit,
    affixes,
    flavorText: BASE_EQUIPMENT_FLAVOR[baseName],
  };
}

// ==================== 4-TIER CRAFTING SYSTEM ====================

/** 1. 변성의 파편: Normal -> Magic or reroll Magic */
export function craftTransmuteItem(item: EquipmentItem): EquipmentItem {
  const validGens = AFFIX_POOL.filter((g) => g.slots.includes(item.slot));
  const shuffled = [...validGens].sort(() => Math.random() - 0.5);
  const count = 1 + (Math.random() < 0.65 ? 1 : 0);
  const affixes = shuffled.slice(0, count).map((g) => g.make(item.itemLevel, pickRandomTier()));
  return {
    ...item,
    rarity: 'MAGIC',
    name: `${pickRandom(RARE_PREFIXES)} ${item.baseName}`,
    affixes,
  };
}

/** 2. 제왕의 파편: Magic -> Rare (keeps existing Magic affixes + adds 2-3 new high-value affixes!) */
export function craftRegalItem(item: EquipmentItem): EquipmentItem {
  const validGens = AFFIX_POOL.filter((g) => g.slots.includes(item.slot));
  const shuffled = [...validGens].sort(() => Math.random() - 0.5);
  const addCount = 2 + (Math.random() < 0.5 ? 1 : 0);
  const added = shuffled.slice(0, addCount).map((g, idx) => g.make(item.itemLevel, idx === 0 ? 1 : 2));
  return {
    ...item,
    rarity: 'RARE',
    name: `${pickRandom(RARE_PREFIXES)} ${pickRandom(RARE_SUFFIXES)}`,
    affixes: [...item.affixes, ...added].slice(0, 5),
  };
}

/** 3a. 혼돈의 결정: Reroll all Rare affixes with near-miss weighting */
export function reforgeRareItem(item: EquipmentItem): EquipmentItem {
  const validGens = AFFIX_POOL.filter((g) => g.slots.includes(item.slot));
  const shuffled = [...validGens].sort(() => Math.random() - 0.5);
  const count = 4 + (Math.random() < 0.4 ? 1 : 0);
  const affixes = shuffled.slice(0, count).map((g, i) => g.make(item.itemLevel, pickRandomTier(i, count)));
  return {
    ...item,
    rarity: 'RARE',
    name: `${pickRandom(RARE_PREFIXES)} ${pickRandom(RARE_SUFFIXES)}`,
    affixes,
  };
}

/** 3b. 작업대 확정 각인: Replaces any existing crafted affix or appends guaranteed Res/HP */
export function benchCraftItem(item: EquipmentItem, optionId: BenchCraftOptionId): EquipmentItem {
  const opt = BENCH_CRAFT_OPTIONS.find((o) => o.id === optionId);
  if (!opt) return item;
  const nonCrafted = item.affixes.filter((a) => !a.crafted);
  return {
    ...item,
    affixes: [...nonCrafted.slice(0, 4), opt.affix],
  };
}

/** 4. 핏빛 성유물 (피의 제단 타락 크래프팅) */
export function corruptItemAtBloodAltar(item: EquipmentItem): {
  item: EquipmentItem;
  outcome: 'TRANSCENDENT' | 'EMPOWERS' | 'BRICKED';
  message: string;
} {
  const r = Math.random();
  if (r < 0.48) {
    const imp = pickRandom(CORRUPTED_IMPLICITS);
    return {
      item: {
        ...item,
        corrupted: true,
        corruptedImplicit: imp,
      },
      outcome: 'TRANSCENDENT',
      message: `초월 타락 성공! ${imp.label}`,
    };
  }
  if (r < 0.76) {
    const bonus: ItemAffix = {
      label: '[타락 강화] 모든 피해 +12%, 모든 원소 저항 +8%',
      stats: { damagePct: 12, allRes: 8 },
      tier: 2,
    };
    return {
      item: {
        ...item,
        corrupted: true,
        corruptedImplicit: bonus,
      },
      outcome: 'EMPOWERS',
      message: '타락이 안정적으로 정착했습니다! (+12% 피해, +8% 모든 저항)',
    };
  }
  // Bricked: scrambles affixes chaotically (even on Unique, turns into corrupted twisted rare!)
  const validGens = AFFIX_POOL.filter((g) => g.slots.includes(item.slot));
  const shuffled = [...validGens].sort(() => Math.random() - 0.5);
  const brickedAffixes = shuffled.slice(0, 4).map((g) => g.make(item.itemLevel, 3 + Math.floor(Math.random() * 3)));
  return {
    item: {
      ...item,
      rarity: 'RARE',
      name: `뒤틀린 ${item.baseName}`,
      uniqueEffect: undefined,
      uniqueEffectId: undefined,
      corrupted: true,
      corruptedImplicit: { label: '[타락 변질] 심연의 불안정한 파편', stats: { chaosRes: 10 }, tier: 4 },
      affixes: brickedAffixes,
    },
    outcome: 'BRICKED',
    message: '피의 제단이 장비를 뒤틀었습니다! 옵션이 무작위로 변질되었습니다.',
  };
}

export function getSalvageReward(item: EquipmentItem): {
  gold: number;
  currencies: Partial<CraftingCurrencies>;
} {
  const baseGold = Math.round(12 + item.itemLevel * 4.5);
  if (item.rarity === 'NORMAL') {
    return { gold: baseGold, currencies: { transmuteShards: 1 } };
  }
  if (item.rarity === 'MAGIC') {
    return { gold: Math.round(baseGold * 1.5), currencies: { transmuteShards: 1, regalShards: Math.random() < 0.55 ? 1 : 0 } };
  }
  if (item.rarity === 'RARE') {
    return { gold: Math.round(baseGold * 2.6), currencies: { regalShards: 1, chaosShards: 1 } };
  }
  return { gold: Math.round(baseGold * 5.5), currencies: { chaosShards: 2, bloodRelics: 1 } };
}

// ==================== ENDGAME WAYSTONE GENERATOR ====================

const WAYSTONE_MOD_POOL: WaystoneMod[] = [
  { id: 'extra_proj', label: '몬스터 투사체 +2', rarityBonusPct: 45, xpBonusPct: 18 },
  { id: 'enemy_haste', label: '적 이동·공격 속도 +25%', rarityBonusPct: 40, xpBonusPct: 16 },
  { id: 'enemy_damage', label: '적 모든 피해 +28%', rarityBonusPct: 50, xpBonusPct: 20 },
  { id: 'enemy_hp', label: '적 최대 생명력 +45%', rarityBonusPct: 35, xpBonusPct: 18 },
  { id: 'uber_boss', label: '우버 보스 광폭화 (2페이즈 즉발)', rarityBonusPct: 75, xpBonusPct: 30 },
];

export function generateWaystone(tier = 1): WaystoneItem {
  const clampedTier = Math.max(1, Math.min(10, tier));
  const actId = 1 + Math.floor(Math.random() * 10);
  const modCount = Math.min(4, 1 + Math.ceil(clampedTier / 2.5));
  const mods = [...WAYSTONE_MOD_POOL].sort(() => Math.random() - 0.5).slice(0, modCount);
  const rarityBonusPct = 40 + clampedTier * 18 + mods.reduce((s, m) => s + m.rarityBonusPct, 0);
  const xpBonusPct = 15 + clampedTier * 8 + mods.reduce((s, m) => s + m.xpBonusPct, 0);

  return {
    id: makeId('ws'),
    name: `${pickRandom(RARE_PREFIXES)} 심연 차원석 (T${clampedTier})`,
    tier: clampedTier,
    actId,
    mods,
    rarityBonusPct,
    xpBonusPct,
  };
}

export function createStarterWeapon(weaponType: WeaponType = 'SWORD'): EquipmentItem {
  const tpl =
    BASE_TEMPLATES.find((b) => b.slot === 'weapon' && b.weaponType === weaponType) ??
    BASE_TEMPLATES[0];
  return {
    id: makeId('start_wpn'),
    name: `추방자의 ${tpl.names[0]}`,
    baseName: tpl.names[0],
    slot: 'weapon',
    weaponType,
    rarity: 'MAGIC',
    itemLevel: 1,
    requiredLevel: 1,
    implicit: tpl.implicitFn(1),
    affixes: [{ label: '공격/시전 속도 +6%', stats: { attackSpeedPct: 6 }, tier: 3, minRoll: 5, maxRoll: 7 }],
    flavorText: BASE_EQUIPMENT_FLAVOR[tpl.names[0]],
  };
}

export function createStarterArmor(): EquipmentItem {
  const tpl = BASE_TEMPLATES.find((b) => b.slot === 'armor')!;
  return {
    id: makeId('start_arm'),
    name: '수선된 추방자 외투',
    baseName: tpl.names[0],
    slot: 'armor',
    rarity: 'MAGIC',
    itemLevel: 1,
    requiredLevel: 1,
    implicit: tpl.implicitFn(1),
    affixes: [
      { label: '최대 생명력 +14', stats: { maxHp: 14 }, tier: 3, minRoll: 12, maxRoll: 18 },
      { label: '모든 원소 저항 +6%', stats: { allRes: 6 }, tier: 4, minRoll: 5, maxRoll: 8 },
    ],
    flavorText: BASE_EQUIPMENT_FLAVOR[tpl.names[0]],
  };
}

export function createFlasksForAct(actTier: number): FlaskItem[] {
  const scale = 1 + (actTier - 1) * 0.42;
  return [
    {
      id: 'flask_life',
      name: `잿빛 회복약 (T${actTier})`,
      kind: 'LIFE',
      tier: actTier,
      maxCharges: 45,
      chargesPerUse: 15,
      currentCharges: 45,
      healAmount: Math.round(85 * scale),
      description: `즉시 생명력 ${Math.round(85 * scale)} 회복 (적 처치 시 충전)`,
      flavorText: FLASK_FLAVOR.LIFE,
    },
    {
      id: 'flask_mana',
      name: `먹물 이끼 영약 (T${actTier})`,
      kind: 'MANA',
      tier: actTier,
      maxCharges: 40,
      chargesPerUse: 10,
      currentCharges: 40,
      manaAmount: Math.round(55 * scale),
      description: `즉시 마나 ${Math.round(55 * scale)} 회복 (적 처치 시 충전)`,
      flavorText: FLASK_FLAVOR.MANA,
    },
    {
      id: 'flask_quick',
      name: '수은 플라스크',
      kind: 'QUICKSILVER',
      tier: actTier,
      maxCharges: 40,
      chargesPerUse: 20,
      currentCharges: 40,
      durationSec: 4.5,
      moveSpeedBonusPct: 35,
      description: '4.5초간 이동 속도 +35% (보스 패턴 회피용)',
      flavorText: FLASK_FLAVOR.QUICKSILVER,
    },
    {
      id: 'flask_granite',
      name: `화강암 성수 (T${actTier})`,
      kind: 'GRANITE',
      tier: actTier,
      maxCharges: 40,
      chargesPerUse: 20,
      currentCharges: 40,
      durationSec: 4.5,
      armorBonus: Math.round(90 * scale),
      allResBonus: 18,
      description: `4.5초간 방어도 +${Math.round(90 * scale)}, 모든 원소 저항 +18%`,
      flavorText: FLASK_FLAVOR.GRANITE,
    },
  ];
}

export function mergeStatBonus(target: StatBonus, add: StatBonus): void {
  (Object.keys(add) as (keyof StatBonus)[]).forEach((k) => {
    const val = add[k];
    if (typeof val === 'number') {
      target[k] = (target[k] ?? 0) + val;
    }
  });
}
