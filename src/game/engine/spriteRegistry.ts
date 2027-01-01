import {
  ArmorMaterialTier,
  CharacterAnimState,
} from '../characterAppearance';
import { EnemyArchetype, EnemyTier, WeaponType } from '../types';

export type PlayerWalkFrameIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PlayerWalkBaseDir = 'FRONT' | 'FRONT_DIAG' | 'SIDE' | 'BACK_DIAG' | 'BACK';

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
  | 'player_walk_back_0'
  | 'player_walk_back_1'
  | 'player_walk_back_2'
  | 'player_walk_back_3'
  | 'player_walk_back_4'
  | 'player_walk_back_5'
  | 'player_walk_back_6'
  | 'player_walk_back_7'
  | 'player_walk_side_0'
  | 'player_walk_side_1'
  | 'player_walk_side_2'
  | 'player_walk_side_3'
  | 'player_walk_side_4'
  | 'player_walk_side_5'
  | 'player_walk_side_6'
  | 'player_walk_side_7'
  | 'player_walk_front_diag_0'
  | 'player_walk_front_diag_1'
  | 'player_walk_front_diag_2'
  | 'player_walk_front_diag_3'
  | 'player_walk_front_diag_4'
  | 'player_walk_front_diag_5'
  | 'player_walk_front_diag_6'
  | 'player_walk_front_diag_7'
  | 'player_walk_back_diag_0'
  | 'player_walk_back_diag_1'
  | 'player_walk_back_diag_2'
  | 'player_walk_back_diag_3'
  | 'player_walk_back_diag_4'
  | 'player_walk_back_diag_5'
  | 'player_walk_back_diag_6'
  | 'player_walk_back_diag_7'
  | 'weapon_sword'
  | 'weapon_bow'
  | 'weapon_staff'
  | 'weapon_dagger'
  | 'armor_cloth'
  | 'armor_leather'
  | 'armor_chain'
  | 'armor_plate';

export type BossSpriteKey =
  | 'boss_act1'
  | 'boss_act2'
  | 'boss_act3'
  | 'boss_act4'
  | 'boss_act5'
  | 'boss_act6'
  | 'boss_act7'
  | 'boss_act8'
  | 'boss_act9'
  | 'boss_act10';

export type RegularMonsterSpriteKey =
  | 'monster_skeleton'
  | 'monster_plague'
  | 'monster_cultist';

export type MonsterSpriteKey =
  | RegularMonsterSpriteKey
  | 'monster_bonelord'
  | BossSpriteKey;

export type FloorTextureKey =
  | 'floor_act1'
  | 'floor_act2'
  | 'floor_act3'
  | 'floor_act4'
  | 'floor_act5'
  | 'floor_act6'
  | 'floor_act7'
  | 'floor_act8'
  | 'floor_act9'
  | 'floor_act10';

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

export interface FloorTextureSpec {
  key: FloorTextureKey;
  url: string;
  width: number;
  height: number;
}

export interface EnemyVisualSpec {
  spriteKey: MonsterSpriteKey;
  scaleMultiplier: number;
  baseTintColor: string | null;
  baseTintAlpha: number;
  isFallbackVariant: boolean;
}

export interface ActFloorVisualSpec {
  actId: number;
  textureKey: FloorTextureKey;
  tileSizeWorld: number;
  darkenColor: string;
  darkenAlpha: number;
  tintColor: string | null;
  tintAlpha: number;
  isFallbackVariant: boolean;
}

export type SpriteImageLookup = (key: SpriteKey) => CanvasImageSource | null;
export type FloorImageLookup = (key: FloorTextureKey) => CanvasImageSource | null;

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

export const WALK_BACK_FRAME_KEYS: readonly PlayerSpriteKey[] = [
  'player_walk_back_0',
  'player_walk_back_1',
  'player_walk_back_2',
  'player_walk_back_3',
  'player_walk_back_4',
  'player_walk_back_5',
  'player_walk_back_6',
  'player_walk_back_7',
] as const;

export const WALK_SIDE_FRAME_KEYS: readonly PlayerSpriteKey[] = [
  'player_walk_side_0',
  'player_walk_side_1',
  'player_walk_side_2',
  'player_walk_side_3',
  'player_walk_side_4',
  'player_walk_side_5',
  'player_walk_side_6',
  'player_walk_side_7',
] as const;

export const WALK_FRONT_DIAG_FRAME_KEYS: readonly PlayerSpriteKey[] = [
  'player_walk_front_diag_0',
  'player_walk_front_diag_1',
  'player_walk_front_diag_2',
  'player_walk_front_diag_3',
  'player_walk_front_diag_4',
  'player_walk_front_diag_5',
  'player_walk_front_diag_6',
  'player_walk_front_diag_7',
] as const;

export const WALK_BACK_DIAG_FRAME_KEYS: readonly PlayerSpriteKey[] = [
  'player_walk_back_diag_0',
  'player_walk_back_diag_1',
  'player_walk_back_diag_2',
  'player_walk_back_diag_3',
  'player_walk_back_diag_4',
  'player_walk_back_diag_5',
  'player_walk_back_diag_6',
  'player_walk_back_diag_7',
] as const;

export const WALK_FRAMES_BY_DIR: Record<PlayerWalkBaseDir, readonly PlayerSpriteKey[]> = {
  FRONT: WALK_FRAME_KEYS,
  FRONT_DIAG: WALK_FRONT_DIAG_FRAME_KEYS,
  SIDE: WALK_SIDE_FRAME_KEYS,
  BACK_DIAG: WALK_BACK_DIAG_FRAME_KEYS,
  BACK: WALK_BACK_FRAME_KEYS,
};

function makePlayerWalkSpriteSpec(key: PlayerSpriteKey, url: string): SpriteSpec {
  return {
    key,
    url,
    width: 288,
    height: 304,
    footY: 298,
    bodyPixelHeight: 262,
    naturalFacingX: 1,
  };
}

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
  player_walk_back_0: makePlayerWalkSpriteSpec(
    'player_walk_back_0',
    new URL('../../assets/sprites/player_walk_back_0.png', import.meta.url).href
  ),
  player_walk_back_1: makePlayerWalkSpriteSpec(
    'player_walk_back_1',
    new URL('../../assets/sprites/player_walk_back_1.png', import.meta.url).href
  ),
  player_walk_back_2: makePlayerWalkSpriteSpec(
    'player_walk_back_2',
    new URL('../../assets/sprites/player_walk_back_2.png', import.meta.url).href
  ),
  player_walk_back_3: makePlayerWalkSpriteSpec(
    'player_walk_back_3',
    new URL('../../assets/sprites/player_walk_back_3.png', import.meta.url).href
  ),
  player_walk_back_4: makePlayerWalkSpriteSpec(
    'player_walk_back_4',
    new URL('../../assets/sprites/player_walk_back_4.png', import.meta.url).href
  ),
  player_walk_back_5: makePlayerWalkSpriteSpec(
    'player_walk_back_5',
    new URL('../../assets/sprites/player_walk_back_5.png', import.meta.url).href
  ),
  player_walk_back_6: makePlayerWalkSpriteSpec(
    'player_walk_back_6',
    new URL('../../assets/sprites/player_walk_back_6.png', import.meta.url).href
  ),
  player_walk_back_7: makePlayerWalkSpriteSpec(
    'player_walk_back_7',
    new URL('../../assets/sprites/player_walk_back_7.png', import.meta.url).href
  ),
  player_walk_side_0: makePlayerWalkSpriteSpec(
    'player_walk_side_0',
    new URL('../../assets/sprites/player_walk_side_0.png', import.meta.url).href
  ),
  player_walk_side_1: makePlayerWalkSpriteSpec(
    'player_walk_side_1',
    new URL('../../assets/sprites/player_walk_side_1.png', import.meta.url).href
  ),
  player_walk_side_2: makePlayerWalkSpriteSpec(
    'player_walk_side_2',
    new URL('../../assets/sprites/player_walk_side_2.png', import.meta.url).href
  ),
  player_walk_side_3: makePlayerWalkSpriteSpec(
    'player_walk_side_3',
    new URL('../../assets/sprites/player_walk_side_3.png', import.meta.url).href
  ),
  player_walk_side_4: makePlayerWalkSpriteSpec(
    'player_walk_side_4',
    new URL('../../assets/sprites/player_walk_side_4.png', import.meta.url).href
  ),
  player_walk_side_5: makePlayerWalkSpriteSpec(
    'player_walk_side_5',
    new URL('../../assets/sprites/player_walk_side_5.png', import.meta.url).href
  ),
  player_walk_side_6: makePlayerWalkSpriteSpec(
    'player_walk_side_6',
    new URL('../../assets/sprites/player_walk_side_6.png', import.meta.url).href
  ),
  player_walk_side_7: makePlayerWalkSpriteSpec(
    'player_walk_side_7',
    new URL('../../assets/sprites/player_walk_side_7.png', import.meta.url).href
  ),
  player_walk_front_diag_0: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_0',
    new URL('../../assets/sprites/player_walk_front_diag_0.png', import.meta.url).href
  ),
  player_walk_front_diag_1: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_1',
    new URL('../../assets/sprites/player_walk_front_diag_1.png', import.meta.url).href
  ),
  player_walk_front_diag_2: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_2',
    new URL('../../assets/sprites/player_walk_front_diag_2.png', import.meta.url).href
  ),
  player_walk_front_diag_3: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_3',
    new URL('../../assets/sprites/player_walk_front_diag_3.png', import.meta.url).href
  ),
  player_walk_front_diag_4: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_4',
    new URL('../../assets/sprites/player_walk_front_diag_4.png', import.meta.url).href
  ),
  player_walk_front_diag_5: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_5',
    new URL('../../assets/sprites/player_walk_front_diag_5.png', import.meta.url).href
  ),
  player_walk_front_diag_6: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_6',
    new URL('../../assets/sprites/player_walk_front_diag_6.png', import.meta.url).href
  ),
  player_walk_front_diag_7: makePlayerWalkSpriteSpec(
    'player_walk_front_diag_7',
    new URL('../../assets/sprites/player_walk_front_diag_7.png', import.meta.url).href
  ),
  player_walk_back_diag_0: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_0',
    new URL('../../assets/sprites/player_walk_back_diag_0.png', import.meta.url).href
  ),
  player_walk_back_diag_1: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_1',
    new URL('../../assets/sprites/player_walk_back_diag_1.png', import.meta.url).href
  ),
  player_walk_back_diag_2: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_2',
    new URL('../../assets/sprites/player_walk_back_diag_2.png', import.meta.url).href
  ),
  player_walk_back_diag_3: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_3',
    new URL('../../assets/sprites/player_walk_back_diag_3.png', import.meta.url).href
  ),
  player_walk_back_diag_4: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_4',
    new URL('../../assets/sprites/player_walk_back_diag_4.png', import.meta.url).href
  ),
  player_walk_back_diag_5: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_5',
    new URL('../../assets/sprites/player_walk_back_diag_5.png', import.meta.url).href
  ),
  player_walk_back_diag_6: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_6',
    new URL('../../assets/sprites/player_walk_back_diag_6.png', import.meta.url).href
  ),
  player_walk_back_diag_7: makePlayerWalkSpriteSpec(
    'player_walk_back_diag_7',
    new URL('../../assets/sprites/player_walk_back_diag_7.png', import.meta.url).href
  ),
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
  boss_act1: {
    key: 'boss_act1',
    url: new URL('../../assets/sprites/boss_act1.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: 1,
  },
  boss_act2: {
    key: 'boss_act2',
    url: new URL('../../assets/sprites/boss_act2.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act3: {
    key: 'boss_act3',
    url: new URL('../../assets/sprites/boss_act3.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act4: {
    key: 'boss_act4',
    url: new URL('../../assets/sprites/boss_act4.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act5: {
    key: 'boss_act5',
    url: new URL('../../assets/sprites/boss_act5.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: 1,
  },
  boss_act6: {
    key: 'boss_act6',
    url: new URL('../../assets/sprites/boss_act6.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act7: {
    key: 'boss_act7',
    url: new URL('../../assets/sprites/boss_act7.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act8: {
    key: 'boss_act8',
    url: new URL('../../assets/sprites/boss_act8.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
  boss_act9: {
    key: 'boss_act9',
    url: new URL('../../assets/sprites/boss_act9.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: 1,
  },
  boss_act10: {
    key: 'boss_act10',
    url: new URL('../../assets/sprites/boss_act10.png', import.meta.url).href,
    width: 384,
    height: 384,
    footY: 376,
    bodyPixelHeight: 352,
    naturalFacingX: -1,
  },
};

export const FLOOR_TEXTURE_SPECS: Record<FloorTextureKey, FloorTextureSpec> = {
  floor_act1: {
    key: 'floor_act1',
    url: new URL('../../assets/sprites/floor_act1.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act2: {
    key: 'floor_act2',
    url: new URL('../../assets/sprites/floor_act2.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act3: {
    key: 'floor_act3',
    url: new URL('../../assets/sprites/floor_act3.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act4: {
    key: 'floor_act4',
    url: new URL('../../assets/sprites/floor_act4.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act5: {
    key: 'floor_act5',
    url: new URL('../../assets/sprites/floor_act5.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act6: {
    key: 'floor_act6',
    url: new URL('../../assets/sprites/floor_act6.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act7: {
    key: 'floor_act7',
    url: new URL('../../assets/sprites/floor_act7.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act8: {
    key: 'floor_act8',
    url: new URL('../../assets/sprites/floor_act8.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act9: {
    key: 'floor_act9',
    url: new URL('../../assets/sprites/floor_act9.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
  floor_act10: {
    key: 'floor_act10',
    url: new URL('../../assets/sprites/floor_act10.jpg', import.meta.url).href,
    width: 512,
    height: 512,
  },
};

export const ALL_FLOOR_KEYS: readonly FloorTextureKey[] = Object.keys(
  FLOOR_TEXTURE_SPECS
) as FloorTextureKey[];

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

export interface WalkFrameBlendState {
  frameA: PlayerWalkFrameIndex;
  frameB: PlayerWalkFrameIndex;
  blend: number;
}

export function computeWalkFrameIndex(elapsedTime: number): PlayerWalkFrameIndex {
  const idx = Math.floor(Math.max(0, elapsedTime) * 11.5) % 8;
  return idx as PlayerWalkFrameIndex;
}

export function computeWalkFrameBlendFromPhase(walkPhaseFrames: number): WalkFrameBlendState {
  const wrapped = ((walkPhaseFrames % 8) + 8) % 8;
  const frameA = Math.floor(wrapped) as PlayerWalkFrameIndex;
  const frameB = ((frameA + 1) % 8) as PlayerWalkFrameIndex;
  const rawFrac = wrapped - frameA;
  const blend = rawFrac * rawFrac * (3 - 2 * rawFrac);
  return { frameA, frameB, blend };
}

export function resolveDirectionalWalkSpritePair(
  baseDir: PlayerWalkBaseDir,
  walkPhaseFrames: number
): {
  keyA: PlayerSpriteKey;
  keyB: PlayerSpriteKey;
  blend: number;
} {
  const frames = WALK_FRAMES_BY_DIR[baseDir];
  const { frameA, frameB, blend } = computeWalkFrameBlendFromPhase(walkPhaseFrames);
  return {
    keyA: frames[frameA],
    keyB: frames[frameB],
    blend,
  };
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
  walkPhase?: number;
  baseDir?: PlayerWalkBaseDir;
  focusSlot?: 'weapon' | 'armor' | null;
}): PlayerSpriteKey {
  const {
    animState,
    weaponType,
    armorTier,
    hasEquippedWeapon,
    hasEquippedArmor,
    elapsedTime,
    walkPhase,
    baseDir = 'FRONT',
    focusSlot = null,
  } = params;

  if (animState === 'DODGE') return 'player_dodge';
  if (animState === 'HIT') return 'player_hit';
  if (animState === 'CAST' || animState === 'LEVEL_UP') return 'player_cast';
  if (animState === 'MOVE') {
    const frames = WALK_FRAMES_BY_DIR[baseDir];
    const idx =
      walkPhase !== undefined
        ? (Math.floor(((walkPhase % 8) + 8) % 8) as PlayerWalkFrameIndex)
        : computeWalkFrameIndex(elapsedTime);
    return frames[idx];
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

  if (baseDir !== 'FRONT') {
    return WALK_FRAMES_BY_DIR[baseDir][0];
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

const ACT_BOSS_VISUAL_BY_ACT: Record<number, EnemyVisualSpec> = {
  1: {
    spriteKey: 'boss_act1',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  2: {
    spriteKey: 'boss_act2',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  3: {
    spriteKey: 'boss_act3',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  4: {
    spriteKey: 'boss_act4',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  5: {
    spriteKey: 'boss_act5',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  6: {
    spriteKey: 'boss_act6',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  7: {
    spriteKey: 'boss_act7',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  8: {
    spriteKey: 'boss_act8',
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  9: {
    spriteKey: 'boss_act9',
    scaleMultiplier: 1.02,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
  10: {
    spriteKey: 'boss_act10',
    scaleMultiplier: 1.08,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  },
};

const MID_BOSS_VISUAL_BY_ACT: Record<number, EnemyVisualSpec> = {
  1: {
    spriteKey: 'monster_plague',
    scaleMultiplier: 1.14,
    baseTintColor: '#DC2626',
    baseTintAlpha: 0.48,
    isFallbackVariant: false,
  },
  2: {
    spriteKey: 'monster_cultist',
    scaleMultiplier: 1.14,
    baseTintColor: '#22C55E',
    baseTintAlpha: 0.5,
    isFallbackVariant: false,
  },
  3: {
    spriteKey: 'monster_cultist',
    scaleMultiplier: 1.15,
    baseTintColor: '#F59E0B',
    baseTintAlpha: 0.52,
    isFallbackVariant: false,
  },
  4: {
    spriteKey: 'monster_skeleton',
    scaleMultiplier: 1.16,
    baseTintColor: '#EA580C',
    baseTintAlpha: 0.54,
    isFallbackVariant: false,
  },
  5: {
    spriteKey: 'monster_skeleton',
    scaleMultiplier: 1.15,
    baseTintColor: '#38BDF8',
    baseTintAlpha: 0.55,
    isFallbackVariant: false,
  },
  6: {
    spriteKey: 'monster_skeleton',
    scaleMultiplier: 1.15,
    baseTintColor: '#F43F5E',
    baseTintAlpha: 0.5,
    isFallbackVariant: false,
  },
  7: {
    spriteKey: 'monster_plague',
    scaleMultiplier: 1.15,
    baseTintColor: '#9333EA',
    baseTintAlpha: 0.52,
    isFallbackVariant: false,
  },
  8: {
    spriteKey: 'monster_skeleton',
    scaleMultiplier: 1.16,
    baseTintColor: '#FBBF24',
    baseTintAlpha: 0.54,
    isFallbackVariant: false,
  },
  9: {
    spriteKey: 'monster_cultist',
    scaleMultiplier: 1.16,
    baseTintColor: '#6366F1',
    baseTintAlpha: 0.54,
    isFallbackVariant: false,
  },
  10: {
    spriteKey: 'monster_skeleton',
    scaleMultiplier: 1.18,
    baseTintColor: '#C084FC',
    baseTintAlpha: 0.56,
    isFallbackVariant: false,
  },
};

const ACT_FLOOR_VISUAL_BY_ACT: Record<number, ActFloorVisualSpec> = {
  1: {
    actId: 1,
    textureKey: 'floor_act1',
    tileSizeWorld: 512,
    darkenColor: '#0A090E',
    darkenAlpha: 0.42,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  2: {
    actId: 2,
    textureKey: 'floor_act2',
    tileSizeWorld: 512,
    darkenColor: '#08100C',
    darkenAlpha: 0.16,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  3: {
    actId: 3,
    textureKey: 'floor_act3',
    tileSizeWorld: 512,
    darkenColor: '#0B0A14',
    darkenAlpha: 0.46,
    tintColor: '#312E81',
    tintAlpha: 0.16,
    isFallbackVariant: false,
  },
  4: {
    actId: 4,
    textureKey: 'floor_act4',
    tileSizeWorld: 512,
    darkenColor: '#0D0605',
    darkenAlpha: 0.14,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  5: {
    actId: 5,
    textureKey: 'floor_act5',
    tileSizeWorld: 512,
    darkenColor: '#070E17',
    darkenAlpha: 0.58,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  6: {
    actId: 6,
    textureKey: 'floor_act6',
    tileSizeWorld: 512,
    darkenColor: '#0A070A',
    darkenAlpha: 0.14,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  7: {
    actId: 7,
    textureKey: 'floor_act7',
    tileSizeWorld: 512,
    darkenColor: '#0B0810',
    darkenAlpha: 0.42,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  8: {
    actId: 8,
    textureKey: 'floor_act8',
    tileSizeWorld: 512,
    darkenColor: '#0F0B08',
    darkenAlpha: 0.64,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  9: {
    actId: 9,
    textureKey: 'floor_act9',
    tileSizeWorld: 512,
    darkenColor: '#0A0805',
    darkenAlpha: 0.36,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
  10: {
    actId: 10,
    textureKey: 'floor_act10',
    tileSizeWorld: 512,
    darkenColor: '#06040A',
    darkenAlpha: 0.34,
    tintColor: null,
    tintAlpha: 0,
    isFallbackVariant: false,
  },
};

export function resolveActFloorVisual(actId: number): ActFloorVisualSpec {
  return ACT_FLOOR_VISUAL_BY_ACT[actId] ?? ACT_FLOOR_VISUAL_BY_ACT[1];
}

function resolveRegularMonsterSpriteKey(
  actId: number,
  name: string,
  role: EnemyArchetype['role'] | 'BOSS'
): RegularMonsterSpriteKey {
  if (
    name.includes('해골') ||
    name.includes('근위') ||
    name.includes('성전사') ||
    name.includes('기마창') ||
    name.includes('파수') ||
    name.includes('기사') ||
    name.includes('검객') ||
    name.includes('투창') ||
    name.includes('감시자') ||
    name.includes('선봉장')
  ) {
    return 'monster_skeleton';
  }

  if (
    name.includes('광신도') ||
    name.includes('강령') ||
    name.includes('마녀') ||
    name.includes('사제') ||
    name.includes('심문관') ||
    name.includes('성가') ||
    name.includes('주술') ||
    name.includes('점성') ||
    name.includes('세이렌') ||
    name.includes('암살') ||
    name.includes('왜곡') ||
    name.includes('집행관') ||
    name.includes('전령') ||
    name.includes('응시')
  ) {
    return 'monster_cultist';
  }

  if (
    name.includes('부패') ||
    name.includes('도살자') ||
    name.includes('역병') ||
    name.includes('구울') ||
    name.includes('산성') ||
    name.includes('수렁') ||
    name.includes('팽창') ||
    name.includes('자폭') ||
    name.includes('파쇄') ||
    name.includes('괴수') ||
    name.includes('거미') ||
    name.includes('송곳니') ||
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

export function resolveEnemyVisual(params: {
  actId: number;
  name: string;
  role: EnemyArchetype['role'] | 'BOSS';
  tier: EnemyTier;
}): EnemyVisualSpec {
  const { actId, name, role, tier } = params;
  if (tier === 'ACT_BOSS' || (role === 'BOSS' && tier !== 'MID_BOSS')) {
    return ACT_BOSS_VISUAL_BY_ACT[actId] ?? ACT_BOSS_VISUAL_BY_ACT[1];
  }
  if (tier === 'MID_BOSS') {
    const mapped = MID_BOSS_VISUAL_BY_ACT[actId];
    if (mapped) return mapped;
    return {
      spriteKey: resolveRegularMonsterSpriteKey(actId, name, role),
      scaleMultiplier: 1.15,
      baseTintColor: '#F59E0B',
      baseTintAlpha: 0.5,
      isFallbackVariant: false,
    };
  }
  return {
    spriteKey: resolveRegularMonsterSpriteKey(actId, name, role),
    scaleMultiplier: 1.0,
    baseTintColor: null,
    baseTintAlpha: 0,
    isFallbackVariant: false,
  };
}

export function resolveEnemySpriteKey(params: {
  actId: number;
  name: string;
  role: EnemyArchetype['role'] | 'BOSS';
  tier: EnemyTier;
}): MonsterSpriteKey {
  return resolveEnemyVisual(params).spriteKey;
}

interface CachedSpriteEntry {
  image: HTMLImageElement;
  status: 'loading' | 'ready' | 'error';
}

const spriteCache = new Map<SpriteKey, CachedSpriteEntry>();
const floorCache = new Map<FloorTextureKey, CachedSpriteEntry>();

function ensureFloorEntry(key: FloorTextureKey): CachedSpriteEntry | null {
  if (typeof Image === 'undefined') return null;
  const existing = floorCache.get(key);
  if (existing) return existing;

  const spec = FLOOR_TEXTURE_SPECS[key];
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
  floorCache.set(key, entry);
  return entry;
}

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
  for (const floorKey of ALL_FLOOR_KEYS) {
    ensureFloorEntry(floorKey);
  }
}

export function getLoadedFloorTexture(
  key: FloorTextureKey,
  customLookup?: FloorImageLookup
): CanvasImageSource | null {
  if (customLookup) {
    return customLookup(key);
  }
  const entry = ensureFloorEntry(key);
  if (!entry || entry.status === 'error') return null;
  if (entry.image.complete && entry.image.naturalWidth > 0) {
    entry.status = 'ready';
    return entry.image;
  }
  return null;
}

export function isActFloorTextureReady(actId: number): boolean {
  const floorVisual = resolveActFloorVisual(actId);
  return getLoadedFloorTexture(floorVisual.textureKey) !== null;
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
  tintAlpha: number,
  baseTintColor: string | null = null,
  baseTintAlpha = 0
): void {
  const hasBaseTint = Boolean(baseTintColor && baseTintAlpha > 0.01);
  const hasStatusTint = Boolean(tintColor && tintAlpha > 0.01);

  if (!hasBaseTint && !hasStatusTint) {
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

  if (hasBaseTint && baseTintColor) {
    const clampedBase = Math.max(0, Math.min(1, baseTintAlpha));
    scratch.globalCompositeOperation = 'color';
    scratch.globalAlpha = clampedBase;
    scratch.fillStyle = baseTintColor;
    scratch.fillRect(0, 0, spec.width, spec.height);

    scratch.globalCompositeOperation = 'destination-in';
    scratch.globalAlpha = 1;
    scratch.drawImage(image, 0, 0, spec.width, spec.height);

    scratch.globalCompositeOperation = 'source-atop';
    scratch.globalAlpha = clampedBase * 0.24;
    scratch.fillStyle = baseTintColor;
    scratch.fillRect(0, 0, spec.width, spec.height);
  }

  if (hasStatusTint && tintColor) {
    scratch.globalCompositeOperation = 'source-atop';
    scratch.globalAlpha = Math.max(0, Math.min(1, tintAlpha));
    scratch.fillStyle = tintColor;
    scratch.fillRect(0, 0, spec.width, spec.height);
  }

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

export interface WeightedSpriteLayer {
  image: CanvasImageSource;
  spec: SpriteSpec;
  weight: number;
  flipX: 1 | -1;
}

export function drawBlendedSpritesWithOptionalTint(
  ctx: CanvasRenderingContext2D,
  layers: readonly WeightedSpriteLayer[],
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  tintColor: string | null,
  tintAlpha: number
): void {
  const active = layers.filter((l) => l.weight > 0.005);
  if (active.length === 0) return;

  const weightSum = active.reduce((acc, l) => acc + l.weight, 0);
  if (weightSum <= 0) return;

  const hasStatusTint = Boolean(tintColor && tintAlpha > 0.01);

  if (active.length === 1 && !hasStatusTint) {
    const only = active[0];
    const effFlip = only.flipX * only.spec.naturalFacingX;
    if (effFlip < 0) {
      ctx.save();
      ctx.translate(destX * 2 + destW, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(only.image, destX, destY, destW, destH);
      ctx.restore();
    } else {
      ctx.drawImage(only.image, destX, destY, destW, destH);
    }
    return;
  }

  const baseSpec = active[0].spec;
  const scratch = getTintScratch(baseSpec.width, baseSpec.height);
  if (!scratch || !tintScratchCanvas) {
    for (const layer of active) {
      const normW = layer.weight / weightSum;
      const effFlip = layer.flipX * layer.spec.naturalFacingX;
      ctx.save();
      ctx.globalAlpha *= normW;
      if (effFlip < 0) {
        ctx.translate(destX * 2 + destW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(layer.image, destX, destY, destW, destH);
      ctx.restore();
    }
    return;
  }

  scratch.save();
  scratch.globalCompositeOperation = 'source-over';
  scratch.globalAlpha = 1;
  scratch.clearRect(0, 0, baseSpec.width, baseSpec.height);

  for (let i = 0; i < active.length; i++) {
    const layer = active[i];
    const normW = layer.weight / weightSum;
    const effFlip = layer.flipX * layer.spec.naturalFacingX;
    scratch.save();
    scratch.globalCompositeOperation = i === 0 ? 'source-over' : 'lighter';
    scratch.globalAlpha = normW;
    if (effFlip < 0) {
      scratch.translate(baseSpec.width, 0);
      scratch.scale(-1, 1);
    }
    scratch.drawImage(layer.image, 0, 0, baseSpec.width, baseSpec.height);
    scratch.restore();
  }

  if (hasStatusTint && tintColor) {
    scratch.globalCompositeOperation = 'source-atop';
    scratch.globalAlpha = Math.max(0, Math.min(1, tintAlpha));
    scratch.fillStyle = tintColor;
    scratch.fillRect(0, 0, baseSpec.width, baseSpec.height);
  }

  scratch.restore();

  ctx.drawImage(
    tintScratchCanvas,
    0,
    0,
    baseSpec.width,
    baseSpec.height,
    destX,
    destY,
    destW,
    destH
  );
}

let floorScratchCanvas: HTMLCanvasElement | null = null;
let floorScratchCtx: CanvasRenderingContext2D | null = null;

export function prepareFloorTileSource(
  image: CanvasImageSource,
  spec: FloorTextureSpec,
  visual: ActFloorVisualSpec
): CanvasImageSource {
  if (!visual.tintColor || visual.tintAlpha <= 0.01 || typeof document === 'undefined') {
    return image;
  }
  if (!floorScratchCanvas) {
    floorScratchCanvas = document.createElement('canvas');
    floorScratchCtx = floorScratchCanvas.getContext('2d');
  }
  if (!floorScratchCanvas || !floorScratchCtx) {
    return image;
  }
  if (floorScratchCanvas.width !== spec.width || floorScratchCanvas.height !== spec.height) {
    floorScratchCanvas.width = spec.width;
    floorScratchCanvas.height = spec.height;
  }

  floorScratchCtx.save();
  floorScratchCtx.globalCompositeOperation = 'source-over';
  floorScratchCtx.clearRect(0, 0, spec.width, spec.height);
  floorScratchCtx.drawImage(image, 0, 0, spec.width, spec.height);

  const clamped = Math.max(0, Math.min(1, visual.tintAlpha));
  floorScratchCtx.globalCompositeOperation = 'color';
  floorScratchCtx.globalAlpha = clamped;
  floorScratchCtx.fillStyle = visual.tintColor;
  floorScratchCtx.fillRect(0, 0, spec.width, spec.height);

  floorScratchCtx.globalCompositeOperation = 'source-over';
  floorScratchCtx.globalAlpha = clamped * 0.16;
  floorScratchCtx.fillStyle = visual.tintColor;
  floorScratchCtx.fillRect(0, 0, spec.width, spec.height);
  floorScratchCtx.restore();

  return floorScratchCanvas;
}
