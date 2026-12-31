import React, { useState } from 'react';
import { ActStageType, PlayerProfile } from '../game/types';
import {
  ACTS,
  ELEMENT_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  getStageKey,
} from '../game/data/acts';
import { getBossEncounterLine } from '../game/data/story';
import { Check, Lock, Skull, Swords, X } from 'lucide-react';

interface WorldMapModalProps {
  profile: PlayerProfile;
  onSelectDestination: (actId: number, stage: ActStageType) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  profile,
  onSelectDestination,
  onClose,
}) => {
  const [selectedActId, setSelectedActId] = useState<number>(profile.currentAct);
  const selectedAct = ACTS.find((a) => a.id === selectedActId) ?? ACTS[0];
  const clearedSet = new Set(profile.progress.clearedStages);

  const isStageUnlocked = (actId: number, stage: ActStageType): boolean => {
    if (actId > profile.progress.highestActUnlocked) return false;
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx === 0) return true;
    const prevStage = STAGE_ORDER[idx - 1];
    return clearedSet.has(getStageKey(actId, prevStage));
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl max-h-[90vh] bg-[#131018] border border-[#3B3348] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2E2836]">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
              잿빛 성약 월드 지도 (액트 1 ~ 액트 10)
            </h2>
            <span className="text-xs text-[#9E9589] font-mono-num">
              해금된 최고 액트: 액트 {profile.progress.highestActUnlocked} / 10
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기 [M]</span>
          </button>
        </div>

        {/* Body: Left 10-Act List + Right Selected Act Breakdown */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#2E2836]">
          {/* Left: All 10 Acts */}
          <div className="lg:col-span-5 overflow-y-auto p-4 space-y-1.5 bg-[#0F0C14]">
            {ACTS.map((act) => {
              const unlocked = act.id <= profile.progress.highestActUnlocked;
              const actDone = clearedSet.has(getStageKey(act.id, 'ACT_BOSS'));
              const isSelected = act.id === selectedActId;

              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setSelectedActId(act.id)}
                  className={`w-full text-left px-3.5 py-2.5 border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'border-[#C89B3C] bg-[#211C2A]'
                      : unlocked
                      ? 'border-[#2A2433] bg-[#16121C] hover:border-[#534663]'
                      : 'border-[#1F1A26] bg-[#110E16] opacity-60 hover:opacity-85'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs text-[#C89B3C] shrink-0">
                        ACT {act.id}
                      </span>
                      <span className="text-sm font-semibold text-[#F3EDE2] truncate">
                        {act.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9E9589] font-mono-num mt-0.5">
                      권장 Lv.{act.recommendedLevel} · 주요 위협{' '}
                      <span style={{ color: ELEMENT_LABELS[act.primaryElement].color }}>
                        {ELEMENT_LABELS[act.primaryElement].name}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-[#6B6278]" />
                    ) : actDone ? (
                      <Check className="w-4 h-4 text-[#86EFAC]" />
                    ) : (
                      <Swords className="w-4 h-4 text-[#C89B3C]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Act Details, Mid-Boss & Final Boss Dossier, 4 Stages */}
          <div className="lg:col-span-7 overflow-y-auto p-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs tracking-widest text-[#C89B3C]">
                  {selectedAct.englishTitle}
                </span>
                <span className="text-xs font-mono-num text-[#9E9589]">
                  권장 Lv.{selectedAct.recommendedLevel} · 사망 시 경험치 손실{' '}
                  {selectedAct.id >= 6 ? '10%' : '5%'}
                </span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#F3EDE2]">
                액트 {selectedAct.id}. {selectedAct.name}
              </h3>
              <p className="text-sm text-[#C2B9AC] leading-relaxed">{selectedAct.description}</p>
              {selectedAct.curseAfterClear && (
                <div className="p-3 border border-[#7F1D1D] bg-[#1E1014] text-xs text-[#FCA5A5]">
                  경고: 이 액트의 최종 보스를 처치하면 [{selectedAct.curseAfterClear.label}]가
                  발동되어 모든 저항이 영구적으로 -{selectedAct.curseAfterClear.resPenalty}%
                  조정됩니다.
                </div>
              )}
            </div>

            {/* Boss Dossier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 border border-[#2E2836] bg-[#17131E] space-y-1">
                <div className="text-[11px] text-[#FACC15] flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5" />
                  <span>중간 보스</span>
                </div>
                <div className="font-display text-sm font-semibold text-[#F3EDE2]">
                  {selectedAct.midBoss.name}
                </div>
                <div className="text-xs text-[#9E9589]">{selectedAct.midBoss.title}</div>
                <div className="text-[11px] font-display text-[#A89E92] pt-1 leading-relaxed">
                  “{getBossEncounterLine(selectedAct.id, 'MID_BOSS')}”
                </div>
              </div>
              <div className="p-3.5 border border-[#4D262B] bg-[#1B1216] space-y-1">
                <div className="text-[11px] text-[#F87171] flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5" />
                  <span>액트 최종 보스 (2페이즈)</span>
                </div>
                <div className="font-display text-sm font-semibold text-[#F3EDE2]">
                  {selectedAct.actBoss.name}
                </div>
                <div className="text-xs text-[#9E9589]">{selectedAct.actBoss.title}</div>
                <div className="text-[11px] font-display text-[#A89E92] pt-1 leading-relaxed">
                  “{getBossEncounterLine(selectedAct.id, 'ACT_BOSS')}”
                </div>
              </div>
            </div>

            {/* 4 Waypoint Stages */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#C2B9AC]">
                구역 거점 선택 (해금된 구역은 파밍을 위해 언제든 재진입 가능)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STAGE_ORDER.map((st, idx) => {
                  const unlocked = isStageUnlocked(selectedAct.id, st);
                  const cleared = clearedSet.has(getStageKey(selectedAct.id, st));
                  const isCurrent =
                    profile.currentAct === selectedAct.id && profile.currentStage === st;
                  const stageSub =
                    st === 'OUTSKIRTS'
                      ? '일반 무리 · 챔피언 팩 출현'
                      : st === 'MID_BOSS'
                      ? `보스전: ${selectedAct.midBoss.name}`
                      : st === 'DEPTHS'
                      ? '고밀도 챔피언 · 희귀 엘리트 출현'
                      : `최종 결전: ${selectedAct.actBoss.name}`;

                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectDestination(selectedAct.id, st)}
                      className={`text-left p-3.5 border transition-colors flex flex-col justify-between gap-2 ${
                        !unlocked
                          ? 'border-[#231E2B] bg-[#100D14] opacity-45 cursor-not-allowed'
                          : isCurrent
                          ? 'border-[#C89B3C] bg-[#221C29] cursor-pointer'
                          : 'border-[#312A3C] bg-[#17131E] hover:border-[#C89B3C] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono-num text-[#C89B3C]">
                          0{idx + 1}. {STAGE_LABELS[st]}
                        </span>
                        {cleared ? (
                          <span className="text-[11px] text-[#86EFAC]">정복 완료</span>
                        ) : unlocked ? (
                          <span className="text-[11px] text-[#FDE047]">진입 가능</span>
                        ) : (
                          <span className="text-[11px] text-[#7E748A]">잠김</span>
                        )}
                      </div>
                      <div className="text-xs text-[#C2B9AC]">{stageSub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
