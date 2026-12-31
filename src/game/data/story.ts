import { EnemyTier } from '../types';

export interface BossEncounterLines {
  encounter: string;
  lastWords: string;
}

export interface ActBossStoryLines extends BossEncounterLines {
  virtue: string;
  exileLine: string;
}

export interface ActCodexEntry {
  trueName: string;
  record: string;
}

export interface ActStoryText {
  actId: number;
  introCard: string;
  midBoss: BossEncounterLines;
  boss: ActBossStoryLines;
  codex: ActCodexEntry;
}

export const OPENING_LINES: readonly string[] = [
  '죽은 자가 썩지 않던 땅, 산 자들은 망자의 이름을 적기로 맹세했다.',
  '이름이 기억되는 한 죽음은 평온한 재가 되었으나,',
  '서른 해 전 불타버린 밤, 지워진 이름들이 일제히 무덤을 열고 일어났다.',
  '사람들은 방화자의 이름을 도려내 절벽 너머로 추방했다.',
  '이제 이름 없는 자가, 타버린 맹세의 재를 밟고 돌아온다.',
];

export const ACT_STORY: readonly ActStoryText[] = [
  {
    actId: 1,
    introCard: '무딘 끌 소리가 밤새 멈추지 않는 무덤가. 이름 잃은 뼈들이 한 사람의 이름을 나눠 쓰고 있다.',
    midBoss: {
      encounter: '비켜라, 왕좌에 올릴 뼈가 아직 모자란다. 네 살점도 발라내어 주인의 이름을 새겨 주마.',
      lastWords: '말라코르 전하… 제 팔이, 어느 쪽이 제 팔이었습니까…',
    },
    boss: {
      virtue: '죽음',
      encounter: '이름 없는 시체는 갈 곳을 몰라 산 자의 목을 물어뜯을 뿐이다. 기억되지 못하는 왕은, 뼈로라도 왕좌를 세워 이들을 거두어야 한다.',
      lastWords: '끌을… 놓을 수가 없구나. 내 본래 성씨는… 발렌, 묘지기 말라코르 발렌이었다…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '말라코르 발렌',
      record: '말라코르 발렌 (죽음의 서약자). 망자들이 폭주하자 자기 이름을 시체들의 뼈에 대신 새겨 안식을 주려 했다. 그의 품에서 나온 타다 남은 페이지는 바깥이 아닌 안쪽 여백부터 검게 그을려 있었다.',
    },
  },
  {
    actId: 2,
    introCard: '썩은 물 위로 끊임없이 새살이 돋아나는 수렁. 이곳에서는 죽음조차 병이 되어 금지되었다.',
    midBoss: {
      encounter: '아가, 기침을 참지 말고 이 푸른 고름을 마시렴. 숨이 붙어 있는 한 우리는 아무도 잃지 않는단다.',
      lastWords: '숨이… 멎는군요. 이렇게 따뜻한 것을, 왜 그토록 무서워했을까요…',
    },
    boss: {
      virtue: '생명',
      encounter: '재가 되어 흩어지지 못할 바에야 영원히 맥박이 뛰게 하리라. 보아라, 잘려 나간 목줄기에서 다시 피어나는 이 질긴 생명을.',
      lastWords: '메스를 거두어 다오… 차가운 진흙 속에서, 나도 이제 눈을 감고 싶구나… 치유사 베스페라의 이름으로.',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '베스페라',
      record: '베스페라 (생명의 서약자). 망자가 되지 않기 위해 영원히 썩어가며 살아있는 역병을 택했다. 그녀의 젖은 일지에는 재의 밤 이전부터 누군가 빈민들의 이름을 지워 수명을 추출했다는 기록이 남아 있다.',
    },
  },
  {
    actId: 3,
    introCard: '검은 물이 제단까지 차오른 성당. 잘려 나간 수천 개의 혀 대신 깨진 종만이 바람에 운다.',
    midBoss: {
      encounter: '내 눈꺼풀을 꿰맨 실이 보이느냐, 방화자여. 서른 해 전 네 이름을 도려낸 인두가 아직 식지 않았다.',
      lastWords: '실밥을… 뜯지 마라. 빛을 보면, 내가 누구를 벌했는지 인정해야만 하잖느냐…',
    },
    boss: {
      virtue: '신앙',
      encounter: '방화자여, 화상 입은 팔을 내밀며 무죄라도 구걸하러 왔느냐. 사람들은 진실 따위보다 돌을 던질 악마와 매달릴 검은 태양을 원할 뿐이다.',
      lastWords: '목격자는 내가 꾸몄으나… 서고에 불을 붙인 건 정말 네놈의 손이었다, 수석 기록관… 내 본명은 루시안, 겁쟁이 루시안이다…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '루시안 솔라리스',
      record: '루시안 솔라리스 (신앙의 서약자). 신도들의 이름을 제단에 바쳐 불멸을 탐했고, 아저씨에게 방화자의 낙인을 찍었다. 하지만 그가 마지막으로 남긴 말 때문에 아저씨의 오른팔이 떨리고 있다.',
    },
  },
  {
    actId: 4,
    introCard: '식지 않는 쇳물이 폭포처럼 쏟아지는 대장간. 종이를 믿지 못한 거인이 이름을 강철에 가두고 있다.',
    midBoss: {
      encounter: '도망친 제자는 돌아오지 않는다. 뼈와 무쇠로 빚은 나는 절대 모루 곁을 떠나지 않는다.',
      lastWords: '주인님… 풀무질이… 멈췄습니다…',
    },
    boss: {
      virtue: '창조',
      encounter: '종이는 불타고 먹물은 빗물에 번진다! 내 가슴의 쇳물 속으로 들어오너라, 너희를 부서지지 않는 강철 갑옷으로 기억해 주마!',
      lastWords: '브람이냐… 아니다, 그 아이는 도망쳐서 다행이지… 대장장이 하겐 이그니투스, 이제야 망치를 내려놓는다…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '하겐 이그니투스',
      record: '하겐 이그니투스 (창조의 서약자). 심장을 용광로에 던져 살아있는 무쇠 거인이 되었던 브람 아저씨의 스승님. 아저씨가 피부에 새기는 스킬 각인은, 재의 밤에 누군가 깨끗한 페이지만 찢어 용광로 불씨로 코팅해 날려 보낸 조각들이었다.',
    },
  },
  {
    actId: 5,
    introCard: '눈송이조차 허공에 멈춰 선 얼음 성. 서른 해 전의 저녁 식사가 끝나지 않은 채 왕만 홀로 늙어간다.',
    midBoss: {
      encounter: '발소리를 죽여라, 성안의 아이들이 서른 해째 같은 꿈을 꾸고 있다. 저 성문을 열면 모두가 내일이라는 지옥으로 떨어진다.',
      lastWords: '폐하… 봄이 오면, 얼어붙은 살은 부서지고 맙니다…',
    },
    boss: {
      virtue: '왕권',
      encounter: '보아라, 내 백성은 아무도 죽지 않았고 단 한 명도 잊히지 않았다. 이 투명한 어제를 깨뜨려 피비린내 나는 내일로 끌고 가지 마라.',
      lastWords: '왕비의 손이… 녹으면서 식어가는구나. 북방의 발드릭 3세… 백성들보다 먼저 도망쳐서, 미안하다…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '발드릭 3세',
      record: '발드릭 3세 (왕권의 서약자). 망자들이 성벽을 넘자 성채의 시간을 통째로 얼려버린 왕. 서약자들이 문을 걸어 잠근 건 세상을 지키려던 게 아니라, 그날 밤 서고에서 눈감아주었던 죄책감으로부터 숨기 위해서였다.',
    },
  },
  {
    actId: 6,
    introCard: '난파선 수백 척이 엉겨 붙은 핏빛 절벽. 바다 밑바닥에서 올라오는 거대한 숨결이 파도를 뒤집는다.',
    midBoss: {
      encounter: '선장님을 말리려다 닻에 묶여 가라앉았지. 내 이름표를 본 적 있나, 소금물에 녹아 글자가 안 보여!',
      lastWords: '차가운 바닷물이… 이제야 짠내 대신 재 냄새가 나는군…',
    },
    boss: {
      virtue: '바다',
      encounter: '수평선 너머 해구에서 이름 없는 것들이 파도를 타고 기어 올라온다! 추방자여, 네 목숨을 닻처럼 던져 이 해일을 잠재워라!',
      lastWords: '파도가… 잦아들지 않는구나. 갑판장 에드워드 크라켄본… 항해일지 마지막 줄을, 네가 적어 다오…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '에드워드 크라켄본',
      record: '에드워드 크라켄본 (바다의 서약자). 폭풍을 잠재우려 지나가는 배들을 제물로 바친 노선장. 해안선을 할퀴는 검은 폭풍은 자연재해가 아니라, 대서고 지하 무저갱에서 깨어난 거대한 존재의 거친 숨소리였다.',
    },
  },
  {
    actId: 7,
    introCard: '수억 가닥의 붉은 실이 엉킨 지하 대공동. 끊어진 인연을 자기 손가락에 묶은 여제가 피를 흘린다.',
    midBoss: {
      encounter: '어머니는 세상의 모든 실을 쥐시느라 내 이름은 잊으셨다. 그래도 이 고치 안으로는 한 발짝도 못 들어간다.',
      lastWords: '어머니… 제 손가락에 묶인 실도, 한 번만 당겨 주세요…',
    },
    boss: {
      virtue: '인연',
      encounter: '가엾은 기록관이여, 어찌 남의 이름을 주우며 자기 흉터는 외면하느냐. 네 오른팔을 보아라… 네 인연의 실은 그날 밤 네가 직접 불태워 끊었구나.',
      lastWords: '내 딸 비라의 실이… 바로 내 발밑에 있었구나. 맹인 직조공 엘레나… 이제 물레를 멈추마…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '엘레나 아라크네아',
      record: '엘레나 아라크네아 (인연의 서약자). 모든 망자의 인연을 자기 손에 묶어두려 했던 예언자. 아저씨가 정말로 성약의 서에 불을 질렀다는 사실이 드러났고, 캠프의 브람 아저씨가 망치를 들고 아저씨를 노려보고 있다.',
    },
  },
  {
    actId: 8,
    introCard: '흰 재가 눈처럼 쌓인 황금 황궁. 백성 하나 남지 않은 빈 광장에 황제의 칙령만이 메아리친다.',
    midBoss: {
      encounter: '내 갑옷 안은 텅 비었고 내 이름은 폐하의 옥새 아래 지워졌다. 허나 검을 쥔 근육이 황명을 기억하니, 역적은 물러가라.',
      lastWords: '폐하… 제 이름은 지우셨어도, 제 충성만은… 기억해 주십시오…',
    },
    boss: {
      virtue: '제국',
      encounter: '수만 마리 하루살이의 이름을 적느라 백금 종이를 낭비할 수는 없지 않느냐. 짐이 그들의 수명을 거두어 영원히 제국을 기억하는 것, 그것이 곧 성약의 완성이다!',
      lastWords: '금박이… 벗겨지는구나. 내 살갗에 덧쓴 노예들의 이름이… 내 목을 조른다… 황제 카이우스 아우렐리온이, 어떻게 흙으로…',
      exileLine: '…네 죄까지, 기억하겠다.',
    },
    codex: {
      trueName: '카이우스 아우렐리온',
      record: '카이우스 아우렐리온 (제국의 서약자). 영생을 얻으려 수십만 백성의 이름을 지우고 자기 이름을 덧쓴 만악의 근원. 아저씨는 대륙의 영혼이 황제에게 먹히는 걸 막으려고, 자기 이름과 기억을 불씨로 바쳐 오염된 책장을 태웠던 거였다.',
    },
  },
  {
    actId: 9,
    introCard: '모래알이 하늘로 거슬러 오르는 사막. 부서진 모래시계 위에서 마지막 서약자가 서른 해째 손님을 기다린다.',
    midBoss: {
      encounter: '네가 태웠던 서고의 불길과 사막의 모래로 빚은 시험이다. 네 흉터의 무게를 견디지 못하면 모래알이 되어 흩어지리라.',
      lastWords: '불씨를… 삼키고도 타지 않는군요. 지나가십시오, 열 번째 서약자여…',
    },
    boss: {
      virtue: '망각',
      encounter: '기억을 되찾았구나, 내 오랜 벗이자 열 번째 서약자여. 이제 답하여라, 도려낸 네 이름을 되찾아 인간으로 눈을 감을 것인가, 영원히 빈칸으로 남아 저 무저갱을 재울 것인가.',
      lastWords: '네 대답은 언제나 같구나… 문지기 사제 네크로폴, 서른 해 동안 붙들고 있던 모래시계를 이제 놓아주마…',
      exileLine: '…기억하겠다.',
    },
    codex: {
      trueName: '네크로폴',
      record: '네크로폴 (망각의 서약자). 아저씨의 계획을 유일하게 알고 무저갱의 시간을 서른 해 동안 붙잡아 둔 오랜 벗. 아래쪽에 모인 수백만의 잊힌 원한을 잠재우려면, 성약의 서에 남은 단 하나의 빈칸—아저씨의 원래 자리에 그들의 이름을 적어 넣어야만 한다.',
    },
  },
  {
    actId: 10,
    introCard: '타버린 책장들이 나선형 절벽처럼 꺼져 내린 대서고 최심층. 백지와 먹물의 소용돌이 속에서 기록되지 못한 모든 울음이 깨어난다.',
    midBoss: {
      encounter: '옥좌로 향하는 계단은 수많은 영웅들의 잿더미로 쌓여 있다. 스승님, 그날 밤 당신이 불태운 우리의 맹세 위에서 나를 베어 보십시오.',
      lastWords: '스승님… 붓을 태우신 게 아니라, 저희를 구하려 손을 태우셨던 겁니까… 부기록관 테오, 너무 늦게 깨달았습니다…',
    },
    boss: {
      virtue: '없음 (성약의 그림자)',
      encounter: '모든 빛과 맹세를 집어삼켜, 세계를 영원한 재로 되돌리리라. 누구도 기억되지 못한다면, 누구도 외롭지 않을 것이다.',
      lastWords: '베어라… 그래 봤자 이름 없는 원한은 다시 먹물처럼 고인다…',
      exileLine: '아니. 너도 재가 될 것이다. 그리고 나는 네 이름을 적겠다.',
    },
    codex: {
      trueName: '아자토스',
      record: '아자토스 (잊힌 모든 이들을 부르는 이름). 태어나자마자 숨을 거둔 아이들, 번호로 불리다 스러진 노예들, 지워진 모든 무명씨들이 마침내 하나의 이름을 얻어 따뜻한 재로 내렸다. 그리고 그 옆 두 번째 페이지는, 언젠가 돌아올 나의 스승님을 위해 비워 둔다.',
    },
  },
];

export const MALEKIS_EXILE_LINE = '…미안하다, 테오. 기억하겠다.';

const DEFAULT_EXILE_LINE = ACT_STORY[0].boss.exileLine;

export function getActStory(actId: number): ActStoryText {
  return ACT_STORY.find((entry) => entry.actId === actId) ?? ACT_STORY[0];
}

export function getBossEncounterLine(
  actId: number,
  tier: Extract<EnemyTier, 'MID_BOSS' | 'ACT_BOSS'>
): string {
  const story = getActStory(actId);
  return tier === 'MID_BOSS' ? story.midBoss.encounter : story.boss.encounter;
}

export function getBossDefeatLines(
  actId: number,
  tier: Extract<EnemyTier, 'MID_BOSS' | 'ACT_BOSS'>
): { lastWords: string; exileLine: string } {
  const story = getActStory(actId);
  if (tier === 'MID_BOSS') {
    return {
      lastWords: story.midBoss.lastWords,
      exileLine: actId === 10 ? MALEKIS_EXILE_LINE : DEFAULT_EXILE_LINE,
    };
  }
  return {
    lastWords: story.boss.lastWords,
    exileLine: story.boss.exileLine,
  };
}
