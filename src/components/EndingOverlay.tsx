import React, { useState } from 'react';
import { StageVictorySummary } from '../game/types';
import { getActStory } from '../game/data/story';
import { sfx } from '../game/audio';
import { BookOpen, Compass, Feather } from 'lucide-react';

interface EndingOverlayProps {
  summary: StageVictorySummary;
  onReturnCamp: () => void;
  onOpenReliquaryInCamp: () => void;
}

export const EndingOverlay: React.FC<EndingOverlayProps> = ({
  summary,
  onReturnCamp,
  onOpenReliquaryInCamp,
}) => {
  const [named, setNamed] = useState(false);
  const act10Story = getActStory(10);

  const handleInscribeName = () => {
    if (named) return;
    sfx.play('bellToll');
    setNamed(true);
  };

  return (
    <div
      role="dialog"
      aria-label="잿빛 성약 결말 — 명명"
      data-testid="ending-overlay"
      className="fixed inset-0 z-50 bg-[#070608]/95 overflow-y-auto flex items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-2xl border border-[#5B472B] bg-[#120F0D] p-6 sm:p-10 space-y-6 my-auto">
        <div className="space-y-1.5 border-b border-[#342A1E] pb-4">
          <div className="font-display text-xs text-[#C89B3C]">
            제10막 결말 · 성약의 서 마지막 빈칸
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F3EDE2]">
            이름을 얻은 재
          </h2>
        </div>

        <div className="space-y-3 border-l-2 border-[#6B262B] pl-4 py-1">
          <div>
            <div className="text-xs text-[#A89E92]">심연의 포식자 아자토스</div>
            <p className="font-display text-sm text-[#E6E0D4] leading-relaxed mt-0.5">
              “{act10Story.boss.lastWords}”
            </p>
          </div>
          <div>
            <div className="text-xs text-[#C89B3C]">열 번째 서약자 · 추방자</div>
            <p className="font-display text-sm sm:text-base font-semibold text-[#F5ECD9] leading-relaxed mt-0.5">
              “{act10Story.boss.exileLine}”
            </p>
          </div>
        </div>

        {!named ? (
          <div className="rine-parchment border border-[#4E3D28] p-6 space-y-4 text-center">
            <p className="font-display text-sm text-[#D6CFC2] leading-[1.85]">
              성약의 서에 남은 마지막 한 줄, 도려내졌던 열 번째 서약자의 빈칸이 펼쳐져 있다.
              화상 입은 오른손에 먹물 묻은 붓이 쥐어져 있다.
            </p>
            <button
              type="button"
              onClick={handleInscribeName}
              className="px-6 py-3.5 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] inline-flex items-center gap-2 cursor-pointer"
            >
              <Feather className="w-4 h-4" />
              <span>빈칸에 이름을 적는다 — 아자토스</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 ink-verse-line">
            <div className="rine-parchment border border-[#6E5529] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#3E3122] pb-2">
                <span className="font-display text-xs text-[#C89B3C] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>새 성약의 서 첫 페이지 · 리네의 필사</span>
                </span>
                <span className="font-display text-sm font-semibold text-[#F3EDE2]">
                  진명: {act10Story.codex.trueName}
                </span>
              </div>
              <p className="font-display text-xs sm:text-sm text-[#D6CFC2] leading-[1.85]">
                성약의 서에 남은 마지막 빈칸, 제 본래 자리에 먹물로 아자토스라 적는다. 이름을 얻은
                원한이 따뜻한 재로 내리고, 서른 해 동안 멈췄던 종탑의 쇠종이 울린다.
              </p>
              <p className="font-display text-xs sm:text-sm text-[#F3EDE2] leading-[1.9] pt-1 border-t border-[#3E3122]/70">
                {act10Story.codex.record}
              </p>
            </div>

            <div className="border border-[#5D3F7A] bg-[#171120] p-4 space-y-1.5 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E9D5FF]">
                <Compass className="w-4 h-4 text-[#C084FC] shrink-0" />
                <span>잿빛 성유물함 개방</span>
              </div>
              <p className="text-xs text-[#D6CCE3] leading-relaxed">
                서른 해 동안 쌓인 무명씨들의 남은 뼛가루가 잿빛 성유물함 안으로 모여든다. 미처
                불리지 못한 이름들을 마저 호명할 수 있도록 첫 차원석과 성유물함의 문이 열렸다.
              </p>
            </div>

            <div className="border border-[#2E2836] bg-[#16131B] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
              <span className="text-[#9E9589]">결전 보상</span>
              <span className="text-[#F5C453]">
                +{summary.xpGained.toLocaleString()} EXP · +{summary.goldGained.toLocaleString()} 골드
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenReliquaryInCamp}
                className="flex-1 py-3 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] cursor-pointer"
              >
                거점으로 귀환해 성유물함 열기
              </button>
              <button
                type="button"
                onClick={onReturnCamp}
                className="sm:w-44 py-3 border border-[#3E3649] bg-[#18141F] text-sm text-[#E6E0D4] hover:border-[#C89B3C] cursor-pointer"
              >
                거점으로 귀환
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
