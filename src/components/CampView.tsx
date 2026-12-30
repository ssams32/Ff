import React, { useState } from 'react';
import { AccountCodex, DerivedStats, PlayerProfile } from '../game/types';
import { ELEMENT_LABELS, STAGE_LABELS, getActById } from '../game/data/acts';
import { CURRENCY_META } from '../game/data/items';
import { WEAPON_TYPE_LABELS } from '../game/data/skills';
import { xpRequiredForLevel } from '../game/progression';
import { exportBuildCardPng } from '../game/exportCard';
import {
  Backpack,
  BookOpen,
  Compass,
  Download,
  Flame,
  FlaskConical,
  GitFork,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface CampViewProps {
  profile: PlayerProfile;
  stats: DerivedStats;
  codex: AccountCodex;
  muted: boolean;
  onToggleMute: () => void;
  onDeploy: () => void;
  onUpgradeFlasks: () => void;
  onOpenPanel: (
    panel: 'INVENTORY' | 'PASSIVE' | 'SKILLS' | 'MAP' | 'CODEX' | 'RELIQUARY'
  ) => void;
  onReturnTitle: () => void;
}

const CAMP_BANNER = '/src/assets/images/abyss_throne_banner_1798545086695.jpg';
const PORTRAIT_IMG = '/src/assets/images/exile_portrait_1798545086097.jpg';

export const CampView: React.FC<CampViewProps> = ({
  profile,
  stats,
  codex,
  muted,
  onToggleMute,
  onDeploy,
  onUpgradeFlasks,
  onOpenPanel,
  onReturnTitle,
}) => {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const act = getActById(profile.currentAct);
  const xpNeeded = xpRequiredForLevel(profile.level);
  const xpPct = Math.min(100, (profile.xp / xpNeeded) * 100);
  const currentFlaskTier = profile.flasks[0]?.tier ?? 1;
  const targetFlaskTier = Math.min(10, profile.progress.highestActUnlocked);
  const flaskUpgradeCost = currentFlaskTier * 85;
  const canUpgradeFlask = targetFlaskTier > currentFlaskTier;

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#0B0A0D] flex flex-col">
      {/* Top Camp Header */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 md:px-10 py-4 border-b border-[#2E2836] bg-[#110E15]">
        <button
          type="button"
          onClick={onReturnTitle}
          className="font-display text-base tracking-[0.12em] text-[#C89B3C] hover:text-[#E5B853] whitespace-nowrap shrink-0 cursor-pointer"
        >
          잿빛 성약
        </button>

        <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-[#C2B9AC]">
          <button
            type="button"
            onClick={() => onOpenPanel('INVENTORY')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            장비·크래프팅 [I]
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('PASSIVE')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              profile.passivePoints > 0 ? 'text-[#FDE047]' : 'hover:text-white'
            }`}
          >
            패시브 트리 [P]{profile.passivePoints > 0 ? ` (+${profile.passivePoints})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('SKILLS')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            스킬·각인 [K]
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('MAP')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            10액트 지도 [M]
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('CODEX')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            성약의 서 [C]
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('RELIQUARY')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              profile.progress.reliquaryUnlocked
                ? 'text-[#C084FC] hover:text-[#E9D5FF]'
                : 'text-[#7A7185] hover:text-[#C2B9AC]'
            }`}
          >
            성유물함
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportBuildCardPng(profile, stats, codex)}
            title="현재 빌드 카드 PNG 저장"
            className="px-3 py-2 border border-[#4D3D24] bg-[#1C1710] text-xs text-[#E5C77B] hover:border-[#C89B3C] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">빌드 카드</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="p-2 border border-[#2E2836] text-[#9E9589] hover:text-white hover:border-[#C89B3C] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onDeploy}
            className="px-5 py-2 bg-[#C89B3C] text-[#0B0A0D] text-xs font-semibold hover:bg-[#D8AD4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            전장 출격
          </button>
        </div>
      </header>

      {/* Main Sanctuary Hub */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 md:px-10 py-8 space-y-6">
        {/* Hero Sanctuary Waypoint Banner */}
        <section className="relative border border-[#342C3F] bg-[#131018] overflow-hidden">
          <div className="relative h-56 sm:h-64 w-full">
            {!bannerFailed ? (
              <img
                src={CAMP_BANNER}
                alt="액트 거점 성소"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover object-center opacity-55"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#1A1522] to-[#110E15]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0E0B12]/95 via-[#0E0B12]/72 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#131018] via-transparent to-transparent" />

            <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs text-[#C89B3C] flex-wrap">
                <span>거점 안전지대</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  액트 {act.id} / 10 · 권장 Lv.{act.recommendedLevel}
                </span>
                <span aria-hidden="true">·</span>
                <span style={{ color: ELEMENT_LABELS[act.primaryElement].color }}>
                  주요 위협: {ELEMENT_LABELS[act.primaryElement].name}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F3EDE2]">
                    액트 {act.id}. {act.name} — {STAGE_LABELS[profile.currentStage]}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#C2B9AC] leading-relaxed">
                    {act.description}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPanel('MAP')}
                    className="px-4 py-3 border border-[#443A52] bg-[#16121C]/90 text-xs font-medium text-[#E6E0D4] hover:border-[#C89B3C] whitespace-nowrap cursor-pointer"
                  >
                    구역 변경
                  </button>
                  <button
                    type="button"
                    onClick={onDeploy}
                    className="px-7 py-3 bg-[#C89B3C] text-[#0B0A0D] text-sm font-semibold hover:bg-[#D8AD4E] flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Swords className="w-4 h-4" />
                    <span>전장으로 출격</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Character Summary + Camp Preparation Tools */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Exile Status Card */}
          <div className="lg:col-span-5 border border-[#2E2836] bg-[#131018] p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 border border-[#5B4930] bg-[#1B1622] shrink-0 overflow-hidden">
                {!portraitFailed ? (
                  <img
                    src={PORTRAIT_IMG}
                    alt="추방자 초상화"
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#C89B3C]">
                    EXILE
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-[#F3EDE2] truncate">
                    {profile.name}
                  </h2>
                  <span className="font-mono-num text-sm font-semibold text-[#C89B3C]">
                    Lv.{profile.level}
                  </span>
                </div>
                <div className="text-xs text-[#9E9589] font-mono-num mt-0.5">
                  {WEAPON_TYPE_LABELS[stats.weaponType]} · 추정 DPS{' '}
                  <strong className="text-[#FACC15]">{stats.estimatedDps.toLocaleString()}</strong>
                </div>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-num text-[#9E9589]">
                    <span>다음 레벨까지</span>
                    <span>
                      {profile.xp.toLocaleString()} / {xpNeeded.toLocaleString()} ({xpPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#221D2B]">
                    <div className="h-full bg-[#C89B3C]" style={{ width: `${xpPct}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Tier Currency Readout */}
            <div className="pt-3 border-t border-[#26202F] grid grid-cols-2 gap-2 text-xs font-mono-num">
              <div className="flex items-center justify-between">
                <span className="text-[#9E9589]">보유 골드</span>
                <span className="text-[#FACC15]">{profile.gold.toLocaleString()} G</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: CURRENCY_META.transmuteShards.color }}>변성의 파편</span>
                <span className="text-[#E6E0D4]">{profile.currencies.transmuteShards}</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: CURRENCY_META.regalShards.color }}>제왕의 파편</span>
                <span className="text-[#E6E0D4]">{profile.currencies.regalShards}</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: CURRENCY_META.chaosShards.color }}>혼돈의 결정</span>
                <span className="text-[#E6E0D4]">{profile.currencies.chaosShards}</span>
              </div>
              <div className="col-span-2 flex items-center justify-between">
                <span style={{ color: CURRENCY_META.bloodRelics.color }}>
                  핏빛 성유물 (피의 제단 타락)
                </span>
                <span className="text-[#FCA5A5] font-semibold">
                  {profile.currencies.bloodRelics}
                </span>
              </div>
            </div>

            {/* Key Combat Readiness Readout */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#26202F] text-xs font-mono-num">
              <div className="space-y-1">
                <div className="text-[#9E9589]">생명력 / 방어도</div>
                <div className="text-[#E6E0D4]">
                  HP {stats.maxHp} · 방어 {stats.armor}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[#9E9589]">치명타 / 흡혈</div>
                <div className="text-[#E6E0D4]">
                  {stats.critChance}% · 흡혈 {stats.leechPct}%
                </div>
              </div>
              <div className="col-span-2 pt-2 border-t border-[#26202F] flex items-center justify-between">
                <span className="text-[#9E9589]">저항 (상한 {stats.maxResCap}%)</span>
                <div className="flex items-center gap-3">
                  <span className={stats.fireRes < 0 ? 'text-[#F87171]' : 'text-[#EF6838]'}>
                    화 {stats.fireRes}%
                  </span>
                  <span className={stats.coldRes < 0 ? 'text-[#F87171]' : 'text-[#58A6FF]'}>
                    냉 {stats.coldRes}%
                  </span>
                  <span className={stats.lightningRes < 0 ? 'text-[#F87171]' : 'text-[#FACC15]'}>
                    번 {stats.lightningRes}%
                  </span>
                  <span className={stats.chaosRes < 0 ? 'text-[#F87171]' : 'text-[#C084FC]'}>
                    혼 {stats.chaosRes}%
                  </span>
                </div>
              </div>
            </div>

            {(stats.legacyDamageBonusPct > 0 || stats.legacyRarityBonusPct > 0) && (
              <div className="p-2.5 border border-[#4D3D24] bg-[#191510] text-xs text-[#E5C77B] font-mono-num">
                성약의 서 영구 유산: 피해 +{stats.legacyDamageBonusPct.toFixed(1)}% · 희귀도 +
                {stats.legacyRarityBonusPct}%
              </div>
            )}

            {stats.cursePenalty > 0 && (
              <div className="p-3 border border-[#7F1D1D] bg-[#1C1013] text-xs text-[#FCA5A5]">
                심연의 저주 적용 중: 모든 저항 -{stats.cursePenalty}% (장비 및 작업대 각인으로
                저항을 보완하십시오)
              </div>
            )}
          </div>

          {/* Right: Preparation & Sanctuary Actions */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <CampActionTile
              icon={<Backpack className="w-4 h-4 text-[#C89B3C]" />}
              title="장비 · 4단계 크래프팅"
              hotkey="I"
              subtitle={`보관함 ${profile.inventory.length}/28 · 작업대 각인 · 피의 제단 타락 · 티어 검사`}
              onClick={() => onOpenPanel('INVENTORY')}
            />
            <CampActionTile
              icon={<GitFork className="w-4 h-4 text-[#C89B3C]" />}
              title="패시브 스킬 트리"
              hotkey="P"
              subtitle={
                profile.passivePoints > 0
                  ? `투자 가능한 포인트 ${profile.passivePoints}점 보유 중`
                  : `활성화 노드 ${profile.unlockedNodes.length}개 · 초기화 가능`
              }
              highlight={profile.passivePoints > 0}
              onClick={() => onOpenPanel('PASSIVE')}
            />
            <CampActionTile
              icon={<Sparkles className="w-4 h-4 text-[#60A5FA]" />}
              title="스킬 & 보조 각인 연결"
              hotkey="K"
              subtitle="12종 스킬 × 8종 보조 각인(다중 투사체·연쇄·시체 폭발) 조합"
              onClick={() => onOpenPanel('SKILLS')}
            />
            <CampActionTile
              icon={<Compass className="w-4 h-4 text-[#C89B3C]" />}
              title="10액트 월드 지도"
              hotkey="M"
              subtitle={`액트 ${profile.progress.highestActUnlocked}/10 해금 · 이전 액트 반복 파밍`}
              onClick={() => onOpenPanel('MAP')}
            />
            <CampActionTile
              icon={<BookOpen className="w-4 h-4 text-[#F97316]" />}
              title="성약의 서 (계정 도감)"
              hotkey="C"
              subtitle={`유니크 ${codex.discoveredUniques.length}/10 · 보스 ${codex.defeatedBosses.length}/20 · 영구 보너스`}
              onClick={() => onOpenPanel('CODEX')}
            />
            <CampActionTile
              icon={<Flame className="w-4 h-4 text-[#C084FC]" />}
              title="잿빛 성유물함 (엔드게임)"
              hotkey="END"
              subtitle={
                profile.progress.reliquaryUnlocked
                  ? `차원석 ${profile.waystones.length}개 보유 · 우버 보스 정복 ${codex.reliquaryClears}회`
                  : 'Act 10 최종 보스 토벌 시 개방 (우버 차원석 파밍)'
              }
              highlight={profile.progress.reliquaryUnlocked && profile.waystones.length > 0}
              onClick={() => onOpenPanel('RELIQUARY')}
            />

            {/* Flask Tier Upgrade Vendor */}
            <div className="sm:col-span-2 border border-[#2E2836] bg-[#131018] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F3EDE2]">
                  <FlaskConical className="w-4 h-4 text-[#C89B3C]" />
                  <span>연금술 성소 — 플라스크 강화 (현재 T{currentFlaskTier})</span>
                </div>
                <p className="text-xs text-[#9E9589]">
                  거점에 복귀하면 모든 플라스크 충전량이 완충됩니다. 상위 액트를 해금하면 플라스크
                  회복량과 방어 버프를 강화할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                disabled={!canUpgradeFlask || profile.gold < flaskUpgradeCost}
                onClick={onUpgradeFlasks}
                className="px-4 py-2.5 border border-[#5B4930] bg-[#1F1A12] text-xs font-medium text-[#F5D28A] hover:bg-[#2C2418] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                {canUpgradeFlask
                  ? `T${currentFlaskTier + 1} 강화 (${flaskUpgradeCost} 골드)`
                  : '현재 최고 등급 (다음 액트 해금 필요)'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const CampActionTile: React.FC<{
  icon: React.ReactNode;
  title: string;
  hotkey: string;
  subtitle: string;
  highlight?: boolean;
  onClick: () => void;
}> = ({ icon, title, hotkey, subtitle, highlight, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-left border p-4 transition-colors flex flex-col justify-between gap-2.5 cursor-pointer ${
      highlight
        ? 'border-[#C89B3C] bg-[#1E1915] hover:bg-[#261F18]'
        : 'border-[#2E2836] bg-[#131018] hover:border-[#C89B3C]/70 hover:bg-[#191521]'
    }`}
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-sm font-semibold text-[#F3EDE2]">
        {icon}
        <span>{title}</span>
      </div>
      <span className="font-mono-num text-[11px] text-[#9E9589] shrink-0">[{hotkey}]</span>
    </div>
    <p className="text-xs text-[#A89E92] leading-relaxed">{subtitle}</p>
  </button>
);
