import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  BUILD_PATH_AURA_SPECS,
  resolveArmorMaterialTier,
  resolveBootStyle,
  resolveCharacterAnimState,
  resolveCharacterAppearance,
  resolveFacingDirection,
  resolveGloveStyle,
  resolveHelmStyle,
  resolveWeaponVisual,
} from './characterAppearance';
import {
  ARCHIVIST_VISUAL_HEIGHT_WORLD,
  MIN_PLAYER_SCREEN_HEIGHT_PX,
  computeBossEncounterSpawn,
  computeCameraTarget,
  computeCameraZoom,
  screenToWorldPoint,
  worldToScreenPoint,
} from './engine/cameraMath';
import {
  ALL_SPRITE_KEYS,
  SPRITE_SPECS,
  WALK_FRAME_KEYS,
  computeWalkFrameIndex,
  resolveEnemySpriteKey,
  resolvePlayerSpriteKey,
} from './engine/spriteRegistry';
import { renderArchivistRig } from './engine/characterRenderer';
import { renderDistinctEnemy } from './engine/entityRenderer';
import { ACTS } from './data/acts';
import { generateEquipmentItem } from './data/items';
import { createStarterProfile } from './progression';
import { EquipmentItem } from './types';

function makeTestItem(overrides: Partial<EquipmentItem>): EquipmentItem {
  return {
    id: 'test_item',
    name: overrides.name ?? '시험용 장비',
    baseName: overrides.baseName ?? '누더기 외투',
    slot: overrides.slot ?? 'armor',
    weaponType: overrides.weaponType,
    rarity: overrides.rarity ?? 'NORMAL',
    itemLevel: overrides.itemLevel ?? 1,
    requiredLevel: overrides.requiredLevel ?? 1,
    implicit: overrides.implicit ?? { label: '기본 방어도 +10', stats: { armor: 10 } },
    affixes: overrides.affixes ?? [],
    uniqueEffectId: overrides.uniqueEffectId,
    corrupted: overrides.corrupted,
  };
}

function createMockCanvasContext(): {
  ctx: CanvasRenderingContext2D;
  drawImageCount: () => number;
  vectorPathCount: () => number;
} {
  let drawImages = 0;
  let vectorPaths = 0;
  const noop = () => {};
  const gradStub = { addColorStop: noop };
  const target: Record<string, unknown> = {
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: () => {
      vectorPaths += 1;
    },
    lineTo: () => {
      vectorPaths += 1;
    },
    quadraticCurveTo: () => {
      vectorPaths += 1;
    },
    arc: noop,
    ellipse: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    fillText: noop,
    strokeText: noop,
    drawImage: () => {
      drawImages += 1;
    },
    createLinearGradient: () => gradStub,
    createRadialGradient: () => gradStub,
    measureText: () => ({ width: 42 }),
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000000',
    strokeStyle: '#000000',
    shadowColor: 'transparent',
    shadowBlur: 0,
    lineWidth: 1,
    lineJoin: 'round',
    lineCap: 'round',
    font: '12px sans-serif',
    textAlign: 'center',
  };
  return {
    ctx: target as unknown as CanvasRenderingContext2D,
    drawImageCount: () => drawImages,
    vectorPathCount: () => vectorPaths,
  };
}

describe('웨이브 3·4 실사 스프라이트·외형·동작·카메라 순수 로직 테스트', () => {
  it('1. 무기 4종(SWORD/BOW/STAFF/DAGGER)과 희귀도 4단계별 색상·광원·입자 외형이 구분된다', () => {
    const normalSword = resolveWeaponVisual(
      makeTestItem({ slot: 'weapon', weaponType: 'SWORD', rarity: 'NORMAL', baseName: '녹슨 양손검' })
    );
    const magicBow = resolveWeaponVisual(
      makeTestItem({ slot: 'weapon', weaponType: 'BOW', rarity: 'MAGIC', baseName: '곡궁' })
    );
    const rareStaff = resolveWeaponVisual(
      makeTestItem({ slot: 'weapon', weaponType: 'STAFF', rarity: 'RARE', baseName: '성당 마법봉' })
    );
    const uniqueDagger = resolveWeaponVisual(
      makeTestItem({
        slot: 'weapon',
        weaponType: 'DAGGER',
        rarity: 'UNIQUE',
        baseName: '독니 크리스',
        uniqueEffectId: 'leech_double',
      })
    );

    assert.equal(normalSword.type, 'SWORD');
    assert.equal(normalSword.equipped, true);
    assert.equal(normalSword.glowColor, null);
    assert.equal(normalSword.hasParticles, false);

    assert.equal(magicBow.type, 'BOW');
    assert.equal(magicBow.glowColor, '#3B82F6');
    assert.equal(magicBow.hasParticles, false);

    assert.equal(rareStaff.type, 'STAFF');
    assert.equal(rareStaff.glowColor, '#FACC15');
    assert.ok(rareStaff.lengthScale > magicBow.lengthScale);

    assert.equal(uniqueDagger.type, 'DAGGER');
    assert.equal(uniqueDagger.hasParticles, true);
    assert.ok(uniqueDagger.particleColor !== null);
    assert.ok(uniqueDagger.lengthScale > rareStaff.lengthScale);
  });

  it('2. 갑옷(천→가죽→사슬→판금) 및 투구·장갑·신발·장신구 장착이 외형 스펙에 즉시 반영된다', () => {
    assert.equal(resolveArmorMaterialTier(null), 'CLOTH');
    assert.equal(
      resolveArmorMaterialTier(makeTestItem({ baseName: '누더기 외투', rarity: 'NORMAL', itemLevel: 1 })),
      'CLOTH'
    );
    assert.equal(
      resolveArmorMaterialTier(makeTestItem({ baseName: '누더기 외투', rarity: 'MAGIC', itemLevel: 2 })),
      'LEATHER'
    );
    assert.equal(
      resolveArmorMaterialTier(makeTestItem({ baseName: '사슬 갑옷', rarity: 'MAGIC', itemLevel: 12 })),
      'CHAIN'
    );
    assert.equal(
      resolveArmorMaterialTier(makeTestItem({ baseName: '성전사 판금', rarity: 'RARE', itemLevel: 24 })),
      'PLATE'
    );

    assert.equal(resolveHelmStyle(null), 'NONE');
    assert.equal(
      resolveHelmStyle(makeTestItem({ slot: 'helm', baseName: '가죽 두건', rarity: 'NORMAL', itemLevel: 1 })),
      'LEATHER_COWL'
    );
    assert.equal(
      resolveHelmStyle(makeTestItem({ slot: 'helm', baseName: '철제 투구', rarity: 'MAGIC', itemLevel: 10 })),
      'IRON_HELM'
    );
    assert.equal(
      resolveHelmStyle(makeTestItem({ slot: 'helm', baseName: '심문관의 면갑', rarity: 'RARE', itemLevel: 18 })),
      'INQUISITOR_MASK'
    );
    assert.equal(
      resolveHelmStyle(makeTestItem({ slot: 'helm', baseName: '심연의 면류관', rarity: 'UNIQUE', itemLevel: 30 })),
      'CROWN'
    );

    assert.equal(resolveGloveStyle(null), 'BARE');
    assert.equal(
      resolveGloveStyle(makeTestItem({ slot: 'gloves', baseName: '철갑 건틀릿', rarity: 'RARE' })),
      'GAUNTLET'
    );
    assert.equal(resolveBootStyle(null), 'WORN');
    assert.equal(
      resolveBootStyle(makeTestItem({ slot: 'boots', baseName: '시공의 장화', rarity: 'UNIQUE' })),
      'WINGED'
    );

    const profile = createStarterProfile();
    profile.equipment.ring = generateEquipmentItem(3, 'RARE', 'RARE', 'ring');
    profile.equipment.amulet = generateEquipmentItem(4, 'ACT_BOSS', 'UNIQUE', 'amulet');
    const appearance = resolveCharacterAppearance(profile);
    assert.equal(appearance.accessories.hasRing, true);
    assert.equal(appearance.accessories.hasAmulet, true);
  });

  it('3. 빌드 길 4종(파쇄자·추적자·원소술사·혈맹자) 아우라와 오른팔 룬 각인 색상이 규칙대로 결정된다', () => {
    const profile = createStarterProfile();

    profile.skillLoadout = {
      LMB: 'heavy_strike',
      RMB: 'whirlwind_slash',
      Q: 'sunder_slam',
      E: 'frost_nova',
      R: 'aegis_ward',
    };
    const crusher = resolveCharacterAppearance(profile);
    assert.equal(crusher.buildAura.path, 'CRUSHER');
    assert.equal(crusher.buildAura.primaryColor, BUILD_PATH_AURA_SPECS.CRUSHER.primaryColor);
    assert.equal(crusher.scarRuneColor, '#F97316');

    profile.skillLoadout = {
      LMB: 'twin_shot',
      RMB: 'rain_of_arrows',
      Q: 'venom_flurry',
      E: 'frost_nova',
      R: 'aegis_ward',
    };
    const tracker = resolveCharacterAppearance(profile);
    assert.equal(tracker.buildAura.path, 'TRACKER');
    assert.equal(tracker.buildAura.primaryColor, '#22C55E');

    profile.skillLoadout = {
      LMB: 'fireball',
      RMB: 'arc_lightning',
      Q: 'frost_nova',
      E: 'heavy_strike',
      R: 'aegis_ward',
    };
    const elementalist = resolveCharacterAppearance(profile);
    assert.equal(elementalist.buildAura.path, 'ELEMENTALIST');
    assert.equal(elementalist.buildAura.primaryColor, '#EF4444');

    profile.skillLoadout = {
      LMB: 'bone_spear',
      RMB: 'blood_rage',
      Q: 'aegis_ward',
      E: 'heavy_strike',
      R: 'fireball',
    };
    const bloodbound = resolveCharacterAppearance(profile);
    assert.equal(bloodbound.buildAura.path, 'BLOODBOUND');
    assert.equal(bloodbound.buildAura.primaryColor, '#991B1B');
  });

  it('4. 캐릭터 조준 방향(좌우 반전·상하 후드/얼굴 그늘)과 8종 동작 상태 우선순위가 정확하다', () => {
    const rightDown = resolveFacingDirection(0.35);
    assert.equal(rightDown.flipX, 1);
    assert.equal(rightDown.vertical, 'FRONT');

    const leftUp = resolveFacingDirection(-Math.PI * 0.75);
    assert.equal(leftUp.flipX, -1);
    assert.equal(leftUp.vertical, 'BACK');

    assert.equal(
      resolveCharacterAnimState({
        isDead: true,
        levelUpTimer: 1,
        dodgeTimer: 0.2,
        hitFlashTimer: 0.2,
        castAnimTimer: 0.2,
        attackAnimTimer: 0.2,
        moveSpeedRatio: 1,
      }),
      'DEATH'
    );
    assert.equal(
      resolveCharacterAnimState({
        isDead: false,
        levelUpTimer: 0,
        dodgeTimer: 0.2,
        hitFlashTimer: 0.2,
        castAnimTimer: 0.2,
        attackAnimTimer: 0.2,
        moveSpeedRatio: 1,
      }),
      'DODGE'
    );
    assert.equal(
      resolveCharacterAnimState({
        isDead: false,
        levelUpTimer: 0,
        dodgeTimer: 0,
        hitFlashTimer: 0,
        castAnimTimer: 0,
        attackAnimTimer: 0.15,
        moveSpeedRatio: 0.8,
      }),
      'ATTACK'
    );
    assert.equal(
      resolveCharacterAnimState({
        isDead: false,
        levelUpTimer: 0,
        dodgeTimer: 0,
        hitFlashTimer: 0,
        castAnimTimer: 0.2,
        attackAnimTimer: 0,
        moveSpeedRatio: 0,
      }),
      'CAST'
    );
    assert.equal(
      resolveCharacterAnimState({
        isDead: false,
        levelUpTimer: 0,
        dodgeTimer: 0,
        hitFlashTimer: 0,
        castAnimTimer: 0,
        attackAnimTimer: 0,
        moveSpeedRatio: 0.65,
      }),
      'MOVE'
    );
    assert.equal(
      resolveCharacterAnimState({
        isDead: false,
        levelUpTimer: 0,
        dodgeTimer: 0,
        hitFlashTimer: 0,
        castAnimTimer: 0,
        attackAnimTimer: 0,
        moveSpeedRatio: 0,
      }),
      'IDLE'
    );
  });

  it('5. 카메라 줌(폰 포함 플레이어 화면 높이 72px 이상 보장) 및 보스 조우 스폰 화면 내 동시 노출 검증', () => {
    for (const [vw, vh] of [
      [1440, 900],
      [1280, 720],
      [390, 844],
      [375, 667],
    ]) {
      const zoom = computeCameraZoom(vw, vh);
      const charHeightPx = ARCHIVIST_VISUAL_HEIGHT_WORLD * zoom;
      assert.ok(
        charHeightPx >= MIN_PLAYER_SCREEN_HEIGHT_PX,
        `Viewport ${vw}x${vh} yielded character height ${charHeightPx}px (< ${MIN_PLAYER_SCREEN_HEIGHT_PX}px)`
      );

      const spawn = computeBossEncounterSpawn(1900, 1280);
      const camTarget = computeCameraTarget({
        playerX: spawn.player.x,
        playerY: spawn.player.y,
        bossPos: spawn.boss,
        viewW: vw,
        viewH: vh,
        zoom,
      });
      const cam = {
        camX: camTarget.x,
        camY: camTarget.y,
        zoom,
        viewW: vw,
        viewH: vh,
        shakeX: 0,
        shakeY: 0,
      };
      const playerScreen = worldToScreenPoint(spawn.player.x, spawn.player.y, cam);
      const bossScreen = worldToScreenPoint(spawn.boss.x, spawn.boss.y, cam);

      assert.ok(bossScreen.y > 75 && bossScreen.y < vh - 120, `Boss offscreen on ${vw}x${vh}: ${bossScreen.y}`);
      assert.ok(playerScreen.y > 100 && playerScreen.y < vh - 110, `Player offscreen on ${vw}x${vh}: ${playerScreen.y}`);

      const roundTrip = screenToWorldPoint(playerScreen.x, playerScreen.y, cam);
      assert.ok(Math.abs(roundTrip.x - spawn.player.x) < 0.01);
      assert.ok(Math.abs(roundTrip.y - spawn.player.y) < 0.01);
    }
  });

  it('6. 실사 스프라이트 26종 파일 존재, 걷기 8프레임 순환, 무기 4종·갑옷 4등급·몬스터 4종 매핑 검증', () => {
    assert.equal(ALL_SPRITE_KEYS.length, 26);
    for (const key of ALL_SPRITE_KEYS) {
      const spec = SPRITE_SPECS[key];
      const diskPath = fileURLToPath(spec.url);
      assert.ok(fs.existsSync(diskPath), `Missing sprite file on disk: ${diskPath}`);
      assert.ok(fs.statSync(diskPath).size > 1024, `Empty sprite file: ${diskPath}`);
    }

    const seenWalkFrames = new Set<string>();
    for (let i = 0; i < 8; i++) {
      const t = i / 11.5 + 0.001;
      assert.equal(computeWalkFrameIndex(t), i);
      const key = resolvePlayerSpriteKey({
        animState: 'MOVE',
        weaponType: 'SWORD',
        armorTier: 'CLOTH',
        hasEquippedWeapon: true,
        hasEquippedArmor: true,
        elapsedTime: t,
      });
      seenWalkFrames.add(key);
    }
    assert.equal(seenWalkFrames.size, WALK_FRAME_KEYS.length);

    for (const [anim, expected] of [
      ['DODGE', 'player_dodge'],
      ['HIT', 'player_hit'],
      ['CAST', 'player_cast'],
      ['ATTACK', 'player_attack'],
    ] as const) {
      assert.equal(
        resolvePlayerSpriteKey({
          animState: anim,
          weaponType: 'SWORD',
          armorTier: 'CLOTH',
          hasEquippedWeapon: true,
          hasEquippedArmor: true,
          elapsedTime: 0,
        }),
        expected
      );
    }

    for (const [wpn, expected] of [
      ['SWORD', 'weapon_sword'],
      ['BOW', 'weapon_bow'],
      ['STAFF', 'weapon_staff'],
      ['DAGGER', 'weapon_dagger'],
    ] as const) {
      assert.equal(
        resolvePlayerSpriteKey({
          animState: 'IDLE',
          weaponType: wpn,
          armorTier: 'PLATE',
          hasEquippedWeapon: true,
          hasEquippedArmor: true,
          elapsedTime: 0,
          focusSlot: 'weapon',
        }),
        expected
      );
    }

    for (const [arm, expected] of [
      ['CLOTH', 'armor_cloth'],
      ['LEATHER', 'armor_leather'],
      ['CHAIN', 'armor_chain'],
      ['PLATE', 'armor_plate'],
    ] as const) {
      assert.equal(
        resolvePlayerSpriteKey({
          animState: 'IDLE',
          weaponType: 'SWORD',
          armorTier: arm,
          hasEquippedWeapon: true,
          hasEquippedArmor: true,
          elapsedTime: 0,
        }),
        expected
      );
    }

    const act1 = ACTS[0];
    const act1Sprites = act1.enemies.map((e) =>
      resolveEnemySpriteKey({ actId: 1, name: e.name, role: e.role, tier: 'NORMAL' })
    );
    assert.ok(act1Sprites.includes('monster_skeleton'));
    assert.ok(act1Sprites.includes('monster_plague'));
    assert.ok(act1Sprites.includes('monster_cultist'));
    assert.equal(
      resolveEnemySpriteKey({
        actId: 1,
        name: act1.actBoss.name,
        role: 'BOSS',
        tier: 'ACT_BOSS',
      }),
      'monster_bonelord'
    );
  });

  it('7. 실사 스프라이트 로딩 성공 시 drawImage 사용 및 로딩 실패 시 벡터 폴백 동작 검증', () => {
    const profile = createStarterProfile();
    const appearance = resolveCharacterAppearance(profile);
    const fakeImg = {} as CanvasImageSource;

    const loadedPlayer = createMockCanvasContext();
    renderArchivistRig(loadedPlayer.ctx, {
      x: 100,
      y: 100,
      aimAngle: 0,
      moveAngle: 0,
      moveSpeedRatio: 0,
      elapsedTime: 0.2,
      animState: 'IDLE',
      attackProgress: 0,
      castProgress: 0,
      dodgeProgress: 0,
      hitProgress: 0,
      deathProgress: 0,
      levelUpProgress: 0,
      drinkTimer: 0,
      drinkFlaskKind: null,
      appearance,
      spriteLookup: () => fakeImg,
    });
    assert.equal(loadedPlayer.drawImageCount(), 1);
    assert.equal(loadedPlayer.vectorPathCount(), 0);

    const fallbackPlayer = createMockCanvasContext();
    renderArchivistRig(fallbackPlayer.ctx, {
      x: 100,
      y: 100,
      aimAngle: 0,
      moveAngle: 0,
      moveSpeedRatio: 0,
      elapsedTime: 0.2,
      animState: 'IDLE',
      attackProgress: 0,
      castProgress: 0,
      dodgeProgress: 0,
      hitProgress: 0,
      deathProgress: 0,
      levelUpProgress: 0,
      drinkTimer: 0,
      drinkFlaskKind: null,
      appearance,
      spriteLookup: () => null,
    });
    assert.equal(fallbackPlayer.drawImageCount(), 0);
    assert.ok(fallbackPlayer.vectorPathCount() > 10);

    const loadedBoss = createMockCanvasContext();
    renderDistinctEnemy(
      loadedBoss.ctx,
      {
        id: 'boss_1',
        actId: 1,
        name: '뼈군주 말라코르',
        tier: 'ACT_BOSS',
        role: 'BOSS',
        element: 'PHYSICAL',
        x: 300,
        y: 240,
        vx: 0,
        vy: 0,
        radius: 34,
        hp: 500,
        maxHp: 500,
        color: '#D6CFC2',
        accentColor: '#DC2626',
        modifiers: [],
        hitFlash: 0,
        slowTimer: 0,
        phase: 1,
        chargeActive: false,
        spriteLookup: () => fakeImg,
      },
      300,
      400,
      1.0
    );
    assert.equal(loadedBoss.drawImageCount(), 1);

    const fallbackCharger = createMockCanvasContext();
    renderDistinctEnemy(
      fallbackCharger.ctx,
      {
        id: 'mob_1',
        actId: 1,
        name: '부패한 사냥개',
        tier: 'NORMAL',
        role: 'CHARGER',
        element: 'PHYSICAL',
        x: 200,
        y: 200,
        vx: 0,
        vy: 0,
        radius: 14,
        hp: 40,
        maxHp: 40,
        color: '#8C4E4E',
        accentColor: '#8C4E4E',
        modifiers: [],
        hitFlash: 0,
        slowTimer: 0,
        phase: 1,
        chargeActive: false,
        spriteLookup: () => null,
      },
      260,
      200,
      0.5
    );
    assert.equal(fallbackCharger.drawImageCount(), 0);
    assert.ok(fallbackCharger.vectorPathCount() >= 4);
  });
});
