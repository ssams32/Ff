import React from 'react';
import {
  DeathSummary,
  DerivedStats,
  PlayerProfile,
  StageVictorySummary,
} from '../game/types';
import { ELEMENT_LABELS, STAGE_LABELS, getActById } from '../game/data/acts';
import { getBossDefeatLines } from '../game/data/story';
import { exportTombstonePng } from '../game/exportCard';
import { Compass, Crown, Download, HelpCircle, Skull, Volume2, VolumeX } from 'lucide-react';

interface PauseOverlayProps {
  actId: number;
  waystoneName?: string;
  muted: boolean;
  onToggleMute: () => void;
  onOpenControls: () => void;
  onResume: () => void;
  onReturnCamp: () => void;
  onReturnTitle: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  actId,
  waystoneName,
  muted,
  onToggleMute,
  onOpenControls,
  onResume,
  onReturnCamp,
  onReturnTitle,
}) => {
  const act = getActById(actId);
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#131018] border border-[#3B3348] p-6 space-y-5 text-center">
        <div className="space-y-1">
          <div className="text-xs text-[#9E9589]">
            {waystoneName ? `잿빛 성유물함 · ${waystoneName}` : `액트 ${act.id}. ${act.name}`}
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F3EDE2]">일시정지</h2>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] cursor-pointer"
          >
            전투 계속하기
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenControls}
              className="py-2.5 border border-[#3E3649] bg-[#18141F] text-xs text-[#E6E0D4] hover:border-[#C89B3C] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>조작법 안내</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="py-2.5 border border-[#3E3649] bg-[#18141F] text-xs text-[#E6E0D4] hover:border-[#C89B3C] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#C89B3C]" />}
              <span>{muted ? '음소거 해제' : '음소거'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onReturnCamp}
            className="w-full py-2.5 border border-[#3E3649] bg-[#18141F] text-sm text-[#E6E0D4] hover:border-[#C89B3C] cursor-pointer"
          >
            액트 거점으로 귀환
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 border border-[#2E2836] text-xs text-[#9E9589] hover:text-white cursor-pointer"
          >
            타이틀 화면으로
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeathOverlayProps {
  summary: DeathSummary;
  profile: PlayerProfile;
  stats: DerivedStats;
  onRespawnCamp: () => void;
  onRetryStage: () => void;
}

export const DeathOverlay: React.FC<DeathOverlayProps> = ({
  summary,
  profile,
  stats,
  onRespawnCamp,
  onRetryStage,
}) => {
  const act = getActById(summary.actId);
  const isWaystone = Boolean(summary.waystoneName);

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0406]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#160E11] border border-[#7F1D1D] p-7 space-y-5 text-center">
        <div className="space-y-2">
          <Skull className="w-10 h-10 text-[#DC2626] mx-auto" />
          <h2 className="font-display text-2xl font-semibold text-[#FECACA]">
            당신은 쓰러졌습니다
          </h2>
          <p className="text-xs text-[#C2B9AC]">
            {summary.waystoneName
              ? `잿빛 성유물함 · ${summary.waystoneName}`
              : `액트 ${act.id} ${act.name} · ${STAGE_LABELS[summary.stage]}`}
          </p>
        </div>

        <div className="border border-[#472126] bg-[#1E1216] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#9E9589]">치명타 가해자</span>
            <span className="text-[#F3EDE2] font-semibold">{summary.killerName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9E9589]">피해 속성</span>
            <span style={{ color: ELEMENT_LABELS[summary.damageElement].color }}>
              {ELEMENT_LABELS[summary.damageElement].name}
            </span>
          </div>
          <div className="pt-2 border-t border-[#472126] flex items-center justify-between">
            <span className="text-[#FCA5A5]">사망 페널티 (경험치 영구 손실)</span>
            <span className="font-mono-num text-[#F87171] font-semibold">
              -{summary.xpLost.toLocaleString()} EXP ({summary.xpLostPct}%)
            </span>
          </div>
        </div>

        <p className="text-[11px] text-[#9E9589] leading-relaxed">
          작업대 확정 저항 각인으로 원소 저항을 보완하거나, 공격 직전 회피(Space)로 완벽한 회피
          반격을 노려보십시오.
        </p>

        <button
          type="button"
          onClick={() => exportTombstonePng(summary, profile, stats)}
          className="w-full py-2 border border-[#5B2A30] bg-[#1C1014] text-xs text-[#FCA5A5] hover:border-[#DC2626] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>처형 묘비 이미지 저장 (PNG)</span>
        </button>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onRespawnCamp}
            className="flex-1 py-3 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] cursor-pointer"
          >
            액트 거점으로 귀환
          </button>
          {!isWaystone && (
            <button
              type="button"
              onClick={onRetryStage}
              className="flex-1 py-3 border border-[#5B2A30] bg-[#211318] text-sm text-[#FECACA] hover:bg-[#2F1A21] cursor-pointer"
            >
              이 구역 재도전
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface StageVictoryOverlayProps {
  summary: StageVictorySummary;
  onAdvanceNext: () => void;
  onReturnCamp: () => void;
}

export const StageVictoryOverlay: React.FC<StageVictoryOverlayProps> = ({
  summary,
  onAdvanceNext,
  onReturnCamp,
}) => {
  const act = getActById(summary.actId);
  const isWaystone = Boolean(summary.waystoneName);
  const bossDefeatLines =
    !isWaystone && (summary.stage === 'MID_BOSS' || summary.stage === 'ACT_BOSS')
      ? getBossDefeatLines(summary.actId, summary.stage)
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#141118] border border-[#785D28] p-7 space-y-5 text-center">
        <div className="space-y-2">
          <Crown className="w-10 h-10 text-[#C89B3C] mx-auto" />
          <div className="text-xs text-[#C89B3C]">
            {summary.waystoneName
              ? `잿빛 성유물함 · ${summary.waystoneName}`
              : `액트 ${act.id}. ${act.name} · ${STAGE_LABELS[summary.stage]}`}
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#F3EDE2]">
            {isWaystone
              ? '심연 차원석 정복 완료'
              : summary.campaignComplete
              ? '심연의 옥좌를 정복했습니다'
              : summary.bossName
              ? `${summary.bossName} 처치 완료`
              : '구역 정화 완료'}
          </h2>
        </div>

        {bossDefeatLines && (
          <div className="border border-[#3D3124] bg-[#181411] p-3.5 text-left space-y-2">
            <p className="font-display text-xs text-[#D6CFC2] leading-relaxed">
              “{bossDefeatLines.lastWords}”
            </p>
            <div className="pt-1.5 border-t border-[#2C231A] flex items-baseline gap-2">
              <span className="text-[11px] font-semibold text-[#C89B3C] shrink-0">추방자</span>
              <span className="font-display text-xs text-[#F3EDE2]">
                “{bossDefeatLines.exileLine}”
              </span>
            </div>
          </div>
        )}

        <div className="border border-[#2E2836] bg-[#191521] p-4 space-y-2 text-xs font-mono-num">
          <div className="flex items-center justify-between">
            <span className="text-[#9E9589]">완료 보너스 경험치</span>
            <span className="text-[#F5C453]">+{summary.xpGained.toLocaleString()} EXP</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9E9589]">전리품 보상 골드</span>
            <span className="text-[#EAB308]">+{summary.goldGained.toLocaleString()} 골드</span>
          </div>
          {summary.nextActUnlocked && (
            <div className="pt-2 border-t border-[#2E2836] text-[#86EFAC]">
              새로운 지역 해금: 액트 {summary.nextActUnlocked} —{' '}
              {getActById(summary.nextActUnlocked).name}
            </div>
          )}
        </div>

        {summary.reliquaryNewlyUnlocked && (
          <div className="border border-[#7E22CE] bg-[#1A1026] p-3.5 text-xs text-[#E9D5FF] text-left leading-relaxed flex items-start gap-2.5">
            <Compass className="w-4 h-4 text-[#C084FC] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#D8B4FE] mb-0.5">
                엔드게임 《잿빛 성유물함》 해금!
              </div>
              보상으로 첫 심연 차원석(T1)이 지급되었습니다. 거점에서 성유물함을 열어 우버 보스에
              도전하십시오.
            </div>
          </div>
        )}

        {summary.curseTriggered && (
          <div className="border border-[#7F1D1D] bg-[#1E1014] p-3.5 text-xs text-[#FCA5A5] text-left leading-relaxed">
            <div className="font-semibold text-[#F87171] mb-1">
              {summary.curseTriggered.label} 발동!
            </div>
            심연의 기운이 추방자를 덮쳤습니다. 지금부터 모든 원소 저항이 영구적으로 -
            {summary.curseTriggered.resPenalty}% 낮아집니다. 거점에서 장비를 재정비하십시오.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          {!summary.campaignComplete && !isWaystone && (
            <button
              type="button"
              onClick={onAdvanceNext}
              className="flex-1 py-3 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] cursor-pointer"
            >
              다음 구역으로 진행
            </button>
          )}
          <button
            type="button"
            onClick={onReturnCamp}
            className={`${
              summary.campaignComplete || isWaystone
                ? 'w-full bg-[#C89B3C] text-[#0B0A0D] font-semibold'
                : 'flex-1 border border-[#3E3649] bg-[#18141F] text-[#E6E0D4] hover:border-[#C89B3C]'
            } py-3 text-sm cursor-pointer`}
          >
            액트 거점으로 귀환
          </button>
        </div>
      </div>
    </div>
  );
};
