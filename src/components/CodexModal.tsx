import React, { useState } from 'react';
import { AccountCodex } from '../game/types';
import { ACTS, ELEMENT_LABELS } from '../game/data/acts';
import { SLOT_LABELS, UNIQUE_BLUEPRINTS } from '../game/data/items';
import { WEAPON_TYPE_LABELS } from '../game/data/skills';
import { getActStory } from '../game/data/story';
import { BookOpen, Crown, Feather, Skull, Sparkles, X } from 'lucide-react';

interface CodexModalProps {
  codex: AccountCodex;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ codex, onClose }) => {
  const [tab, setTab] = useState<'BOSSES' | 'UNIQUES'>('BOSSES');

  const uniqueCount = codex.discoveredUniques.length;
  const totalUniques = UNIQUE_BLUEPRINTS.length;
  const bossCount = codex.defeatedBosses.length;
  const totalBosses = ACTS.length * 2;
  const legacyDmg = Math.min(20, uniqueCount * 1.5);
  const legacyRarity = Math.min(40, bossCount * 2);
  const honorAuraUnlocked = uniqueCount >= 3;

  return (
    <div
      role="dialog"
      aria-label="성약의 서"
      data-testid="codex-modal"
      className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#131018] border border-[#4A3B2A] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#2E2836] bg-[#151110]">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#C89B3C]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
                성약의 서 — 리네의 필사본
              </h2>
              <div className="text-xs text-[#A89E92]">
                거두어 온 서약자의 진명과 마지막 기억을 아이 기록관 리네가 양피지 사본에 받아 적습니다.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#3B3126] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기 [C]</span>
          </button>
        </div>

        <div className="px-6 py-3.5 bg-[#100D14] border-b border-[#2E2836] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-[#9E9589]">호명한 망자와 서약자 (처치당 희귀도 +2%)</div>
            <div className="font-mono-num text-sm font-semibold text-[#FACC15] mt-0.5">
              {bossCount} / {totalBosses} 기록 · 아이템 희귀도 +{legacyRarity}%
            </div>
          </div>
          <div>
            <div className="text-[#9E9589]">거둔 성유물 유산 (개당 피해 +1.5%, 상한 20%)</div>
            <div className="font-mono-num text-sm font-semibold text-[#F97316] mt-0.5">
              {uniqueCount} / {totalUniques} 발견 · 모든 피해 +{legacyDmg.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[#9E9589]">추방자 황금 명예 오라 (유니크 3종 이상)</div>
            <div
              className={`font-mono-num text-sm font-semibold mt-0.5 ${
                honorAuraUnlocked ? 'text-[#86EFAC]' : 'text-[#6E667A]'
              }`}
            >
              {honorAuraUnlocked
                ? `해금됨 · 성유물함 ${codex.reliquaryClears}회 정복 (최고 T${codex.highestWaystoneTier})`
                : `잠김 (${uniqueCount} / 3)`}
            </div>
          </div>
        </div>

        <div className="px-6 pt-3 border-b border-[#2E2836] flex items-center gap-2 bg-[#131018]">
          <button
            type="button"
            onClick={() => setTab('BOSSES')}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'BOSSES'
                ? 'border-[#C89B3C] text-[#F3EDE2]'
                : 'border-transparent text-[#8C8277] hover:text-[#D6CFC4]'
            }`}
          >
            <Feather className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>서약자와 망자의 이름 ({bossCount}/{totalBosses})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('UNIQUES')}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'UNIQUES'
                ? 'border-[#C89B3C] text-[#F3EDE2]'
                : 'border-transparent text-[#8C8277] hover:text-[#D6CFC4]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>유니크 성유물과 유품 ({uniqueCount}/{totalUniques})</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'BOSSES' ? (
            <div className="space-y-4">
              {ACTS.map((act) => {
                const story = getActStory(act.id);
                const midSlain = codex.defeatedBosses.includes(act.midBoss.id);
                const actSlain = codex.defeatedBosses.includes(act.actBoss.id);
                const midElem = ELEMENT_LABELS[act.midBoss.element];
                const actElem = ELEMENT_LABELS[act.actBoss.element];

                return (
                  <div
                    key={act.id}
                    className={`border p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 ${
                      actSlain
                        ? 'rine-parchment border-[#5C482E]'
                        : 'border-[#2A2433] bg-[#14111A]'
                    }`}
                  >
                    <div className="lg:col-span-4 flex flex-col justify-between gap-3 border-b lg:border-b-0 lg:border-r border-[#352B22]/80 pb-3 lg:pb-0 lg:pr-4">
                      <div>
                        <div className="text-[11px] font-mono-num text-[#C89B3C]">
                          제{act.id}장 · {act.name}
                        </div>
                        <div className="font-display text-base font-semibold text-[#F3EDE2] mt-1">
                          {actSlain ? story.codex.trueName : '???'}
                        </div>
                        <div className="text-xs text-[#B5ABA0] mt-0.5">
                          맡은 미덕:{' '}
                          <span className={actSlain ? 'text-[#E5C77B] font-medium' : 'text-[#6E667A]'}>
                            {actSlain ? story.boss.virtue : '???'}
                          </span>
                        </div>
                      </div>

                      <div className="border border-[#2D2520] bg-[#110E12]/80 p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1" style={{ color: midElem.color }}>
                            <Skull className="w-3 h-3" />
                            관문지기 · {midElem.name}
                          </span>
                          <span className={midSlain ? 'text-[#86EFAC]' : 'text-[#6E667A]'}>
                            {midSlain ? '기록됨' : '미기록'}
                          </span>
                        </div>
                        <div
                          className={`text-xs font-semibold ${
                            midSlain ? 'text-[#E6E0D4]' : 'text-[#6E667A]'
                          }`}
                        >
                          {midSlain ? `${act.midBoss.name} · ${act.midBoss.title}` : '???'}
                        </div>
                        {midSlain && (
                          <p className="font-display text-[11px] text-[#A89E92] leading-relaxed">
                            “{story.midBoss.lastWords}”
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-8 flex flex-col justify-between gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5" style={{ color: actElem.color }}>
                          <Crown className="w-3.5 h-3.5" />
                          <span>
                            {actSlain
                              ? `${act.actBoss.name} · ${act.actBoss.title}`
                              : '???'}
                          </span>
                        </span>
                        <span
                          className={`text-[11px] flex items-center gap-1 ${
                            actSlain ? 'text-[#E5C77B]' : 'text-[#6E667A]'
                          }`}
                        >
                          <Feather className="w-3 h-3" />
                          <span>{actSlain ? '리네의 필사 완료' : '빈 양피지'}</span>
                        </span>
                      </div>

                      {actSlain ? (
                        <div className="space-y-2.5 pt-1">
                          <p className="font-display text-sm text-[#EDE5D6] leading-[1.95]">
                            {story.codex.record}
                          </p>
                          <div className="pt-2 border-t border-[#3E3223]/70 text-xs font-display text-[#B8AD9E]">
                            유언: “{story.boss.lastWords}”
                          </div>
                        </div>
                      ) : (
                        <div className="my-auto py-4 font-display text-sm text-[#6E667A]">
                          ???
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {UNIQUE_BLUEPRINTS.map((u) => {
                const found = codex.discoveredUniques.includes(u.name);
                return (
                  <div
                    key={u.name}
                    className={`p-4 border space-y-2 ${
                      found
                        ? 'border-[#9A3412] bg-[#1F1310]'
                        : 'border-[#272230] bg-[#110E16] opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#9E9589]">
                        {SLOT_LABELS[u.slot]}
                        {u.weaponType ? ` · ${WEAPON_TYPE_LABELS[u.weaponType]}` : ''} · Act{' '}
                        {u.minAct}+ 드롭
                      </span>
                      <span className={found ? 'text-[#86EFAC]' : 'text-[#6E667A]'}>
                        {found ? '수집 완료' : '미발견'}
                      </span>
                    </div>
                    <div
                      className="font-display text-base font-semibold"
                      style={{ color: found ? '#F97316' : '#6E667A' }}
                    >
                      {found ? u.name : '???'}
                    </div>
                    <div className="text-xs text-[#E6E0D4]">
                      {found ? (
                        <>
                          <div className="text-[#FDBA74] leading-relaxed">
                            고유 효과: {u.uniqueEffect}
                          </div>
                          <div className="text-[11px] font-display text-[#C2B9AC] mt-1.5 leading-relaxed">
                            {u.flavorText}
                          </div>
                        </>
                      ) : (
                        <div className="text-[#6E667A]">
                          {u.bossSourceTier === 'ACT_BOSS'
                            ? `액트 ${u.bossActId} 최종 보스 토벌 시 우선 드롭`
                            : u.bossSourceTier === 'MID_BOSS'
                            ? `액트 ${u.bossActId} 중간 보스 토벌 시 우선 드롭`
                            : `액트 ${u.minAct} 이상 지역의 챔피언·보스 처치 시 획득`}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
