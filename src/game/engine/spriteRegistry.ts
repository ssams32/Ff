import {
  ArmorMaterialTier,
  CharacterAnimState,
} from '../characterAppearance';
import { EnemyArchetype, EnemyTier, WeaponType } from '../types';

export type PlayerWalkFrameIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PlayerSpriteKey =
  | 'player_idle'
  | 'player_move'
  | 'player_attack'
  | 'player_cast'
  | 'player_dodge'
  | 'player_hit'
  | 'player_walk_0'
  | 'player_walk_1'
  | 'player_walk_2'
  | 'player_walk_3'
  | 'player_walk_4'
  | 'player_walk_5'
  | 'player_walk_6'
  | 'player_walk_7'
  | 'weapon_sword'
  | 'weapon_bow'
  | 'weapon_staff'
  | 'weapon_dagger'
  | 'armor_cloth'
  | 'armor_leather'
  | 'armor_chain'
  | 'armor_plate';

export type MonsterSpriteKey =
  | 'monster_skeleton'
  | 'monster_plague'
  | 'monster_cultist'
  | 'monster_bonelord';

export type SpriteKey = PlayerSpriteKey | MonsterSpriteKey;

export interface SpriteSpec {
  key: SpriteKey;
  url: string;
  width: number;
  height: number;
  footY: number;
  bodyPixelHeight: number;
  naturalFacingX: 1 | -1;
}

export type SpriteImageLookup = (key: SpriteKey) => CanvasImageSource | null;

export const WALK_FRAME_KEYS: readonly PlayerSpriteKey[] = [
  'player_walk_0',
  'player_walk_1',
  'player_walk_2',
  'player_walk_3',
  'player_walk_4',
  'player_walk_5',
  'player_walk_6',
  'player_walk_7',
] as const;

export const SPRITE_SPECS: Record<SpriteKey, SpriteSpec> = {
  player_idle: {
    key: 'player_idle',
    url: new URL('../../assets/sprites/player_idle.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_move: {
    key: 'player_move',
    url: new URL('../../assets/sprites/player_move.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_attack: {
    key: 'player_attack',
    url: new URL('../../assets/sprites/player_attack.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_cast: {
    key: 'player_cast',
    url: new URL('../../assets/sprites/player_cast.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_dodge: {
    key: 'player_dodge',
    url: new URL('../../assets/sprites/player_dodge.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_hit: {
    key: 'player_hit',
    url: new URL('../../assets/sprites/player_hit.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_0: {
    key: 'player_walk_0',
    url: new URL('../../assets/sprites/player_walk_0.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_1: {
    key: 'player_walk_1',
    url: new URL('../../assets/sprites/player_walk_1.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_2: {
    key: 'player_walk_2',
    url: new URL('../../assets/sprites/player_walk_2.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_3: {
    key: 'player_walk_3',
    url: new URL('../../assets/sprites/player_walk_3.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_4: {
    key: 'player_walk_4',
    url: new URL('../../assets/sprites/player_walk_4.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_5: {
    key: 'player_walk_5',
    url: new URL('../../assets/sprites/player_walk_5.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_6: {
    key: 'player_walk_6',
    url: new URL('../../assets/sprites/player_walk_6.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  player_walk_7: {
    key: 'player_walk_7',
    url: new URL('../../assets/sprites/player_walk_7.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  weapon_sword: {
    key: 'weapon_sword',
    url: new URL('../../assets/sprites/weapon_sword.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  weapon_bow: {
    key: 'weapon_bow',
    url: new URL('../../assets/sprites/weapon_bow.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  weapon_staff: {
    key: 'weapon_staff',
    url: new URL('../../assets/sprites/weapon_staff.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  weapon_dagger: {
    key: 'weapon_dagger',
    url: new URL('../../assets/sprites/weapon_dagger.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  armor_cloth: {
    key: 'armor_cloth',
    url: new URL('../../assets/sprites/armor_cloth.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  armor_leather: {
    key: 'armor_leather',
    url: new URL('../../assets/sprites/armor_leather.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  armor_chain: {
    key: 'armor_chain',
    url: new URL('../../assets/sprites/armor_chain.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  armor_plate: {
    key: 'armor_plate',
    url: new URL('../../assets/sprites/armor_plate.png', import.meta.url).href,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  },
  monster_skeleton: {
    key: 'monster_skeleton',
    url: new URL('../../assets/sprites/monster_skeleton.png', import.meta.url).href,
    width: 320,
    height: 304,
    footY: 298,
    bodyPixelHeight: 268,
    naturalFacingX: -1,
  },
  monster_plague: {
    key: 'monster_plague',
    url: new URL('../../assets/sprites/monster_plague.png', import.meta.url).href,
    width: 320,
    height: 304,
    footY: 298,
    bodyPixelHeight: 268,
    naturalFacingX: 1,
  },
  monster_cultist: {
    key: 'monster_cultist',
    url: new URL('../../assets/sprites/monster_cultist.png', import.meta.url).href,
    width: 320,
    height: 304,
    footY: 298,
    bodyPixelHeight: 268,
    naturalFacingX: -1,
  },
  monster_bonelord: {
    key: 'monster_bonelord',
    url: new URL('../../assets/sprites/monster_bonelord.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
};

export const ALL_SPRITE_KEYS: readonly SpriteKey[] = Object.keys(SPRITE_SPECS) as SpriteKey[];

const WEAPON_SPRITE_BY_TYPE: Record<WeaponType, PlayerSpriteKey> = {
  SWORD: 'weapon_sword',
  BOW: 'weapon_bow',
  STAFF: 'weapon_staff',
  DAGGER: 'weapon_dagger',
};

const ARMOR_SPRITE_BY_TIER: Record<ArmorMaterialTier, PlayerSpriteKey> = {
  CLOTH: 'armor_cloth',
  LEATHER: 'armor_leather',
  CHAIN: 'armor_chain',
  PLATE: 'armor_plate',
};

export function computeWalkFrameIndex(elapsedTime: number): PlayerWalkFrameIndex {
  const idx = Math.floor(Math.max(0, elapsedTime) * 11.5) % 8;
  return idx as PlayerWalkFrameIndex;
}

export function resolveWeaponSpriteKey(weaponType: WeaponType): PlayerSpriteKey {
  return WEAPON_SPRITE_BY_TYPE[weaponType];
}

export function resolveArmorSpriteKey(armorTier: ArmorMaterialTier): PlayerSpriteKey {
  return ARMOR_SPRITE_BY_TIER[armorTier];
}

export function resolvePlayerSpriteKey(params: {
  animState: CharacterAnimState;
  weaponType: WeaponType;
  armorTier: ArmorMaterialTier;
  hasEquippedWeapon: boolean;
  hasEquippedArmor: boolean;
  elapsedTime: number;
  focusSlot?: 'weapon' | 'armor' | null;
}): PlayerSpriteKey {
  const {
    animState,
    weaponType,
    armorTier,
    hasEquippedWeapon,
    hasEquippedArmor,
    elapsedTime,
    focusSlot = null,
  } = params;

  if (animState === 'DODGE') return 'player_dodge';
  if (animState === 'HIT') return 'player_hit';
  if (animState === 'CAST' || animState === 'LEVEL_UP') return 'player_cast';
  if (animState === 'MOVE') {
    return WALK_FRAME_KEYS[computeWalkFrameIndex(elapsedTime)];
  }
  if (animState === 'ATTACK') {
    return weaponType === 'SWORD' ? 'player_attack' : WEAPON_SPRITE_BY_TYPE[weaponType];
  }

  if (focusSlot === 'weapon') {
    return WEAPON_SPRITE_BY_TYPE[weaponType];
  }
  if (focusSlot === 'armor') {
    return ARMOR_SPRITE_BY_TIER[armorTier];
  }

  if (weaponType !== 'SWORD') {
    return WEAPON_SPRITE_BY_TYPE[weaponType];
  }
  if (hasEquippedArmor) {
    return ARMOR_SPRITE_BY_TIER[armorTier];
  }
  if (hasEquippedWeapon) {
    return 'weapon_sword';
  }
  return 'player_idle';
}

export function resolveEnemySpriteKey(params: {
  actId: number;
  name: string;
  role: EnemyArchetype['role'] | 'BOSS';
  tier: EnemyTier;
}): MonsterSpriteKey {
  const { actId, name, role, tier } = params;
  if (tier === 'ACT_BOSS' || tier === 'MID_BOSS' || role === 'BOSS') {
    return 'monster_bonelord';
  }

  if (
    name.includes('해골') ||
    name.includes('근위') ||
    name.includes('성전사') ||
    name.includes('기마창') ||
    name.includes('파수') ||
    name.includes('기사') ||
    name.includes('검객') ||
    name.includes('투창')
  ) {
    return 'monster_skeleton';
  }

  if (
    name.includes('광신도') ||
    name.includes('강령') ||
    name.includes('마녀') ||
    name.includes('사제') ||
    name.includes('성가') ||
    name.includes('주술') ||
    name.includes('점성') ||
    name.includes('세이렌') ||
    name.includes('암살') ||
    name.includes('왜곡') ||
    name.includes('전령') ||
    name.includes('응시')
  ) {
    return 'monster_cultist';
  }

  if (
    name.includes('부패') ||
    name.includes('역병') ||
    name.includes('구울') ||
    name.includes('산성') ||
    name.includes('수렁') ||
    name.includes('팽창') ||
    name.includes('자폭') ||
    name.includes('파쇄') ||
    name.includes('괴수') ||
    name.includes('거미') ||
    name.includes('망령') ||
    name.includes('추적귀') ||
    name.includes('약탈')
  ) {
    return 'monster_plague';
  }

  if (role === 'CASTER') return 'monster_cultist';
  if (role === 'BOMBER') return 'monster_plague';
  if (actId === 2 || actId === 7) return 'monster_plague';
  if (actId === 3 || actId === 10) return 'monster_cultist';
  if (role === 'CHARGER') return 'monster_plague';
  return 'monster_skeleton';
}

interface CachedSpriteEntry {
  image: HTMLImageElement;
  status: 'loading' | 'ready' | 'error';
}

const spriteCache = new Map<SpriteKey, CachedSpriteEntry>();

function ensureSpriteEntry(key: SpriteKey): CachedSpriteEntry | null {
  if (typeof Image === 'undefined') return null;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const spec = SPRITE_SPECS[key];
  const img = new Image();
  const entry: CachedSpriteEntry = {
    image: img,
    status: 'loading',
  };
  img.onload = () => {
    entry.status = img.naturalWidth > 0 ? 'ready' : 'error';
  };
  img.onerror = () => {
    entry.status = 'error';
  };
  img.src = spec.url;
  if (img.complete && img.naturalWidth > 0) {
    entry.status = 'ready';
  }
  spriteCache.set(key, entry);
  return entry;
}

export function preloadAllSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const key of ALL_SPRITE_KEYS) {
    ensureSpriteEntry(key);
  }
}

export function getLoadedSprite(
  key: SpriteKey,
  customLookup?: SpriteImageLookup
): CanvasImageSource | null {
  if (customLookup) {
    return customLookup(key);
  }
  const entry = ensureSpriteEntry(key);
  if (!entry) return null;
  if (entry.status === 'error') return null;
  if (entry.image.complete && entry.image.naturalWidth > 0) {
    entry.status = 'ready';
    return entry.image;
  }
  if (key.startsWith('player_walk_')) {
    const moveFallback = ensureSpriteEntry('player_move');
    if (moveFallback && moveFallback.status !== 'error' && moveFallback.image.complete && moveFallback.image.naturalWidth > 0) {
      return moveFallback.image;
    }
  }
  return null;
}

let tintScratchCanvas: HTMLCanvasElement | null = null;
let tintScratchCtx: CanvasRenderingContext2D | null = null;

function getTintScratch(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!tintScratchCanvas) {
    tintScratchCanvas = document.createElement('canvas');
    tintScratchCtx = tintScratchCanvas.getContext('2d');
  }
  if (!tintScratchCanvas || !tintScratchCtx) return null;
  if (tintScratchCanvas.width < width || tintScratchCanvas.height < height) {
    tintScratchCanvas.width = Math.max(tintScratchCanvas.width, width);
    tintScratchCanvas.height = Math.max(tintScratchCanvas.height, height);
  }
  return tintScratchCtx;
}

export function drawSpriteWithOptionalTint(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  spec: SpriteSpec,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  tintColor: string | null,
  tintAlpha: number
): void {
  if (!tintColor || tintAlpha <= 0.01) {
    ctx.drawImage(image, destX, destY, destW, destH);
    return;
  }

  const scratch = getTintScratch(spec.width, spec.height);
  if (!scratch || !tintScratchCanvas) {
    ctx.drawImage(image, destX, destY, destW, destH);
    return;
  }

  scratch.save();
  scratch.globalCompositeOperation = 'source-over';
  scratch.clearRect(0, 0, spec.width, spec.height);
  scratch.drawImage(image, 0, 0, spec.width, spec.height);
  scratch.globalCompositeOperation = 'source-atop';
  scratch.globalAlpha = Math.max(0, Math.min(1, tintAlpha));
  scratch.fillStyle = tintColor;
  scratch.fillRect(0, 0, spec.width, spec.height);
  scratch.restore();

  ctx.drawImage(
    tintScratchCanvas,
    0,
    0,
    spec.width,
    spec.height,
    destX,
    destY,
    destW,
    destH
  );
}
