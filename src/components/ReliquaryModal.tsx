import React from 'react';
import { AccountCodex, PlayerProfile, WaystoneItem } from '../game/types';
import { getActById } from '../game/data/acts';
import { Compass, Flame, Lock, Play, Sparkles, X } from 'lucide-react';

interface ReliquaryModalProps {
  profile: PlayerProfile;
  codex: AccountCodex;
  onForgeWaystone: (tier: number) => void;
  onLaunchWaystone: (waystone: WaystoneItem) => void;
  onClose: () => void;
}

export const ReliquaryModal: React.FC<ReliquaryModalProps> = ({
  profile,
  codex,
  onForgeWaystone,
  onLaunchWaystone,
  onClose,
}) => {
  const unlocked = profile.progress.reliquaryUnlocked;
  const nextCraftTier = Math.min(10, Math.max(1, codex.highestWaystoneTier + 1));
  const forgeGoldCost = 180 + nextCraftTier * 60;
  const canForge =
    unlocked && profile.gold >= forgeGoldCost && profile.currencies.chaosShards >= 1;

  return (
    <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#131018] border border-[#4D3B5E] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#2E2836]">
          <div className="flex items-center gap-3">
            <Compass className="w-5 h-5 text-[#C084FC]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
                잿빛 성유물함 (엔드게임 차원석 장치)
              </h2>
              <div className="text-xs text-[#9E9589]">
                변이된 차원석을 삽입해 극한 페널티와 우버 보스가 도사리는 심연 균열을 정복하세요.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기</span>
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-6 py-3 bg-[#100D14] border-b border-[#2E2836] flex flex-wrap items-center justify-between gap-3 text-xs font-mono-num">
          <div className="text-[#C2B9AC]">
            보유 차원석 <strong className="text-[#C084FC]">{profile.waystones.length}</strong>개 ·
            정복 횟수 <strong className="text-[#FACC15]">{codex.reliquaryClears}</strong>회 · 최고
            티어 <strong className="text-[#F97316]">T{codex.highestWaystoneTier}</strong>
          </div>
          <div className="text-[#9E9589]">
            보유 골드 {profile.gold.toLocaleString()}G · 혼돈의 결정{' '}
            {profile.currencies.chaosShards}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!unlocked ? (
            <div className="border border-[#3B2E47] bg-[#16121D] p-8 text-center space-y-3">
              <Lock className="w-8 h-8 text-[#8C8277] mx-auto" />
              <div className="font-display text-lg text-[#F3EDE2]">
                Act 10 최종 보스 토벌 후 해금됩니다
              </div>
              <p className="text-xs text-[#9E9589] max-w-lg mx-auto leading-relaxed">
                잿빛 성유물함은 캠페인 10막 《잿빛 신좌》의 최종 보스를 쓰러뜨린 추방자에게만 열리는
                엔드게임 컨텐츠입니다. 해금 후 차원석(T1~T10)에 위험 모디파이어를 부여해 우버 보스와
                최상급 유니크, 핏빛 성유물을 파밍할 수 있습니다.
              </p>
              <div className="text-xs font-mono-num text-[#C89B3C] pt-1">
                현재 캠페인 진행도: Act {profile.progress.highestActUnlocked} / 10
              </div>
            </div>
          ) : (
            <>
              {/* Forge Waystone Bar */}
              <div className="border border-[#433356] bg-[#181322] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#F3EDE2] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C084FC]" />
                    <span>심연 차원석 주조 (T{nextCraftTier})</span>
                  </div>
                  <div className="text-xs text-[#9E9589] mt-0.5">
                    차원석은 보스 처치·심연의 균열에서도 드롭되며, 성소에서 직접 주조할 수도 있습니다.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canForge}
                  onClick={() => onForgeWaystone(nextCraftTier)}
                  className="px-4 py-2 bg-[#7E22CE] text-white text-xs font-semibold hover:bg-[#9333EA] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  T{nextCraftTier} 차원석 주조 ({forgeGoldCost}G · 혼돈 1)
                </button>
              </div>

              {/* Owned Waystones Grid */}
              {profile.waystones.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-[#342B42] text-xs text-[#8C8277]">
                  보유 중인 차원석이 없습니다. 위 버튼으로 첫 차원석을 주조하거나 Act 10 보스를
                  처치해 획득하세요.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {profile.waystones.map((ws) => {
                    const act = getActById(ws.actId);
                    return (
                      <div
                        key={ws.id}
                        className="border border-[#4A3762] bg-[#16111F] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono-num">
                            <span className="text-[#C084FC]">
                              TIER {ws.tier} · 변이 지형: Act {ws.actId} {act.name}
                            </span>
                            <span className="text-[#FACC15]">
                              희귀도 +{ws.rarityBonusPct}% · XP +{ws.xpBonusPct}%
                            </span>
                          </div>
                          <div className="font-display text-base font-semibold text-[#F3EDE2]">
                            {ws.name}
                          </div>

                          <div className="pt-2 border-t border-[#2D243C] space-y-1">
                            {ws.mods.map((m) => (
                              <div
                                key={m.id}
                                className="text-xs text-[#FCA5A5] flex items-center gap-1.5"
                              >
                                <Flame className="w-3 h-3 text-[#EF4444] shrink-0" />
                                <span>{m.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onLaunchWaystone(ws)}
                          className="w-full py-2.5 bg-[#C89B3C] text-[#0B0A0D] text-xs font-semibold hover:bg-[#D8AD4E] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>차원석 삽입 및 개방 (사망 시 경험치 10% 손실)</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
