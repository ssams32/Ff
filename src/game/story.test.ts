import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  ACT_STORY,
  MALEKIS_EXILE_LINE,
  OPENING_LINES,
  getActStory,
  getBossDefeatLines,
  getBossEncounterLine,
} from './data/story';
import {
  BUILD_TITLES,
  CAMP_NPCS,
  detectBuildTitle,
  getCampPhase,
  resolveCampNpcDialogue,
  substituteBuildTitle,
} from './data/camp';
import {
  BOSS_ITEMS,
  MID_BOSS_RELICS,
  SKILL_FLAVOR,
} from './data/itemFlavors';
import { ALL_SKILLS, SKILLS } from './data/skills';
import {
  CURRENCY_META,
  UNIQUE_BLUEPRINTS,
  createFlasksForAct,
  generateEquipmentItem,
  getBossPriorityUniques,
} from './data/items';
import { createStarterProfile } from './progression';

describe('잿빛 성약 웨이브 2 서사·캠프·플레이버 데이터 무결성 테스트', () => {
  it('1. 오프닝 5줄과 액트 1~10 서사 데이터가 모두 존재하며 빈 문자열이 없다', () => {
    assert.equal(OPENING_LINES.length, 5);
    for (const line of OPENING_LINES) {
      assert.ok(line.trim().length > 0);
    }

    assert.equal(ACT_STORY.length, 10);
    for (let actId = 1; actId <= 10; actId++) {
      const entry = ACT_STORY.find((a) => a.actId === actId);
      assert.ok(entry, `Act ${actId} story missing`);
      assert.equal(getActStory(actId), entry);
      assert.ok(entry.introCard.trim().length > 0);
      assert.ok(entry.midBoss.encounter.trim().length > 0);
      assert.ok(entry.midBoss.lastWords.trim().length > 0);
      assert.ok(entry.boss.virtue.trim().length > 0);
      assert.ok(entry.boss.encounter.trim().length > 0);
      assert.ok(entry.boss.lastWords.trim().length > 0);
      assert.ok(entry.boss.exileLine.trim().length > 0);
      assert.ok(entry.codex.trueName.trim().length > 0);
      assert.ok(entry.codex.record.trim().length > 0);

      assert.equal(getBossEncounterLine(actId, 'MID_BOSS'), entry.midBoss.encounter);
      assert.equal(getBossEncounterLine(actId, 'ACT_BOSS'), entry.boss.encounter);
    }
  });

  it('2. 보스·중간보스 처치 시 추방자 대사와 액트 10 말레키스 전용 변주 대사가 정확히 반환된다', () => {
    const act1Mid = getBossDefeatLines(1, 'MID_BOSS');
    assert.equal(act1Mid.exileLine, '…기억하겠다.');

    const act8Boss = getBossDefeatLines(8, 'ACT_BOSS');
    assert.equal(act8Boss.exileLine, '…네 죄까지, 기억하겠다.');

    const act10MidMalekis = getBossDefeatLines(10, 'MID_BOSS');
    assert.equal(act10MidMalekis.exileLine, MALEKIS_EXILE_LINE);
    assert.equal(act10MidMalekis.exileLine, '…미안하다, 테오. 기억하겠다.');

    const act10BossAzathoth = getBossDefeatLines(10, 'ACT_BOSS');
    assert.equal(
      act10BossAzathoth.exileLine,
      '아니. 너도 재가 될 것이다. 그리고 나는 네 이름을 적겠다.'
    );
  });

  it('3. 캠프 NPC 5인 데이터 및 액트 진행 단계(ACT7_CONFLICT·ACT8_TRUTH·ENDING) 전환 검증', () => {
    const ids = CAMP_NPCS.map((n) => n.id);
    assert.deepEqual(ids, ['martha', 'bram', 'sera', 'odo', 'rine']);
    for (const npc of CAMP_NPCS) {
      assert.ok(npc.name.trim().length > 0);
      assert.ok(npc.defaultTitle.trim().length > 0);
      assert.ok((npc.lines.ACT1_EARLY ?? '').trim().length > 0);
      assert.ok((npc.lines.ACT7_CONFLICT ?? '').trim().length > 0);
      assert.ok((npc.lines.ACT8_TRUTH ?? '').trim().length > 0);
      assert.ok((npc.lines.ENDING ?? '').trim().length > 0);
    }

    const baseProgress = createStarterProfile().progress;
    assert.equal(getCampPhase(baseProgress), 'ACT1_EARLY');
    assert.equal(
      getCampPhase({ ...baseProgress, highestActUnlocked: 4, clearedStages: ['3:ACT_BOSS'] }),
      'ACT3_4_TURN'
    );
    assert.equal(
      getCampPhase({ ...baseProgress, highestActUnlocked: 8, clearedStages: ['7:ACT_BOSS'] }),
      'ACT7_CONFLICT'
    );
    assert.equal(
      getCampPhase({
        ...baseProgress,
        highestActUnlocked: 9,
        clearedStages: ['7:ACT_BOSS', '8:ACT_BOSS'],
      }),
      'ACT8_TRUTH'
    );
    assert.equal(
      getCampPhase({
        ...baseProgress,
        highestActUnlocked: 10,
        clearedStages: ['7:ACT_BOSS', '8:ACT_BOSS', '10:ACT_BOSS'],
        reliquaryUnlocked: true,
      }),
      'ENDING'
    );
  });

  it('4. 빌드 호칭 판별, 기본 호칭 동적 치환 및 ACT7_CONFLICT 갈등 대사 최우선 규칙 검증', () => {
    const profile = createStarterProfile();

    profile.skillLoadout = {
      LMB: 'heavy_strike',
      RMB: 'whirlwind_slash',
      Q: 'sunder_slam',
      E: 'frost_nova',
      R: 'aegis_ward',
    };
    const crusher = detectBuildTitle(profile);
    assert.equal(crusher.path, 'CRUSHER');
    assert.equal(crusher.title, '강철의 손');

    profile.skillLoadout = {
      LMB: 'twin_shot',
      RMB: 'rain_of_arrows',
      Q: 'venom_flurry',
      E: 'frost_nova',
      R: 'aegis_ward',
    };
    const tracker = detectBuildTitle(profile);
    assert.equal(tracker.path, 'TRACKER');
    assert.equal(tracker.title, '그림자 인도자');

    profile.skillLoadout = {
      LMB: 'bone_spear',
      RMB: 'blood_rage',
      Q: 'aegis_ward',
      E: 'frost_nova',
      R: 'heavy_strike',
    };
    const bloodbound = detectBuildTitle(profile);
    assert.equal(bloodbound.path, 'BLOODBOUND');
    assert.equal(bloodbound.title, '피로 적는 이');

    assert.equal(
      substituteBuildTitle('아저씨가 밖에서 이름을 주워 온다.', '아저씨', '강철의 손'),
      '강철의 손이 밖에서 이름을 주워 온다.'
    );
    assert.equal(
      substituteBuildTitle('기록관님은 흩어진 이름들을 거두어 주십시오.', '기록관님', '그림자 인도자'),
      '그림자 인도자는 흩어진 이름들을 거두어 주십시오.'
    );

    const bram = CAMP_NPCS.find((n) => n.id === 'bram')!;
    const earlyCrusher = resolveCampNpcDialogue(bram, 'ACT1_EARLY', crusher);
    assert.equal(earlyCrusher.isConflictPriority, false);
    assert.equal(earlyCrusher.addressedAs, '강철의 손');
    assert.equal(earlyCrusher.primaryLine, crusher.mainLines.greeting);

    const conflictCrusher = resolveCampNpcDialogue(bram, 'ACT7_CONFLICT', crusher);
    assert.equal(conflictCrusher.isConflictPriority, true);
    assert.equal(conflictCrusher.primaryLine, bram.lines.ACT7_CONFLICT);
    assert.equal(conflictCrusher.secondaryLine, null);
  });

  it('5. 스킬 12종 플레이버, 보스 장비 20종·중간보스 유품 10종 유니크 풀 및 일반 장비·포션·재화 플레이버 검증', () => {
    assert.equal(ALL_SKILLS.length, 12);
    for (const sk of ALL_SKILLS) {
      assert.equal(sk.flavorText, SKILL_FLAVOR[sk.id]);
      assert.ok(sk.flavorText.trim().length > 0);
    }
    assert.equal(Object.keys(SKILLS).length, 12);
    assert.equal(BUILD_TITLES.flatMap((b) => b.skillIds).length, 12);

    assert.equal(BOSS_ITEMS.length, 20);
    assert.equal(MID_BOSS_RELICS.length, 10);
    assert.equal(UNIQUE_BLUEPRINTS.length, 40);

    for (let actId = 1; actId <= 10; actId++) {
      const bossPool = getBossPriorityUniques(actId, 'ACT_BOSS');
      const midPool = getBossPriorityUniques(actId, 'MID_BOSS');
      assert.equal(bossPool.length, 2, `Act ${actId} should have 2 boss uniques`);
      assert.equal(midPool.length, 1, `Act ${actId} should have 1 mid-boss relic`);
    }

    const priorityNames = new Set(getBossPriorityUniques(4, 'ACT_BOSS').map((u) => u.name));
    let priorityHits = 0;
    for (let i = 0; i < 40; i++) {
      const dropped = generateEquipmentItem(4, 'ACT_BOSS', 'UNIQUE');
      if (priorityNames.has(dropped.name)) priorityHits += 1;
    }
    assert.ok(priorityHits >= 20, `Expected boss priority drops to dominate, got ${priorityHits}/40`);

    const normalEquip = generateEquipmentItem(1, 'NORMAL', 'NORMAL');
    assert.ok(normalEquip.flavorText && normalEquip.flavorText.trim().length > 0);

    const flasks = createFlasksForAct(1);
    for (const fl of flasks) {
      assert.ok(fl.flavorText && fl.flavorText.trim().length > 0);
    }

    for (const meta of Object.values(CURRENCY_META)) {
      assert.ok(meta.flavorText.trim().length > 0);
    }
  });

  it('6. 확정 원문 대사·플레이버 무수정 검증: 초안 파일과 글자 단위로 100% 일치한다', async () => {
    const storyDraftPath = '/home/hatch/workspace/ashen-covenant-story-data-draft.ts';
    const campDraftPath = '/home/hatch/workspace/ashen-covenant-camp-data-draft.ts';
    const itemsDraftPath = '/home/hatch/workspace/ashen-covenant-items-data-draft.ts';

    if (fs.existsSync(storyDraftPath)) {
      const draftStory = await import(storyDraftPath);
      assert.deepEqual(OPENING_LINES, draftStory.OPENING_LINES);
      assert.deepEqual(ACT_STORY, draftStory.ACT_STORY);
      assert.equal(MALEKIS_EXILE_LINE, draftStory.MALEKIS_EXILE_LINE);
    }

    if (fs.existsSync(campDraftPath)) {
      const draftCamp = await import(campDraftPath);
      assert.deepEqual(CAMP_NPCS, draftCamp.CAMP_NPCS);
      assert.deepEqual(BUILD_TITLES, draftCamp.BUILD_TITLES);
    }

    if (fs.existsSync(itemsDraftPath)) {
      const draftItems = await import(itemsDraftPath);
      assert.deepEqual(SKILL_FLAVOR, draftItems.SKILL_FLAVOR);
      assert.deepEqual(BOSS_ITEMS, draftItems.BOSS_ITEMS);
      assert.deepEqual(MID_BOSS_RELICS, draftItems.MID_BOSS_RELICS);
    }
  });
});
