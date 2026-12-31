import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  computeActEnemyBaseStats,
  computeMitigatedPlayerDamage,
  computePlayerHitDamage,
  getEligibleRareModifiersForAct,
  getNextCampaignDestination,
} from './combatMath';
import {
  benchCraftItem,
  craftRegalItem,
  craftTransmuteItem,
  generateEquipmentItem,
  generateWaystone,
  getSalvageReward,
} from './data/items';
import { SKILLS, computeSkillManaAndCd } from './data/skills';
import { getActById } from './data/acts';
import {
  applyDeathXpPenalty,
  clearSavedProfile,
  computeAdjustedXp,
  computeDerivedStats,
  createEmptyCodex,
  createStarterProfile,
  grantPlayerXp,
  loadCodex,
  loadProfile,
  saveCodex,
  saveProfile,
  simulateEquipDelta,
  xpRequiredForLevel,
} from './progression';

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

const memoryStorage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: memoryStorage,
  configurable: true,
  writable: true,
});

describe('잿빛 성약 (Ashen Covenant) 핵심 순수 로직 회귀 테스트', () => {
  beforeEach(() => {
    memoryStorage.clear();
  });

  it('1. 플레이어 공격 피해 계산: 스킬 배율·무기 시너지·치명타 배율이 정확히 반영된다', () => {
    const baseStats = {
      baseDamageMin: 20,
      baseDamageMax: 30,
      critChance: 15,
      critMulti: 2.0,
    };

    const normalHit = computePlayerHitDamage({
      stats: baseStats,
      skillMult: 1.5,
      weaponBonus: 1.2,
      damageRoll: 0.5,
      critRollPct: 50,
    });
    assert.equal(normalHit.isCrit, false);
    assert.equal(normalHit.damage, Math.round(25 * 1.5 * 1.2));

    const critHit = computePlayerHitDamage({
      stats: baseStats,
      skillMult: 1.5,
      weaponBonus: 1.2,
      damageRoll: 0.5,
      critRollPct: 10,
    });
    assert.equal(critHit.isCrit, true);
    assert.equal(critHit.damage, Math.round(25 * 1.5 * 1.2 * 2.0));
  });

  it('2. 완벽한 회피(Just Dodge) 활성 시 치명타 확률 +45% 보너스가 적용된다', () => {
    const stats = {
      baseDamageMin: 40,
      baseDamageMax: 40,
      critChance: 10,
      critMulti: 1.5,
    };

    const withoutPerfect = computePlayerHitDamage({
      stats,
      skillMult: 1.0,
      perfectDodgeActive: false,
      damageRoll: 0,
      critRollPct: 40,
    });
    assert.equal(withoutPerfect.isCrit, false);
    assert.equal(withoutPerfect.damage, 40);

    const withPerfect = computePlayerHitDamage({
      stats,
      skillMult: 1.0,
      perfectDodgeActive: true,
      damageRoll: 0,
      critRollPct: 40,
    });
    assert.equal(withPerfect.isCrit, true);
    assert.equal(withPerfect.damage, 60);
  });

  it('3. 물리 피격 감쇄: 방어도가 높을수록 피해가 감소하되 최대 감쇄율 75%를 넘지 않는다', () => {
    const profile = createStarterProfile();
    const stats = computeDerivedStats(profile);

    const lowArmor = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'PHYSICAL',
      stats: { ...stats, armor: 50 },
      currentMana: 50,
    });
    const highArmor = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'PHYSICAL',
      stats: { ...stats, armor: 600 },
      currentMana: 50,
    });
    const extremeArmor = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'PHYSICAL',
      stats: { ...stats, armor: 999999 },
      currentMana: 50,
    });

    assert.ok(highArmor.finalHpDamage < lowArmor.finalHpDamage);
    assert.equal(extremeArmor.finalHpDamage, 25);
  });

  it('4. 원소·혼돈 저항 감쇄: 저항 상한(maxResCap) 클램핑과 음수 저항 피해 증폭이 동작한다', () => {
    const stats = computeDerivedStats(createStarterProfile());

    const cappedFire = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'FIRE',
      stats: { ...stats, fireRes: 90, maxResCap: 75 },
      currentMana: 50,
    });
    assert.equal(cappedFire.finalHpDamage, 25);

    const cursedChaos = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'CHAOS',
      stats: { ...stats, chaosRes: -30, maxResCap: 75 },
      currentMana: 50,
    });
    assert.equal(cursedChaos.finalHpDamage, 130);
  });

  it('5. 강철 수호진 및 마나 보호막(mana_shield) 유니크 피해 흡수 규칙을 검증한다', () => {
    const baseStats = computeDerivedStats(createStarterProfile());
    const statsWithManaShield = {
      ...baseStats,
      fireRes: 0,
      uniqueEffects: new Set<'mana_shield'>(['mana_shield']),
    };

    const guarded = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'FIRE',
      stats: statsWithManaShield,
      currentMana: 40,
      aegisWardActive: true,
    });
    // Aegis Ward grants +15% res (85 dmg) * 0.68 = 58 total -> 18% (10) absorbed by mana -> 48 HP dmg
    assert.equal(guarded.manaAbsorbed, 10);
    assert.equal(guarded.finalHpDamage, 48);

    const bloodMagicStats = {
      ...statsWithManaShield,
      keystones: { ...statsWithManaShield.keystones, bloodMagic: true },
    };
    const noManaShieldUnderBloodMagic = computeMitigatedPlayerDamage({
      rawDamage: 100,
      element: 'FIRE',
      stats: bloodMagicStats,
      currentMana: 40,
    });
    assert.equal(noManaShieldUnderBloodMagic.manaAbsorbed, 0);
    assert.equal(noManaShieldUnderBloodMagic.finalHpDamage, 100);
  });

  it('6. 스킬 및 보조 각인 조합: 마나 배율·쿨타임 단축·피해 배율·추가 치명타가 정확히 합산된다', () => {
    const fireball = SKILLS.fireball;
    const base = computeSkillManaAndCd(fireball, [], 1.0);
    const linked = computeSkillManaAndCd(
      fireball,
      ['concentrated_aoe', 'swift_cast'],
      1.25
    );

    assert.equal(base.manaCost, 14);
    assert.ok(linked.manaCost > base.manaCost);
    assert.ok(linked.cooldown < base.cooldown);
    assert.equal(linked.extraCrit, 6);
    assert.ok(linked.damageMult > base.damageMult);
  });

  it('7. 장비 생성기: 지정 슬롯·희귀도 및 유니크 고유 효과를 일관되게 생성한다', () => {
    const rareBoots = generateEquipmentItem(3, 'RARE', 'RARE', 'boots');
    assert.equal(rareBoots.slot, 'boots');
    assert.equal(rareBoots.rarity, 'RARE');
    assert.ok(rareBoots.affixes.length >= 4);
    assert.ok(rareBoots.requiredLevel >= 1);

    const uniqueWeapon = generateEquipmentItem(4, 'ACT_BOSS', 'UNIQUE', 'weapon');
    assert.equal(uniqueWeapon.rarity, 'UNIQUE');
    assert.equal(uniqueWeapon.slot, 'weapon');
    assert.ok(Boolean(uniqueWeapon.uniqueEffectId));
  });

  it('8. 4단계 크래프팅: 일반→마법→희귀 승급과 작업대 확정 각인 교체가 정상 작동한다', () => {
    const normalArmor = generateEquipmentItem(2, 'NORMAL', 'NORMAL', 'armor');
    assert.equal(normalArmor.rarity, 'NORMAL');
    assert.equal(normalArmor.affixes.length, 0);

    const magicArmor = craftTransmuteItem(normalArmor);
    assert.equal(magicArmor.rarity, 'MAGIC');
    assert.ok(magicArmor.affixes.length >= 1 && magicArmor.affixes.length <= 2);

    const prevAffixLabels = magicArmor.affixes.map((a) => a.label);
    const rareArmor = craftRegalItem(magicArmor);
    assert.equal(rareArmor.rarity, 'RARE');
    for (const label of prevAffixLabels) {
      assert.ok(rareArmor.affixes.some((a) => a.label === label));
    }

    const craftedFire = benchCraftItem(rareArmor, 'fire_res');
    assert.equal(craftedFire.affixes.filter((a) => a.crafted).length, 1);
    assert.equal(craftedFire.affixes.find((a) => a.crafted)?.stats.fireRes, 24);

    const craftedChaos = benchCraftItem(craftedFire, 'chaos_res');
    assert.equal(craftedChaos.affixes.filter((a) => a.crafted).length, 1);
    assert.equal(craftedChaos.affixes.find((a) => a.crafted)?.stats.chaosRes, 20);
  });

  it('9. 분해 보상 및 엔드게임 차원석 생성기가 등급·티어 규칙을 준수한다', () => {
    const normalItem = generateEquipmentItem(3, 'NORMAL', 'NORMAL', 'helm');
    const uniqueItem = generateEquipmentItem(5, 'ACT_BOSS', 'UNIQUE', 'weapon');
    const normalReward = getSalvageReward(normalItem);
    const uniqueReward = getSalvageReward(uniqueItem);

    assert.ok(uniqueReward.gold > normalReward.gold);
    assert.equal(uniqueReward.currencies.bloodRelics, 1);

    const clampedHighWs = generateWaystone(99);
    assert.equal(clampedHighWs.tier, 10);
    assert.ok(clampedHighWs.actId >= 1 && clampedHighWs.actId <= 10);
    assert.ok(clampedHighWs.mods.length >= 1 && clampedHighWs.mods.length <= 4);
    assert.ok(clampedHighWs.rarityBonusPct > 40);
  });

  it('10. 경험치 획득·다중 레벨업·레벨 격차 페널티가 정확히 계산된다', () => {
    const starter = createStarterProfile();
    const lv1Need = xpRequiredForLevel(1);
    const lv2Need = xpRequiredForLevel(2);

    const res = grantPlayerXp(starter, lv1Need + lv2Need + 25);
    assert.equal(res.leveledUp, true);
    assert.equal(res.newLevel, 3);
    assert.equal(res.updated.level, 3);
    assert.equal(res.updated.passivePoints, starter.passivePoints + 2);
    assert.equal(res.updated.xp, 25);

    const fullXp = computeAdjustedXp(100, 5, 4);
    const penalizedXp = computeAdjustedXp(100, 15, 1);
    assert.equal(fullXp, 100);
    assert.ok(penalizedXp < fullXp && penalizedXp >= 12);
  });

  it('11. 사망 페널티: 액트 1~5는 5%, 액트 6+ 및 차원석은 10% 손실되며 레벨은 하락하지 않는다', () => {
    const starter = { ...createStarterProfile(), level: 4, xp: 30 };
    const earlyDeath = applyDeathXpPenalty(starter, 2, false);
    assert.equal(earlyDeath.xpLostPct, 5);
    assert.equal(earlyDeath.updated.level, 4);
    assert.equal(earlyDeath.updated.xp, 0);
    assert.equal(earlyDeath.updated.totalDeaths, 1);

    const richXpProfile = { ...createStarterProfile(), level: 10, xp: 5000 };
    const lateDeath = applyDeathXpPenalty(richXpProfile, 7, false);
    assert.equal(lateDeath.xpLostPct, 10);
    assert.ok(lateDeath.xpLost > 0);
    assert.equal(lateDeath.updated.xp, 5000 - lateDeath.xpLost);
  });

  it('12. 파생 스탯·키스톤·심연 저주·도감 유산 및 장비 비교 시뮬레이션 검증', () => {
    const profile = createStarterProfile();
    profile.unlockedNodes = [
      'origin',
      'ks_blood_magic',
      'ks_iron_reflexes',
      'ks_elemental_overload',
    ];
    profile.progress.act5CurseActive = true;

    const codex = {
      ...createEmptyCodex(),
      discoveredUniques: ['잿불의 심판자', '피의 갈망자'],
      defeatedBosses: ['a1_mid', 'a1_boss', 'a2_mid'],
    };

    const stats = computeDerivedStats(profile, codex);
    assert.equal(stats.maxMana, 0);
    assert.equal(stats.evasion, 0);
    assert.equal(stats.critMulti, 1.35);
    assert.equal(stats.cursePenalty, 20);
    assert.equal(stats.legacyDamageBonusPct, 3);
    assert.equal(stats.legacyRarityBonusPct, 6);

    const strongRing = benchCraftItem(
      generateEquipmentItem(5, 'RARE', 'RARE', 'ring'),
      'max_hp'
    );
    const delta = simulateEquipDelta(profile, strongRing, codex);
    assert.ok(delta.hpDelta > 0);
  });

  it('13. 캠페인 스테이지 전환: 관문 순서 및 액트 넘어감, 액트 10 종료 판정이 정확하다', () => {
    assert.deepEqual(getNextCampaignDestination(1, 'OUTSKIRTS'), {
      actId: 1,
      stage: 'MID_BOSS',
      isCampaignEnd: false,
    });
    assert.deepEqual(getNextCampaignDestination(1, 'ACT_BOSS'), {
      actId: 2,
      stage: 'OUTSKIRTS',
      isCampaignEnd: false,
    });
    assert.deepEqual(getNextCampaignDestination(10, 'ACT_BOSS'), {
      actId: 10,
      stage: 'ACT_BOSS',
      isCampaignEnd: true,
    });
  });

  it('14. 저장 및 불러오기 직렬화: 프로필·도감 왕복 보존 및 손상 데이터 자동 복구 검증', () => {
    assert.equal(loadProfile(), null);

    const profile = createStarterProfile();
    profile.level = 7;
    profile.gold = 940;
    profile.currentAct = 2;
    profile.currentStage = 'DEPTHS';
    profile.progress.highestActUnlocked = 2;
    saveProfile(profile);

    const loaded = loadProfile();
    assert.ok(loaded !== null);
    assert.equal(loaded.level, 7);
    assert.equal(loaded.gold, 940);
    assert.equal(loaded.currentAct, 2);
    assert.equal(loaded.currentStage, 'DEPTHS');

    // Corrupted partial payload recovery
    localStorage.setItem(
      'ashen_covenant_save_v1',
      JSON.stringify({
        level: 3,
        unlockedNodes: ['non_existent_node'],
        equipment: {},
        flasks: [],
        currentAct: 99,
        currentStage: 'INVALID_STAGE',
        progress: { highestActUnlocked: 2, clearedStages: ['10:ACT_BOSS'] },
      })
    );
    const recovered = loadProfile();
    assert.ok(recovered !== null);
    assert.ok(recovered.unlockedNodes.includes('origin'));
    assert.equal(recovered.flasks.length, 4);
    assert.equal(recovered.currentAct, 2);
    assert.equal(recovered.currentStage, 'OUTSKIRTS');
    assert.equal(recovered.progress.reliquaryUnlocked, true);

    saveCodex({
      discoveredUniques: ['사신의 현'],
      defeatedBosses: ['a1_boss'],
      reliquaryClears: 2,
      highestWaystoneTier: 4,
    });
    const codex = loadCodex();
    assert.deepEqual(codex.discoveredUniques, ['사신의 현']);
    assert.equal(codex.highestWaystoneTier, 4);

    clearSavedProfile();
    assert.equal(loadProfile(), null);
  });

  it('15. 액트 1 초보자 밸런스 불변식: 초기 추방자가 첫 액트를 합리적으로 돌파할 수 있다', () => {
    const starter = createStarterProfile();
    const stats = computeDerivedStats(starter);
    const act1 = getActById(1);
    const outskirtsBase = computeActEnemyBaseStats(1, 'OUTSKIRTS');
    const bossBase = computeActEnemyBaseStats(1, 'ACT_BOSS');

    const heavyStrike = computeSkillManaAndCd(
      SKILLS[starter.skillLoadout.LMB],
      starter.skillSupports.LMB,
      stats.attackSpeed
    );
    const avgStrike = computePlayerHitDamage({
      stats,
      skillMult: heavyStrike.damageMult,
      weaponBonus: 1.2,
      damageRoll: 0.5,
      critRollPct: 99,
    });

    // Starter primary melee strike kills Act 1 normal ghoul in 2~3 hits
    const hitsToKillNormal = Math.ceil(outskirtsBase.hp / avgStrike.damage);
    assert.ok(
      hitsToKillNormal <= 3,
      `Expected <= 3 hits to kill Act 1 ghoul, got ${hitsToKillNormal}`
    );

    // Act 1 Final Boss heavy slam does not one-shot a Lv.1 player
    const bossSlamRaw = Math.round(bossBase.dmg * act1.actBoss.damageMultiplier * 1.55);
    const slamTaken = computeMitigatedPlayerDamage({
      rawDamage: bossSlamRaw,
      element: act1.actBoss.element,
      stats,
      currentMana: stats.maxMana,
    });
    assert.ok(
      slamTaken.finalHpDamage < stats.maxHp * 0.45,
      `Act 1 boss slam (${slamTaken.finalHpDamage}) should be < 45% of starter HP (${stats.maxHp})`
    );

    // Act 1 Champions cannot roll sudden death-explosion ('molten') or 'multi_proj'
    const act1Mods = getEligibleRareModifiersForAct(1);
    assert.equal(act1Mods.includes('molten'), false);
    assert.equal(act1Mods.includes('multi_proj'), false);
  });
});
