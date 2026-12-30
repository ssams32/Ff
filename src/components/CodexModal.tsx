import React, { useState } from 'react';
import { AccountCodex } from '../game/types';
import { ACTS, ELEMENT_LABELS } from '../game/data/acts';
import { SLOT_LABELS, UNIQUE_BLUEPRINTS } from '../game/data/items';
import { WEAPON_TYPE_LABELS } from '../game/data/skills';
import { BookOpen, Crown, Skull, Sparkles, X } from 'lucide-react';

interface CodexModalProps {
  codex: AccountCodex;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ codex, onClose }) => {
  const [tab, setTab] = useState<'UNIQUES' | 'BOSSES'>('UNIQUES');

  const uniqueCount = codex.discoveredUniques.length;
  const totalUniques = UNIQUE_BLUEPRINTS.length;
  const bossCount = codex.defeatedBosses.length;
  const totalBosses = ACTS.length * 2;
  const legacyDmg = Math.min(20, uniqueCount * 1.5);
  const legacyRarity = Math.min(40, bossCount * 2);
  const honorAuraUnlocked = uniqueCount >= 3;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[88vh] bg-[#131018] border border-[#3B3348] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#2E2836]">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#C89B3C]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
                성약의 서 (계정 통합 도감)
              </h2>
              <div className="text-xs text-[#9E9589]">
                새 추방자를 시작해도 도감 기록과 영구 명예 보너스는 계정에 영구 유지됩니다.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기 [C]</span>
          </button>
        </div>

        {/* Permanent Legacy Bonus Banner */}
        <div className="px-6 py-3.5 bg-[#100D14] border-b border-[#2E2836] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-[#9E9589]">유니크 수집 유산 (개당 피해 +1.5%)</div>
            <div className="font-mono-num text-sm font-semibold text-[#F97316] mt-0.5">
              {uniqueCount} / {totalUniques} 발견 · 모든 피해 +{legacyDmg.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[#9E9589]">보스 토벌 유산 (처치당 희귀도 +2%)</div>
            <div className="font-mono-num text-sm font-semibold text-[#FACC15] mt-0.5">
              {bossCount} / {totalBosses} 토벌 · 아이템 희귀도 +{legacyRarity}%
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

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-[#2E2836] flex items-center gap-2 bg-[#131018]">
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
            <span>유니크 성유물 ({uniqueCount}/{totalUniques})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('BOSSES')}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'BOSSES'
                ? 'border-[#C89B3C] text-[#F3EDE2]'
                : 'border-transparent text-[#8C8277] hover:text-[#D6CFC4]'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            <span>액트 중간·최종 보스 ({bossCount}/{totalBosses})</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'UNIQUES' ? (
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
                      {found ? u.name : '??? (미발견 성유물)'}
                    </div>
                    <div className="text-xs text-[#E6E0D4]">
                      {found ? (
                        <>
                          <div className="text-[#FDBA74] leading-relaxed">
                            고유 효과: {u.uniqueEffect}
                          </div>
                          <div className="text-[11px] italic text-[#9E9589] mt-1.5">
                            {u.flavorText}
                          </div>
                        </>
                      ) : (
                        <div className="text-[#6E667A]">
                          Act {u.minAct} 이상 지역의 챔피언, 희귀 몬스터, 보스 처치 시 획득할 수 있습니다.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {ACTS.map((act) => {
                const midSlain = codex.defeatedBosses.includes(act.midBoss.id);
                const actSlain = codex.defeatedBosses.includes(act.actBoss.id);
                const midElem = ELEMENT_LABELS[act.midBoss.element];
                const actElem = ELEMENT_LABELS[act.actBoss.element];
                return (
                  <div
                    key={act.id}
                    className="border border-[#2E2836] bg-[#16121D] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                  >
                    <div className="md:col-span-3">
                      <div className="text-[11px] font-mono-num text-[#C89B3C]">
                        ACT {act.id} · 권장 Lv.{act.recommendedLevel}
                      </div>
                      <div className="font-display text-sm font-semibold text-[#F3EDE2] mt-0.5">
                        {act.name}
                      </div>
                    </div>

                    {/* Mid Boss */}
                    <div className="md:col-span-4 border border-[#2A2434] bg-[#110E16] p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span style={{ color: midElem.color }}>중간 보스 · {midElem.name}</span>
                        <span className={midSlain ? 'text-[#86EFAC]' : 'text-[#6E667A]'}>
                          {midSlain ? '토벌 완료' : '미토벌'}
                        </span>
                      </div>
                      <div
                        className={`text-sm font-semibold mt-1 ${
                          midSlain ? 'text-[#F3EDE2]' : 'text-[#6E667A]'
                        }`}
                      >
                        {midSlain ? `${act.midBoss.name} · ${act.midBoss.title}` : '???'}
                      </div>
                      {midSlain && (
                        <div className="text-[11px] italic text-[#9E9589] mt-1">
                          {act.midBoss.quote}
                        </div>
                      )}
                    </div>

                    {/* Act Boss */}
                    <div className="md:col-span-5 border border-[#3B2630] bg-[#160F15] p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1" style={{ color: actElem.color }}>
                          <Crown className="w-3 h-3" />
                          최종 보스 · {actElem.name}
                        </span>
                        <span className={actSlain ? 'text-[#FACC15]' : 'text-[#6E667A]'}>
                          {actSlain ? '토벌 완료' : '미토벌'}
                        </span>
                      </div>
                      <div
                        className={`text-sm font-semibold mt-1 ${
                          actSlain ? 'text-[#FDE68A]' : 'text-[#6E667A]'
                        }`}
                      >
                        {actSlain ? `${act.actBoss.name} · ${act.actBoss.title}` : '???'}
                      </div>
                      {actSlain && (
                        <div className="text-[11px] italic text-[#9E9589] mt-1">
                          {act.actBoss.quote}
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
