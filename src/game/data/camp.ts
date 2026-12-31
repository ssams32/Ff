import { CampaignProgress, PlayerProfile, SkillId } from '../types';
import { SKILL_SLOT_ORDER } from './skills';

export type CampPhase =
  | 'ACT1_EARLY'
  | 'ACT3_4_TURN'
  | 'ACT7_CONFLICT'
  | 'ACT8_TRUTH'
  | 'ENDING';

export type CampNpcId = 'martha' | 'bram' | 'sera' | 'odo' | 'rine';

export interface CampNpc {
  id: CampNpcId;
  name: string;
  role: string;
  visualDetail: string;
  defaultTitle: string;
  lines: Partial<Record<CampPhase, string>>;
}

export const CAMP_NPCS: readonly CampNpc[] = [
  {
    id: 'martha',
    name: '종지기 마르타',
    role: '퀘스트·액트 안내',
    visualDetail: '30년째 끊어진 종줄의 해진 삼베 끝자락을 손가락으로 매만지는 노파',
    defaultTitle: '기록관님',
    lines: {
      ACT1_EARLY: '오른팔의 그 검은 그을음을 보니, 기어이 절벽을 기어 올라오셨군요. 녹슨 종줄은 제가 쥐고 있을 테니, 기록관님은 흩어진 이름들을 거두어 주십시오.',
      ACT3_4_TURN: '루시안 대주교의 황금 가면이 깨졌는데도 종탑의 쇠종은 아직 먹먹하기만 합니다. 남의 누명을 벗기는 것보다, 기록관님 스스로의 기억을 마주하는 게 더 시리실 겁니다.',
      ACT7_CONFLICT: '브람이 모루를 치며 노려보더라도 탓하지 마십시오, 저 아이는 타버린 책장만 보았지 기록관님의 타버린 손은 보지 못했습니다. 저는 그날 밤 대서고의 불빛이 누구를 살리려던 색이었는지 기억합니다.',
      ACT8_TRUTH: '황제의 금박이 벗겨지고 나서야 사람들이 기록관님의 빈 이름을 이해하는군요. 이제 두 페이지 남았습니다… 무저갱 아래에서 우는 것들에게도 마지막 장례를 치러 주십시오.',
      ENDING: '서른 해 만에 당긴 종줄에 손바닥이 다 까졌지만, 쇳소리가 이리 맑았던 적은 처음입니다. 성유물함 밑바닥에서 아직 헤매는 무명씨들이 다 올라올 때까지, 이 종은 멈추지 않을 겁니다.',
    },
  },
  {
    id: 'bram',
    name: '대장장이 브람',
    role: '제작·강화·수리',
    visualDetail: '스승 이그니투스의 화인이 찍힌 가죽 앞치마, 수리한 무기마다 무명씨 표식을 새김',
    defaultTitle: '추방자',
    lines: {
      ACT1_EARLY: '이름 없는 검은 그냥 쇳덩이에 불과해, 휘두르는 놈의 손목만 갉아먹지. 이리 내놔 봐, 이 빠진 칼날에 죽은 놈들의 한이라도 벼려 넣어 줄 테니까.',
      ACT3_4_TURN: '…스승님의 용광로에서 건져 온 무쇠에서, 오랜만에 피비린내 대신 깨끗한 숯 냄새가 나는군. 비겁하게 도망친 제자 대신 스승님의 망치를 멈춰 줘서 고맙다, 추방자.',
      ACT7_CONFLICT: '네놈이 그날 밤 서고에 불을 질렀다고? 내 스승님이 제 심장을 용광로에 던지며 미쳐간 게 다 네놈의 그 더러운 손 때문이었단 말이냐! 당장 내 모루 앞에서 꺼져… 지금 망치를 쥐면 네 머리통을 깰지도 모르니까.',
      ACT8_TRUTH: '…면목 없다. 스승님이 용광로 불씨로 코팅해 날려 보냈다는 그 각인 조각들을, 그날 밤 네가 팔이 타 들어가며 찢어 넘겼던 거였군. 내 평생 가장 단단한 강철로 빚어 줄 테니, 이 망치로 네 빚을 갚게 해 다오.',
      ENDING: '네가 끝내 자기 이름을 버리고 빈칸으로 남았으니, 네가 쥐는 검의 이름도 영원히 공란으로 남겨 두겠다. 닳으면 언제든 가져와, 네 순례가 끝나는 날까지 내 풀무도 식지 않을 테니.',
    },
  },
  {
    id: 'sera',
    name: '약초상 세라',
    role: '포션·회복·저항',
    visualDetail: '왼손 끝부터 팔목까지 푸른 역병 반점, 늘 붕대로 감고 약초 절구에서 재와 뿌리를 빻음',
    defaultTitle: '추방자',
    lines: {
      ACT1_EARLY: '밖에서 마주치는 것들을 너무 미워하며 베지 마세요. 썩지 못해 살갗이 짓무른 채로 자기 이름을 찾아 헤매는, 그저 아픈 사람들이에요.',
      ACT3_4_TURN: '늪에서 불어오던 단내 나는 독안개가 걷혔어요… 내 팔목의 푸른 반점도 오늘부터는 더 번지지 않네요. 베스페라 님도 이제야 차가운 진흙 속에서 숨을 고르시겠죠.',
      ACT7_CONFLICT: '사람들이 당신을 방화자라 손가락질해도, 전 약초꾼이라 상처를 보면 알아요. 남을 해치려 불을 지른 사람의 팔에는, 무언가를 끝까지 끌어안다 생긴 그런 모양의 화상이 남지 않거든요.',
      ACT8_TRUTH: '수십만 명의 수명을 빨아먹던 황제의 썩은 살을 도려내려, 당신 스스로 인두가 되셨던 거군요. 가장 쓴 진통제를 달여 두었어요… 무저갱으로 내려가기 전에 화상 입은 팔부터 적시고 가세요.',
      ENDING: '하늘에서 따뜻한 재가 눈처럼 내리던 날, 제 붕대 아래 썩어가던 살점도 깨끗한 흉터로 아물었어요. 성유물함의 차가운 방들을 돌다 지치면 언제든 오세요, 따뜻한 약차를 끓여 둘게요.',
    },
  },
  {
    id: 'odo',
    name: '밀수꾼 오도',
    role: '상점·도박성 거래',
    visualDetail: '외투 속에 옛 대서고 하급 기록관의 부러진 청동 펜촉을 숨기고 주사위처럼 굴림',
    defaultTitle: '추방자',
    lines: {
      ACT1_EARLY: '난파선에서 건진 물건엔 주인이 없지, 이름표가 바닷물에 다 녹아버렸거든. 돈이 모자라면 외상으로 가져가라고… 왜냐고? 그냥 당신의 그 타버린 손목이 낯익어서 그래.',
      ACT3_4_TURN: '솔라리스의 사제놈들이 내 목에도 올가미를 걸려 했었지, 서른 해 전 대서고 뒷문으로 도망친 쥐새끼를 찾는다면서. 폭풍 치는 해안선까지 쓸어버렸으니 이제 밤잠 좀 자겠군, 고마워… 수석님.',
      ACT7_CONFLICT: '브람 앞에서는 입 다물고 있었지만, 난 알고 있었어. 재의 밤에 서고 복도에서 불타는 붓을 쥔 당신을 보고… 무서워서 먹물 병을 떨어뜨리고 도망친 하급 서기가 바로 나였으니까.',
      ACT8_TRUTH: '테오 녀석은 당신을 원망하며 심연으로 걸어 들어갔고, 난 겁에 질려 해안가로 도망쳤는데… 당신 혼자 그 불구덩이에서 책장을 찢고 있었던 거였군. 창고에 숨겨둔 제국 황실 유물까지 전부 풀었어, 값 따위는 받지 않겠다.',
      ENDING: '서른 해 동안 품속에 숨기고 다니던 부러진 청동 펜촉을 어제 리네에게 줬어. 난 상인으로 남을 테니, 성유물함 미궁에서 건져 올리는 묵직한 유품들은 내 좌판에 맡기라고.',
    },
  },
  {
    id: 'rine',
    name: '아이 기록관 리네',
    role: "도감 '성약의 서'·엔드게임 안내",
    visualDetail: '먹물 묻은 작은 손, 무릎 위 양피지 사본',
    defaultTitle: '아저씨',
    lines: {
      ACT1_EARLY: '아저씨가 밖에서 이름을 하나씩 주워 올 때마다, 제 양피지 위에서 먹물이 따뜻하게 말라요. 글씨를 잃어버리셨어도 괜찮아요, 아저씨가 입모양으로만 말해도 제가 똑똑히 받아 적을게요.',
      ACT7_CONFLICT: '어른들이 아저씨가 옛날 책을 태웠다고 무서워하며 수군거려요. 하지만 아저씨가 제 옆에서 죽은 사람들의 이름을 부를 때, 한 번도 거짓말을 한 적이 없는걸요.',
      ACT8_TRUTH: '사본의 아홉 페이지가 모두 찼고, 이제 맨 마지막 장만 남았어요. 아저씨… 무저갱 아래에서 아저씨 이름을 되찾아 오시면, 제일 예쁜 글씨로 맨 앞장에 적어 드릴게요.',
      ENDING: '새 성약의 서 첫 줄에는 아자토스를 적었고, 두 번째 줄은 아저씨 몫으로 비워 두었어요. 성유물함 안에서 아직 울고 있는 나머지 이름들도, 아저씨가 데려오는 대로 제가 끝까지 다 적어 줄게요!',
    },
  },
];

export type BuildPath = 'CRUSHER' | 'TRACKER' | 'ELEMENTALIST' | 'BLOODBOUND';

export const BUILD_PATH_LABELS: Record<BuildPath, string> = {
  CRUSHER: '파쇄자',
  TRACKER: '추적자',
  ELEMENTALIST: '원소술사',
  BLOODBOUND: '혈맹자',
};

export interface BuildTitleReaction {
  path: BuildPath;
  title: string;
  skillIds: SkillId[];
  mainNpc: CampNpc['id'];
  mainLines: { greeting: string; service: string };
  subNpc: CampNpc['id'];
  subLine: string;
}

export const BUILD_TITLES: readonly BuildTitleReaction[] = [
  {
    path: 'CRUSHER',
    title: '강철의 손',
    skillIds: ['heavy_strike', 'whirlwind_slash', 'sunder_slam'],
    mainNpc: 'bram',
    mainLines: {
      greeting: '왔는가, 강철의 손! 네 화상 입은 피부에 새긴 전사들의 각인이 망치질 소리처럼 쿵쾅거리는 게 여기까지 들리는군.',
      service: '요령 피우지 않고 망자들의 분노를 정면으로 부수어 주는 그 우직한 칼질… 내 스승님이 제정신이셨다면 네 팔을 보고 무릎을 치셨을 거다.',
    },
    subNpc: 'sera',
    subLine: '갑옷 이음새마다 남의 뼛가루와 재가 박혀 있어요, 강철의 손이여. 아무리 단단한 무쇠라도 매번 부딪히기만 하면 금이 가니, 오늘은 고약부터 바르세요.',
  },
  {
    path: 'TRACKER',
    title: '그림자 인도자',
    skillIds: ['twin_shot', 'rain_of_arrows', 'venom_flurry'],
    mainNpc: 'odo',
    mainLines: {
      greeting: '발소리도 없이 나타나는군, 그림자 인도자. 옛 대서고에서도 사나운 망자가 날뛰면 당신 같은 이들이 어둠 속에서 시위를 당겨 단숨에 재워 주곤 했지.',
      service: '고통을 느끼기도 전에 멀리서 숨통을 끊어 주는 것만큼 자비로운 장례식도 없지. 여기 독병과 화살촉을 따로 빼두었어, 옛 동료의 성의라 생각하라고.',
    },
    subNpc: 'rine',
    subLine: '아저씨 망토에서 찬 밤바람이랑 솔잎 냄새가 나요. 멀리서 화살로 재워 준 사람들의 이름도 잊지 않고 다 기억해 오셨죠?',
  },
  {
    path: 'ELEMENTALIST',
    title: '불씨를 품은 이',
    skillIds: ['fireball', 'arc_lightning', 'frost_nova'],
    mainNpc: 'martha',
    mainLines: {
      greeting: '가까이 오실 때마다 서른 해 전 그날 밤의 탄내가 소매에서 피어오릅니다, 불씨를 품은 이여. 재의 밤을 삼켰던 그 사나운 불길과 서리를 기어이 당신의 흉터 속에 길들이셨군요.',
      service: '망자들을 단숨에 재로 돌려보내는 힘이지만, 부디 조심하십시오. 그 불꽃이 적을 태우고 난 뒤 기록관님의 남은 기억마저 태워버릴까 봐 늘 가슴이 철렁합니다.',
    },
    subNpc: 'bram',
    subLine: '네 오른팔 옆에 서 있으면 내 화덕 불이 초라해 보일 지경이군. 대서고를 녹였다던 원초의 불씨라… 쇳물 달구는 데 쓰면 제격이겠어.',
  },
  {
    path: 'BLOODBOUND',
    title: '피로 적는 이',
    skillIds: ['bone_spear', 'blood_rage', 'aegis_ward'],
    mainNpc: 'sera',
    mainLines: {
      greeting: '제발 손목 좀 보여 주세요, 피로 적는 이여… 또 먹물 대신 당신의 생혈을 흘려 죽은 자들의 뼈를 불러내셨군요.',
      service: '산 자의 피로 망자와 맹세하는 금술은 결국 시전자의 심장을 먼저 말려 죽여요. 당신까지 차가운 시체가 되어 버리면, 누가 남은 이름들을 불러 주나요?',
    },
    subNpc: 'odo',
    subLine: '으스스하군… 당신이 지나간 자리엔 피 냄새를 맡은 망자들의 뼈가 호위병처럼 따라붙는 것 같단 말이야. 대서고 금서 구역에 있던 각인까지 몸에 새길 줄은 몰랐어.',
  },
];

export function getCampPhase(progress: CampaignProgress): CampPhase {
  const cleared = new Set(progress.clearedStages);
  if (progress.reliquaryUnlocked || cleared.has('10:ACT_BOSS')) {
    return 'ENDING';
  }
  if (cleared.has('8:ACT_BOSS')) {
    return 'ACT8_TRUTH';
  }
  if (cleared.has('7:ACT_BOSS')) {
    return 'ACT7_CONFLICT';
  }
  if (cleared.has('3:ACT_BOSS') || progress.highestActUnlocked >= 4) {
    return 'ACT3_4_TURN';
  }
  return 'ACT1_EARLY';
}

export function detectBuildTitle(
  profile: Pick<PlayerProfile, 'skillLoadout' | 'skillSupports'>
): BuildTitleReaction {
  const runeInvested: Record<BuildPath, number> = {
    CRUSHER: 0,
    TRACKER: 0,
    ELEMENTALIST: 0,
    BLOODBOUND: 0,
  };
  const supportOnly: Record<BuildPath, number> = {
    CRUSHER: 0,
    TRACKER: 0,
    ELEMENTALIST: 0,
    BLOODBOUND: 0,
  };

  for (const slot of SKILL_SLOT_ORDER) {
    const skillId = profile.skillLoadout[slot];
    const reaction = BUILD_TITLES.find((b) => b.skillIds.includes(skillId));
    if (!reaction) continue;
    const supportsCount = (profile.skillSupports[slot] ?? []).length;
    runeInvested[reaction.path] += 1 + supportsCount;
    supportOnly[reaction.path] += supportsCount;
  }

  const lmbPath =
    BUILD_TITLES.find((b) => b.skillIds.includes(profile.skillLoadout.LMB))?.path ?? 'CRUSHER';

  let best = BUILD_TITLES[0];
  for (const candidate of BUILD_TITLES) {
    const curTotal = runeInvested[candidate.path];
    const bestTotal = runeInvested[best.path];
    if (curTotal > bestTotal) {
      best = candidate;
      continue;
    }
    if (curTotal === bestTotal) {
      const curSup = supportOnly[candidate.path];
      const bestSup = supportOnly[best.path];
      if (curSup > bestSup || (curSup === bestSup && candidate.path === lmbPath)) {
        best = candidate;
      }
    }
  }
  return best;
}

function hasBatchim(word: string): boolean {
  const trimmed = word.trim();
  if (!trimmed) return false;
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

export function substituteBuildTitle(
  text: string,
  defaultTitle: string,
  buildTitle: string
): string {
  if (!defaultTitle || defaultTitle === buildTitle) return text;
  const batchim = hasBatchim(buildTitle);
  const escaped = defaultTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`${escaped}(은|는|이|가|을|를|과|와|여|이여)?`, 'g');

  return text.replace(pattern, (_full, josa: string | undefined) => {
    if (!josa) return buildTitle;
    switch (josa) {
      case '은':
      case '는':
        return `${buildTitle}${batchim ? '은' : '는'}`;
      case '이':
      case '가':
        return `${buildTitle}${batchim ? '이' : '가'}`;
      case '을':
      case '를':
        return `${buildTitle}${batchim ? '을' : '를'}`;
      case '과':
      case '와':
        return `${buildTitle}${batchim ? '과' : '와'}`;
      case '여':
      case '이여':
        return `${buildTitle}${batchim ? '이여' : '여'}`;
      default:
        return `${buildTitle}${josa}`;
    }
  });
}

export interface ResolvedNpcDialogue {
  addressedAs: string;
  primaryLine: string;
  secondaryLine: string | null;
  isConflictPriority: boolean;
}

export function resolveCampNpcDialogue(
  npc: CampNpc,
  phase: CampPhase,
  build: BuildTitleReaction
): ResolvedNpcDialogue {
  const rawPhaseLine = npc.lines[phase] ?? npc.lines.ACT1_EARLY ?? '';

  if (phase === 'ACT7_CONFLICT') {
    return {
      addressedAs: npc.defaultTitle,
      primaryLine: rawPhaseLine,
      secondaryLine: null,
      isConflictPriority: true,
    };
  }

  const substitutedPhaseLine = substituteBuildTitle(
    rawPhaseLine,
    npc.defaultTitle,
    build.title
  );

  if (build.mainNpc === npc.id) {
    const greeting = substituteBuildTitle(
      build.mainLines.greeting,
      npc.defaultTitle,
      build.title
    );
    const service = substituteBuildTitle(
      build.mainLines.service,
      npc.defaultTitle,
      build.title
    );
    if (phase === 'ACT8_TRUTH' || phase === 'ENDING') {
      return {
        addressedAs: build.title,
        primaryLine: substitutedPhaseLine,
        secondaryLine: greeting,
        isConflictPriority: false,
      };
    }
    return {
      addressedAs: build.title,
      primaryLine: greeting,
      secondaryLine: substitutedPhaseLine || service,
      isConflictPriority: false,
    };
  }

  if (build.subNpc === npc.id) {
    const subLine = substituteBuildTitle(build.subLine, npc.defaultTitle, build.title);
    if (phase === 'ACT8_TRUTH' || phase === 'ENDING') {
      return {
        addressedAs: build.title,
        primaryLine: substitutedPhaseLine,
        secondaryLine: subLine,
        isConflictPriority: false,
      };
    }
    return {
      addressedAs: build.title,
      primaryLine: subLine,
      secondaryLine: substitutedPhaseLine,
      isConflictPriority: false,
    };
  }

  return {
    addressedAs: build.title,
    primaryLine: substitutedPhaseLine,
    secondaryLine: null,
    isConflictPriority: false,
  };
}
