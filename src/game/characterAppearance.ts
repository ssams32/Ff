import {
  EquipSlot,
  EquipmentItem,
  ItemRarity,
  PlayerProfile,
  WeaponType,
} from './types';
import { BuildPath, detectBuildTitle } from './data/camp';

export type ArmorMaterialTier = 'CLOTH' | 'LEATHER' | 'CHAIN' | 'PLATE';
export type HelmStyle = 'NONE' | 'LEATHER_COWL' | 'IRON_HELM' | 'INQUISITOR_MASK' | 'CROWN';
export type GloveStyle = 'BARE' | 'CLOTH_WRAP' | 'STUDDED' | 'GAUNTLET';
export type BootStyle = 'WORN' | 'TRACKER' | 'GREAVES' | 'WINGED';

export type CharacterAnimState =
  | 'IDLE'
  | 'MOVE'
  | 'ATTACK'
  | 'CAST'
  | 'DODGE'
  | 'HIT'
  | 'DEATH'
  | 'LEVEL_UP';

export type FacingVertical = 'FRONT' | 'BACK';

export interface WeaponVisualSpec {
  type: WeaponType;
  equipped: boolean;
  rarity: ItemRarity;
  baseName: string;
  itemName: string;
  lengthScale: number;
  bladeColor: string;
  edgeColor: string;
  glowColor: string | null;
  glowStrength: number;
  hasParticles: boolean;
  particleColor: string | null;
  corrupted: boolean;
}

export interface ArmorVisualSpec {
  tier: ArmorMaterialTier;
  rarity: ItemRarity | null;
  robeColor: string;
  torsoColor: string;
  trimColor: string;
  pauldronSize: number;
  hasChainPattern: boolean;
  hasPlateBreastplate: boolean;
}

export interface HelmVisualSpec {
  style: HelmStyle;
  rarity: ItemRarity | null;
  primaryColor: string;
  accentColor: string;
}

export interface LimbVisualSpec {
  gloveStyle: GloveStyle;
  gloveColor: string;
  gloveTrim: string;
  bootStyle: BootStyle;
  bootColor: string;
  bootTrim: string;
}

export interface AccessoryVisualSpec {
  hasRing: boolean;
  ringColor: string;
  ringRarity: ItemRarity | null;
  hasAmulet: boolean;
  amuletColor: string;
  amuletRarity: ItemRarity | null;
}

export interface BuildAuraVisualSpec {
  path: BuildPath;
  primaryColor: string;
  secondaryColor: string;
  particleStyle: 'SPARK' | 'LEAF' | 'EMBER' | 'DROPLET';
}

export interface CharacterAppearance {
  weapon: WeaponVisualSpec;
  armor: ArmorVisualSpec;
  helm: HelmVisualSpec;
  limbs: LimbVisualSpec;
  accessories: AccessoryVisualSpec;
  buildAura: BuildAuraVisualSpec;
  outlineColor: string;
  scarRuneColor: string;
}

export const BUILD_PATH_AURA_SPECS: Record<BuildPath, BuildAuraVisualSpec> = {
  CRUSHER: {
    path: 'CRUSHER',
    primaryColor: '#F97316',
    secondaryColor: '#FDBA74',
    particleStyle: 'SPARK',
  },
  TRACKER: {
    path: 'TRACKER',
    primaryColor: '#22C55E',
    secondaryColor: '#86EFAC',
    particleStyle: 'LEAF',
  },
  ELEMENTALIST: {
    path: 'ELEMENTALIST',
    primaryColor: '#EF4444',
    secondaryColor: '#FCA5A5',
    particleStyle: 'EMBER',
  },
  BLOODBOUND: {
    path: 'BLOODBOUND',
    primaryColor: '#991B1B',
    secondaryColor: '#F43F5E',
    particleStyle: 'DROPLET',
  },
};

const UNIQUE_PALETTE_BY_EFFECT: Record<
  NonNullable<EquipmentItem['uniqueEffectId']>,
  { blade: string; edge: string; glow: string; particle: string }
> = {
  ember_nova_on_crit: {
    blade: '#431407',
    edge: '#FB923C',
    glow: '#F97316',
    particle: '#FDBA74',
  },
  leech_double: {
    blade: '#450A0A',
    edge: '#F43F5E',
    glow: '#DC2626',
    particle: '#FDA4AF',
  },
  dodge_reset_on_kill: {
    blade: '#1E1B4B',
    edge: '#A78BFA',
    glow: '#8B5CF6',
    particle: '#DDD6FE',
  },
  frost_trail: {
    blade: '#172554',
    edge: '#7DD3FC',
    glow: '#38BDF8',
    particle: '#E0F2FE',
  },
  execute_low_hp: {
    blade: '#2E1065',
    edge: '#E879F9',
    glow: '#C084FC',
    particle: '#F5D0FE',
  },
  mana_shield: {
    blade: '#0F172A',
    edge: '#60A5FA',
    glow: '#2563EB',
    particle: '#BFDBFE',
  },
};

export function resolveArmorMaterialTier(armor: EquipmentItem | null): ArmorMaterialTier {
  if (!armor) return 'CLOTH';
  const text = `${armor.baseName} ${armor.name}`;
  if (
    text.includes('판금') ||
    text.includes('흉갑') ||
    text.includes('성약 갑옷') ||
    armor.itemLevel >= 22
  ) {
    return 'PLATE';
  }
  if (text.includes('사슬') || armor.itemLevel >= 12) {
    return 'CHAIN';
  }
  if (text.includes('가죽') || armor.rarity !== 'NORMAL' || armor.itemLevel >= 5) {
    return text.includes('누더기') && armor.rarity === 'NORMAL' && armor.itemLevel < 5
      ? 'CLOTH'
      : 'LEATHER';
  }
  return 'CLOTH';
}

export function resolveHelmStyle(helm: EquipmentItem | null): HelmStyle {
  if (!helm) return 'NONE';
  const text = `${helm.baseName} ${helm.name}`;
  if (text.includes('왕관') || text.includes('면류관') || helm.rarity === 'UNIQUE') {
    return 'CROWN';
  }
  if (text.includes('면갑') || text.includes('가면') || helm.rarity === 'RARE') {
    return 'INQUISITOR_MASK';
  }
  if (text.includes('철제') || text.includes('투구') || helm.itemLevel >= 8) {
    return 'IRON_HELM';
  }
  return 'LEATHER_COWL';
}

export function resolveGloveStyle(gloves: EquipmentItem | null): GloveStyle {
  if (!gloves) return 'BARE';
  const text = `${gloves.baseName} ${gloves.name}`;
  if (
    text.includes('건틀릿') ||
    text.includes('용광로') ||
    text.includes('손아귀') ||
    gloves.rarity === 'UNIQUE' ||
    gloves.rarity === 'RARE'
  ) {
    return 'GAUNTLET';
  }
  if (text.includes('징') || gloves.rarity === 'MAGIC') {
    return 'STUDDED';
  }
  return 'CLOTH_WRAP';
}

export function resolveBootStyle(boots: EquipmentItem | null): BootStyle {
  if (!boots) return 'WORN';
  const text = `${boots.baseName} ${boots.name}`;
  if (
    text.includes('시공') ||
    text.includes('질풍') ||
    boots.rarity === 'UNIQUE'
  ) {
    return 'WINGED';
  }
  if (text.includes('강철') || text.includes('경갑') || boots.rarity === 'RARE') {
    return 'GREAVES';
  }
  if (text.includes('추적자') || boots.rarity === 'MAGIC') {
    return 'TRACKER';
  }
  return 'WORN';
}

export function resolveWeaponVisual(weapon: EquipmentItem | null): WeaponVisualSpec {
  const equipped = Boolean(weapon);
  const type: WeaponType = weapon?.weaponType ?? 'SWORD';
  const rarity: ItemRarity = weapon?.rarity ?? 'NORMAL';
  const baseName = weapon?.baseName ?? '녹슨 양손검';
  const itemName = weapon?.name ?? baseName;
  const corrupted = Boolean(weapon?.corrupted);

  if (rarity === 'UNIQUE') {
    const pal =
      (weapon?.uniqueEffectId && UNIQUE_PALETTE_BY_EFFECT[weapon.uniqueEffectId]) ||
      UNIQUE_PALETTE_BY_EFFECT.ember_nova_on_crit;
    return {
      type,
      equipped,
      rarity,
      baseName,
      itemName,
      lengthScale: 1.18,
      bladeColor: pal.blade,
      edgeColor: pal.edge,
      glowColor: pal.glow,
      glowStrength: 1.0,
      hasParticles: true,
      particleColor: pal.particle,
      corrupted,
    };
  }

  if (rarity === 'RARE') {
    return {
      type,
      equipped,
      rarity,
      baseName,
      itemName,
      lengthScale: 1.1,
      bladeColor: '#785D28',
      edgeColor: '#FDE047',
      glowColor: '#FACC15',
      glowStrength: 0.72,
      hasParticles: false,
      particleColor: null,
      corrupted,
    };
  }

  if (rarity === 'MAGIC') {
    return {
      type,
      equipped,
      rarity,
      baseName,
      itemName,
      lengthScale: 1.04,
      bladeColor: '#475569',
      edgeColor: '#93C5FD',
      glowColor: '#3B82F6',
      glowStrength: 0.48,
      hasParticles: false,
      particleColor: null,
      corrupted,
    };
  }

  return {
    type,
    equipped,
    rarity: 'NORMAL',
    baseName,
    itemName,
    lengthScale: 0.98,
    bladeColor: '#57534E',
    edgeColor: '#A8A29E',
    glowColor: null,
    glowStrength: 0,
    hasParticles: false,
    particleColor: null,
    corrupted,
  };
}

function rarityAccessoryColor(item: EquipmentItem | null, fallback: string): string {
  if (!item) return fallback;
  const text = `${item.baseName} ${item.name}`;
  if (item.rarity === 'UNIQUE') return '#FB923C';
  if (text.includes('루비') || text.includes('심장')) return '#EF4444';
  if (text.includes('사파이어')) return '#38BDF8';
  if (text.includes('자수정') || text.includes('공허')) return '#C084FC';
  if (text.includes('호박') || text.includes('성유물')) return '#FACC15';
  if (item.rarity === 'RARE') return '#FDE047';
  if (item.rarity === 'MAGIC') return '#60A5FA';
  return fallback;
}

export function resolveCharacterAppearance(
  profile: Pick<PlayerProfile, 'equipment' | 'skillLoadout' | 'skillSupports'>
): CharacterAppearance {
  const eq: Record<EquipSlot, EquipmentItem | null> = profile.equipment;
  const build = detectBuildTitle({
    skillLoadout: profile.skillLoadout,
    skillSupports: profile.skillSupports,
  });
  const buildAura = BUILD_PATH_AURA_SPECS[build.path];

  const weapon = resolveWeaponVisual(eq.weapon);
  const armorTier = resolveArmorMaterialTier(eq.armor);
  const armorRarity = eq.armor?.rarity ?? null;

  const armorPalettes: Record<
    ArmorMaterialTier,
    {
      robe: string;
      torso: string;
      trim: string;
      pauldron: number;
      chain: boolean;
      plate: boolean;
    }
  > = {
    CLOTH: {
      robe: '#26212E',
      torso: '#332C3D',
      trim: '#8A7E72',
      pauldron: 0,
      chain: false,
      plate: false,
    },
    LEATHER: {
      robe: '#2B2229',
      torso: '#4E3629',
      trim: '#A97B50',
      pauldron: 5,
      chain: false,
      plate: false,
    },
    CHAIN: {
      robe: '#232630',
      torso: '#525B6C',
      trim: '#94A3B8',
      pauldron: 7,
      chain: true,
      plate: false,
    },
    PLATE: {
      robe: '#1E1B26',
      torso: '#646E7D',
      trim: armorRarity === 'UNIQUE' ? '#FB923C' : '#E5C77B',
      pauldron: 9.5,
      chain: false,
      plate: true,
    },
  };

  const ap = armorPalettes[armorTier];
  const armor: ArmorVisualSpec = {
    tier: armorTier,
    rarity: armorRarity,
    robeColor: ap.robe,
    torsoColor: armorRarity === 'UNIQUE' ? '#2D2438' : ap.torso,
    trimColor:
      armorRarity === 'UNIQUE'
        ? '#F97316'
        : armorRarity === 'RARE'
        ? '#E5B853'
        : armorRarity === 'MAGIC'
        ? '#60A5FA'
        : ap.trim,
    pauldronSize: ap.pauldron,
    hasChainPattern: ap.chain,
    hasPlateBreastplate: ap.plate,
  };

  const helmStyle = resolveHelmStyle(eq.helm);
  const helmRarity = eq.helm?.rarity ?? null;
  const helm: HelmVisualSpec = {
    style: helmStyle,
    rarity: helmRarity,
    primaryColor:
      helmStyle === 'CROWN'
        ? helmRarity === 'UNIQUE'
          ? '#F97316'
          : '#EAB308'
        : helmStyle === 'INQUISITOR_MASK'
        ? '#CBD5E1'
        : helmStyle === 'IRON_HELM'
        ? '#64748B'
        : '#5C4033',
    accentColor:
      helmRarity === 'UNIQUE'
        ? '#FDE047'
        : helmRarity === 'RARE'
        ? '#FACC15'
        : helmRarity === 'MAGIC'
        ? '#60A5FA'
        : '#A89E92',
  };

  const gloveStyle = resolveGloveStyle(eq.gloves);
  const bootStyle = resolveBootStyle(eq.boots);
  const limbs: LimbVisualSpec = {
    gloveStyle,
    gloveColor:
      gloveStyle === 'GAUNTLET'
        ? eq.gloves?.rarity === 'UNIQUE'
          ? '#38BDF8'
          : '#64748B'
        : gloveStyle === 'STUDDED'
        ? '#5C4033'
        : gloveStyle === 'CLOTH_WRAP'
        ? '#9E9589'
        : '#C4A484',
    gloveTrim:
      eq.gloves?.rarity === 'UNIQUE'
        ? '#F97316'
        : eq.gloves?.rarity === 'RARE'
        ? '#FACC15'
        : '#CBD5E1',
    bootStyle,
    bootColor:
      bootStyle === 'WINGED'
        ? '#312E81'
        : bootStyle === 'GREAVES'
        ? '#475569'
        : bootStyle === 'TRACKER'
        ? '#4A3525'
        : '#2E2623',
    bootTrim:
      eq.boots?.rarity === 'UNIQUE'
        ? '#FDE047'
        : eq.boots?.rarity === 'RARE'
        ? '#EAB308'
        : '#9E9589',
  };

  const accessories: AccessoryVisualSpec = {
    hasRing: Boolean(eq.ring),
    ringColor: rarityAccessoryColor(eq.ring, '#D6CFC4'),
    ringRarity: eq.ring?.rarity ?? null,
    hasAmulet: Boolean(eq.amulet),
    amuletColor: rarityAccessoryColor(eq.amulet, '#E5C77B'),
    amuletRarity: eq.amulet?.rarity ?? null,
  };

  return {
    weapon,
    armor,
    helm,
    limbs,
    accessories,
    buildAura,
    outlineColor: '#F3EDE2',
    scarRuneColor: buildAura.primaryColor,
  };
}

export function resolveFacingDirection(aimAngle: number): {
  flipX: 1 | -1;
  vertical: FacingVertical;
} {
  const cos = Math.cos(aimAngle);
  const sin = Math.sin(aimAngle);
  return {
    flipX: cos < -0.05 ? -1 : 1,
    vertical: sin < -0.32 ? 'BACK' : 'FRONT',
  };
}

export function resolveCharacterAnimState(params: {
  isDead: boolean;
  levelUpTimer: number;
  dodgeTimer: number;
  hitFlashTimer: number;
  castAnimTimer: number;
  attackAnimTimer: number;
  moveSpeedRatio: number;
}): CharacterAnimState {
  if (params.isDead) return 'DEATH';
  if (params.dodgeTimer > 0) return 'DODGE';
  if (params.attackAnimTimer > 0) return 'ATTACK';
  if (params.castAnimTimer > 0) return 'CAST';
  if (params.hitFlashTimer > 0.08) return 'HIT';
  if (params.levelUpTimer > 0 && params.moveSpeedRatio <= 0.08) return 'LEVEL_UP';
  if (params.moveSpeedRatio > 0.08) return 'MOVE';
  return 'IDLE';
}
