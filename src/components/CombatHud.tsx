import React from 'react';
import {
  ActDefinition,
  ActStageType,
  DerivedStats,
  HudSnapshot,
  PlayerProfile,
  SkillSlotKey,
  WaystoneItem,
} from '../game/types';
import { ELEMENT_LABELS, STAGE_LABELS } from '../game/data/acts';
import {
  SKILLS,
  SKILL_SLOT_ORDER,
  SUPPORT_RUNES,
  computeSkillManaAndCd,
} from '../game/data/skills';
import { xpRequiredForLevel } from '../game/progression';
import { MobileTouchPad } from './MobileTouchPad';
import {
  Backpack,
  BookOpen,
  Compass,
  Flame,
  GitFork,
  HelpCircle,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface CombatHudProps {
  act: ActDefinition;
  stage: ActStageType;
  waystone: WaystoneItem | null;
  profile: PlayerProfile;
  stats: DerivedStats;
  hud: HudSnapshot;
  muted: boolean;
  showTouchPad: boolean;
  onToggleMute: () => void;
  onUseFlask: (idx: number) => void;
  onUseSkill: (slot: SkillSlotKey) => void;
  onHoldSkill: (slot: 'LMB' | 'RMB', held: boolean) => void;
  onMoveVector: (vx: number, vy: number) => void;
  onDodge: () => void;
  onPickupLoot: () => void;
  onEnterPortal: () => void;
  onOpenPanel: (
    panel: 'INVENTORY' | 'PASSIVE' | 'SKILLS' | 'MAP' | 'CODEX' | 'CONTROLS' | 'PAUSE'
  ) => void;
}

export const CombatHud: React.FC<CombatHudProps> = ({
  act,
  stage,
  waystone,
  profile,
  stats,
  hud,
  muted,
  showTouchPad,
  onToggleMute,
  onUseFlask,
  onUseSkill,
  onHoldSkill,
  onMoveVector,
  onDodge,
  onPickupLoot,
  onEnterPortal,
  onOpenPanel,
}) => {
  const hpPct = hud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100)) : 0;
  const mpPct = hud.maxMana > 0 ? Math.max(0, Math.min(100, (hud.mana / hud.maxMana) * 100)) : 0;
  const xpNeeded = xpRequiredForLevel(profile.level);
  const xpPct = Math.min(100, (profile.xp / xpNeeded) * 100);
  const dodgeReady = hud.dodgeCooldownRemaining <= 0.01;

  const renderCenterIndicators = () => (
    <>
      {hud.bossInfo && (
        <div className="w-full bg-[#110E15]/92 border border-[#493A4F] px-3.5 py-2">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <div className="flex items-baseline gap-2 min-w-0">
              <span
                className={`font-display text-xs sm:text-sm font-semibold truncate ${
                  hud.bossInfo.tier === 'RARE' ? 'text-[#FACC15]' : 'text-[#F3EDE2]'
                }`}
              >
                {hud.bossInfo.name}
              </span>
              <span className="hidden sm:inline text-xs text-[#9E9589] truncate">
                {hud.bossInfo.title}
              </span>
            </div>
            <span className="text-[11px] sm:text-xs font-mono-num text-[#E6E0D4] shrink-0">
              {hud.bossInfo.hp.toLocaleString()} / {hud.bossInfo.maxHp.toLocaleString()}
              {hud.bossInfo.phase === 2 ? ' · 2페이즈' : ''}
            </span>
          </div>
          <div className="h-2 sm:h-2.5 w-full bg-[#241B20] overflow-hidden border border-[#3B262B]">
            <div
              className={`h-full transition-[width] duration-100 ${
                hud.bossInfo.tier === 'RARE' ? 'bg-[#CA8A04]' : 'bg-[#B91C1C]'
              }`}
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (hud.bossInfo.hp / hud.bossInfo.maxHp) * 100)
                )}%`,
              }}
            />
          </div>
          {hud.bossInfo.modifiers.length > 0 && (
            <div className="mt-1 text-[10px] sm:text-[11px] text-[#FDE047] truncate">
              속성: {hud.bossInfo.modifiers.join(' · ')}
            </div>
          )}
        </div>
      )}

      {hud.riftState && hud.riftState.active && (
        <div className="w-full bg-[#170F22]/92 border border-[#9333EA] px-3.5 py-2 space-y-1">
          <div className="flex items-center justify-between text-xs font-mono-num">
            <span className="font-semibold text-[#D8B4FE]">심연의 균열 폭주 중</span>
            <span className="text-[#FACC15]">
              {hud.riftState.kills} / {hud.riftState.targetKills} ·{' '}
              {hud.riftState.timeRemaining.toFixed(1)}초
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#241736] overflow-hidden">
            <div
              className="h-full bg-[#A855F7] transition-[width] duration-100"
              style={{
                width: `${Math.min(
                  100,
                  (hud.riftState.kills / Math.max(1, hud.riftState.targetKills)) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {hud.lowHpPulse && (
          <div className="bg-[#240D11]/92 border border-[#DC2626] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#FCA5A5]">
            심연의 맥박 · 회피 가속 +30%
          </div>
        )}
        {hud.perfectDodgeTimer > 0 && (
          <div className="bg-[#131C26]/92 border border-[#38BDF8] px-2.5 py-0.5 text-[10.5px] font-semibold font-mono-num text-[#7DD3FC]">
            완벽한 회피 · 치명타 +45% ({hud.perfectDodgeTimer.toFixed(1)}s)
          </div>
        )}
      </div>

      {hud.statusWarning && (
        <div className="bg-[#1B1114]/92 border border-[#C82333]/75 px-3 py-1 text-[11px] sm:text-xs text-[#FECACA] font-medium text-center">
          {hud.statusWarning}
        </div>
      )}

      {hud.activeBuffs.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {hud.activeBuffs.map((b) => (
            <div
              key={b.id}
              className="bg-[#14111A]/90 border border-[#362E42] px-2 py-0.5 text-[10.5px] font-mono-num text-[#E6E0D4]"
            >
              <span style={{ color: b.color }}>{b.label}</span> {b.remaining.toFixed(1)}s
            </div>
          ))}
        </div>
      )}
    </>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between select-none">
      {/* ==================== TOP BAR ==================== */}
      <div className="flex flex-col gap-1.5 p-2.5 sm:p-4">
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Act/Waystone & Stage Quota + Resistance readout */}
          <div className="pointer-events-auto bg-[#110E15]/94 border border-[#3E3548] px-3 sm:px-4 py-2 sm:py-2.5 space-y-1 sm:space-y-1.5 min-w-0 flex-1 max-w-[236px] sm:max-w-[304px] shadow-md">
            {waystone ? (
              <>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-xs sm:text-sm font-semibold text-[#D8B4FE] truncate">
                    {waystone.name}
                  </span>
                  <span className="text-[11px] sm:text-xs font-mono-num text-[#FACC15] shrink-0">
                    T{waystone.tier}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#D6CFC4] font-mono-num flex-wrap">
                  <span>Act {act.id}</span>
                  <span>·</span>
                  <span className="text-[#FACC15]">희귀 +{waystone.rarityBonusPct}%</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[13px] sm:text-sm font-semibold text-[#F5EFE6] truncate">
                    액트 {act.id}. {act.name}
                  </span>
                  <span className="text-[11px] sm:text-xs font-medium text-[#E5B853] whitespace-nowrap shrink-0">
                    {STAGE_LABELS[stage]}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#C2B9AC] font-mono-num">
                  <span>권장 Lv.{act.recommendedLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: ELEMENT_LABELS[act.primaryElement].color }}>
                    {ELEMENT_LABELS[act.primaryElement].name}
                  </span>
                </div>
                {stage === 'OUTSKIRTS' || stage === 'DEPTHS' ? (
                  <div className="pt-0.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono-num">
                      <span className="text-[#D6CFC4]">정화</span>
                      <span className={hud.portalActive ? 'text-[#FACC15]' : 'text-[#F5EFE6]'}>
                        {Math.min(hud.killsInStage, hud.quotaInStage)} / {hud.quotaInStage}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#241F2B] overflow-hidden">
                      <div
                        className="h-full bg-[#C89B3C] transition-[width] duration-150"
                        style={{
                          width: `${Math.min(100, (hud.killsInStage / hud.quotaInStage) * 100)}%`,
                        }}
                      />
                    </div>
                    {hud.portalActive && (
                      <button
                        type="button"
                        onClick={onEnterPortal}
                        className="mt-1 w-full py-1.5 bg-[#C89B3C] text-[#0B0A0D] text-xs font-semibold hover:bg-[#D8AD4E] transition-colors cursor-pointer"
                      >
                        다음 관문 차원문 진입
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="text-[11px] sm:text-xs font-medium text-[#FCA5A5] pt-0.5">
                    보스 결전 · 붉은 장판 회피
                  </div>
                )}
              </>
            )}

            <div className="pt-1 border-t border-[#3E3548]/80 flex items-center gap-2 sm:gap-3 text-[11px] font-mono-num flex-wrap">
              <span className={stats.fireRes < 0 ? 'text-[#F87171]' : 'text-[#FB923C]'}>
                화 {stats.fireRes}%
              </span>
              <span className={stats.coldRes < 0 ? 'text-[#F87171]' : 'text-[#7DD3FC]'}>
                냉 {stats.coldRes}%
              </span>
              <span className={stats.lightningRes < 0 ? 'text-[#F87171]' : 'text-[#FDE047]'}>
                번 {stats.lightningRes}%
              </span>
              <span className={stats.chaosRes < 0 ? 'text-[#F87171]' : 'text-[#D8B4FE]'}>
                혼 {stats.chaosRes}%
              </span>
            </div>
          </div>

          {/* Top-Center (Desktop >= md): Boss Bar, Abyssal Rift Bar, Status Warnings, Buffs */}
          <div className="hidden md:flex flex-1 max-w-xl flex-col items-center gap-2 pt-1">
            {renderCenterIndicators()}
          </div>

          {/* Top-Right: Minimap Radar + Quick System Actions */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
            <div className="bg-[#110E15]/88 border border-[#2E2836] p-1.5 sm:p-2">
              <div className="relative w-24 h-16 sm:w-36 sm:h-24 bg-[#0A080D] border border-[#25202C] overflow-hidden">
                {hud.minimap.map((m, idx) => {
                  const color =
                    m.kind === 'PLAYER'
                      ? '#F3EDE2'
                      : m.kind === 'BOSS'
                      ? '#EF4444'
                      : m.kind === 'RARE'
                      ? '#FACC15'
                      : m.kind === 'CHAMPION'
                      ? '#3B82F6'
                      : m.kind === 'PORTAL'
                      ? '#FDE047'
                      : m.kind === 'RIFT'
                      ? '#A855F7'
                      : m.kind === 'ALTAR'
                      ? '#DC2626'
                      : m.kind === 'LOOT'
                      ? '#F97316'
                      : '#7A7285';
                  const size =
                    m.kind === 'BOSS' || m.kind === 'PORTAL'
                      ? 7
                      : m.kind === 'RIFT' || m.kind === 'ALTAR'
                      ? 6
                      : m.kind === 'PLAYER'
                      ? 5
                      : 3.5;
                  return (
                    <div
                      key={idx}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `${m.x * 100}%`,
                        top: `${m.y * 100}%`,
                        width: size,
                        height: size,
                        backgroundColor: color,
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-1 flex items-center justify-between text-[9.5px] sm:text-[10px] text-[#9E9589]">
                <span>미니맵</span>
                <span className="font-mono-num">처치 {hud.killsInStage}</span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onOpenPanel('CONTROLS')}
                title="조작법 안내 (H)"
                aria-label="조작법 안내"
                className="p-1.5 sm:p-2 bg-[#14111A]/90 border border-[#2E2836] text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('CODEX')}
                title="성약의 서 도감 (C)"
                aria-label="성약의 서 도감"
                className="p-1.5 sm:p-2 bg-[#14111A]/90 border border-[#2E2836] text-[#C89B3C] hover:text-white hover:border-[#C89B3C] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? '소리 켜기' : '음소거'}
                aria-label={muted ? '소리 켜기' : '음소거'}
                className="p-1.5 sm:p-2 bg-[#14111A]/90 border border-[#2E2836] text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('PAUSE')}
                title="일시정지 (Esc)"
                aria-label="일시정지 메뉴"
                className="px-2 sm:px-2.5 py-1.5 sm:py-2 bg-[#14111A]/90 border border-[#2E2836] text-[11px] sm:text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>메뉴</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile (< md) Full-Width Boss / Rift / Status Indicators */}
        <div className="flex md:hidden flex-col items-center gap-1.5">
          {renderCenterIndicators()}
        </div>
      </div>

      {/* ==================== BOTTOM CONTROLS & CLASSIC ARPG BAR ==================== */}
      <div className="flex flex-col">
        {/* Desktop Combat log & Event/Loot interaction helper */}
        {!showTouchPad && (
          <div className="hidden md:flex items-end justify-between px-4 pb-2 gap-3">
            <div className="space-y-0.5 max-w-sm">
              {hud.combatLog.slice(0, 3).map((line, i) => (
                <div
                  key={i}
                  className="text-[11px] text-[#B5ABA0] bg-[#0B0A0D]/72 px-2 py-0.5 truncate"
                  style={{ opacity: 1 - i * 0.25 }}
                >
                  {line}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {hud.nearbyEventPrompt && (
                <button
                  type="button"
                  onClick={onPickupLoot}
                  className="pointer-events-auto px-3.5 py-1.5 bg-[#24132C]/95 border border-[#A855F7] text-xs font-semibold text-[#F3E8FF] hover:bg-[#341A40] whitespace-nowrap cursor-pointer"
                >
                  [F] {hud.nearbyEventPrompt}
                </button>
              )}
              {hud.nearbyLootCount > 0 && (
                <button
                  type="button"
                  onClick={onPickupLoot}
                  className="pointer-events-auto px-3.5 py-1.5 bg-[#1B1622]/95 border border-[#C89B3C] text-xs text-[#F5ECD9] hover:bg-[#2A2233] whitespace-nowrap cursor-pointer"
                >
                  주변 전리품 획득 [F] ({hud.nearbyLootCount})
                </button>
              )}
            </div>
          </div>
        )}

        {/* Twin-Thumb Virtual Joystick & Touch Skill Pad (Mobile / iPhone / Touch Enabled) */}
        {showTouchPad && (
          <MobileTouchPad
            profile={profile}
            stats={stats}
            hud={hud}
            onMoveVector={onMoveVector}
            onHoldSkill={onHoldSkill}
            onTapSkill={onUseSkill}
            onDodge={onDodge}
            onInteract={onPickupLoot}
            onEnterPortal={onEnterPortal}
          />
        )}

        {/* Compact Mobile Bottom Status & Flask Strip (< md) */}
        <div className="pointer-events-auto md:hidden bg-[#0F0C13]/96 border-t border-[#3E3548] px-2 py-2 space-y-1.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="relative h-6 bg-[#1E0E13] border border-[#73424B] overflow-hidden flex items-center justify-between px-2.5 text-xs font-mono-num">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#991B1B] to-[#DC2626] transition-[width] duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <span className="relative z-10 font-bold text-white drop-shadow">HP</span>
              <span className="relative z-10 font-semibold text-white drop-shadow">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="relative h-6 bg-[#0C1426] border border-[#495F8A] overflow-hidden flex items-center justify-between px-2.5 text-xs font-mono-num">
              {stats.keystones.bloodMagic ? (
                <span className="relative z-10 font-semibold text-[#FCA5A5] mx-auto">피의 마법</span>
              ) : (
                <>
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] transition-[width] duration-100"
                    style={{ width: `${mpPct}%` }}
                  />
                  <span className="relative z-10 font-bold text-white drop-shadow">MP</span>
                  <span className="relative z-10 font-semibold text-white drop-shadow">
                    {hud.mana}/{hud.maxMana}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5 shrink-0">
              {profile.flasks.map((flask, idx) => {
                const live = hud.flasks[idx] ?? {
                  currentCharges: flask.currentCharges,
                  maxCharges: flask.maxCharges,
                  activeRemaining: 0,
                };
                const fillPct = (live.currentCharges / live.maxCharges) * 100;
                const canUse = live.currentCharges >= flask.chargesPerUse;
                const flaskColor =
                  flask.kind === 'LIFE'
                    ? '#DC2626'
                    : flask.kind === 'MANA'
                    ? '#2563EB'
                    : flask.kind === 'QUICKSILVER'
                    ? '#38BDF8'
                    : '#D97706';
                return (
                  <button
                    key={flask.id}
                    type="button"
                    onClick={() => onUseFlask(idx)}
                    aria-label={flask.name}
                    className={`relative w-8 h-8 border bg-[#16121C] overflow-hidden flex items-center justify-between px-1 text-[11px] font-mono-num cursor-pointer ${
                      live.activeRemaining > 0
                        ? 'border-[#FACC15]'
                        : canUse
                        ? 'border-[#544763]'
                        : 'border-[#25202D] opacity-60'
                    }`}
                  >
                    <div
                      className="absolute bottom-0 left-0 right-0 opacity-75"
                      style={{ height: `${fillPct}%`, backgroundColor: flaskColor }}
                    />
                    <span className="relative z-10 font-bold text-white drop-shadow">{idx + 1}</span>
                    <span className="relative z-10 text-[10px] font-semibold text-white drop-shadow">
                      {Math.floor(live.currentCharges / flask.chargesPerUse)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => onOpenPanel('INVENTORY')}
                className="px-1.5 py-1.5 border border-[#3E3548] bg-[#191521] text-[10.5px] font-medium text-[#F5EFE6] flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <Backpack className="w-3 h-3 text-[#E5B853] shrink-0" />
                <span>장비</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('PASSIVE')}
                className={`px-1.5 py-1.5 border bg-[#191521] text-[10.5px] font-medium flex items-center gap-0.5 whitespace-nowrap cursor-pointer ${
                  profile.passivePoints > 0
                    ? 'border-[#C89B3C] text-[#FDE047]'
                    : 'border-[#3E3548] text-[#F5EFE6]'
                }`}
              >
                <GitFork className="w-3 h-3 text-[#E5B853] shrink-0" />
                <span>패시브{profile.passivePoints > 0 ? `+${profile.passivePoints}` : ''}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('SKILLS')}
                className="px-1.5 py-1.5 border border-[#3E3548] bg-[#191521] text-[10.5px] font-medium text-[#F5EFE6] flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#7DD3FC] shrink-0" />
                <span>스킬</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('MAP')}
                className="px-1.5 py-1.5 border border-[#3E3548] bg-[#191521] text-[10.5px] font-medium text-[#F5EFE6] flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3 h-3 text-[#E5B853] shrink-0" />
                <span>지도</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-num text-[#C2B9AC]">
            <span>
              <strong className="text-[#F5EFE6]">Lv.{profile.level}</strong> ({xpPct.toFixed(0)}%)
            </span>
            <span>
              {profile.gold.toLocaleString()}G · 변성 {profile.currencies.transmuteShards} · 혼돈{' '}
              {profile.currencies.chaosShards}
            </span>
          </div>
          <div className="h-1 w-full bg-[#1C1824] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8F6B24] to-[#E5B853]"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Classic Desktop HUD Dock (>= md) */}
        <div className="pointer-events-auto hidden md:block bg-[#0F0C13]/95 border-t border-[#2E2836] px-4 py-2.5">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            {/* LEFT: Crimson Life Orb + 4 Flasks */}
            <div className="flex items-center gap-3 shrink-0">
              <div
                className={`relative w-16 h-16 rounded-full border-2 bg-[#1A0C10] overflow-hidden flex items-center justify-center ${
                  hud.lowHpPulse ? 'border-[#EF4444]' : 'border-[#594632]'
                }`}
              >
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#7F1D1D] via-[#B91C1C] to-[#DC2626] transition-[height] duration-100"
                  style={{ height: `${hpPct}%` }}
                />
                <div className="relative z-10 text-center leading-tight">
                  <div className="font-mono-num text-xs font-bold text-white drop-shadow">
                    {hud.hp}
                  </div>
                  <div className="font-mono-num text-[10px] text-white/80">/{hud.maxHp}</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {profile.flasks.map((flask, idx) => {
                  const live = hud.flasks[idx] ?? {
                    currentCharges: flask.currentCharges,
                    maxCharges: flask.maxCharges,
                    activeRemaining: 0,
                  };
                  const fillPct = (live.currentCharges / live.maxCharges) * 100;
                  const canUse = live.currentCharges >= flask.chargesPerUse;
                  const flaskColor =
                    flask.kind === 'LIFE'
                      ? '#DC2626'
                      : flask.kind === 'MANA'
                      ? '#2563EB'
                      : flask.kind === 'QUICKSILVER'
                      ? '#38BDF8'
                      : '#D97706';
                  return (
                    <button
                      key={flask.id}
                      type="button"
                      onClick={() => onUseFlask(idx)}
                      title={`${flask.name}: ${flask.description}${
                        flask.flavorText ? `\n${flask.flavorText}` : ''
                      }`}
                      className={`relative w-10 h-14 border bg-[#16121C] overflow-hidden flex flex-col justify-between p-1 transition-colors cursor-pointer ${
                        live.activeRemaining > 0
                          ? 'border-[#FACC15]'
                          : canUse
                          ? 'border-[#453B52] hover:border-[#C89B3C]'
                          : 'border-[#25202D] opacity-55'
                      }`}
                    >
                      <div
                        className="absolute bottom-0 left-0 right-0 opacity-75 transition-[height] duration-150"
                        style={{ height: `${fillPct}%`, backgroundColor: flaskColor }}
                      />
                      <span className="relative z-10 text-[10px] font-mono-num font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="relative z-10 text-[9px] font-mono-num text-white/90 text-center">
                        {Math.floor(live.currentCharges / flask.chargesPerUse)}회
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CENTER: 5 Active Skills (+ Support Tags) + Dodge Roll */}
            <div className="flex items-center gap-2">
              {SKILL_SLOT_ORDER.map((slot) => {
                const skillId = profile.skillLoadout[slot];
                const skill = SKILLS[skillId];
                const supports = profile.skillSupports[slot] ?? [];
                const calc = computeSkillManaAndCd(skill, supports, stats.attackSpeed);
                const cd = hud.skillCooldowns[slot];
                const onCd = cd && cd.remaining > 0.04;
                const cdPct = onCd ? Math.min(100, (cd.remaining / cd.max) * 100) : 0;
                const keyLabel = slot === 'LMB' ? '좌클릭' : slot === 'RMB' ? '우클릭' : slot;
                const supportSummary = supports
                  .map((r) => SUPPORT_RUNES[r]?.shortTag ?? '')
                  .filter(Boolean)
                  .join('·');

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onUseSkill(slot)}
                    title={`${skill.name} (${
                      stats.keystones.bloodMagic ? `HP ${calc.manaCost}` : `MP ${calc.manaCost}`
                    }${supportSummary ? ` · 각인: ${supportSummary}` : ''}) — ${
                      skill.description
                    }\n${skill.flavorText}`}
                    className="relative w-14 h-14 border border-[#3C3348] bg-[#17131E] hover:border-[#C89B3C] overflow-hidden flex flex-col items-center justify-between p-1 transition-colors cursor-pointer"
                  >
                    <div
                      className="absolute inset-0 opacity-15"
                      style={{ backgroundColor: skill.color }}
                    />
                    {onCd && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/75"
                        style={{ height: `${cdPct}%` }}
                      />
                    )}
                    <span className="relative z-10 text-[9px] font-mono-num text-[#9E9589]">
                      {keyLabel}
                    </span>
                    <span
                      className="relative z-10 text-[11px] font-semibold leading-tight text-center line-clamp-1"
                      style={{ color: skill.color }}
                    >
                      {skill.name.slice(0, 4)}
                    </span>
                    <span className="relative z-10 text-[8.5px] font-mono-num text-[#C2B9AC] truncate max-w-full">
                      {onCd
                        ? `${cd.remaining.toFixed(1)}s`
                        : supportSummary
                        ? supportSummary
                        : calc.manaCost > 0
                        ? `MP ${calc.manaCost}`
                        : '기본'}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onDodge}
                title="회피 구르기 (Space) — 0.34초 무적 프레임 · 직전 회피 시 완벽한 회피 발동"
                className={`relative w-16 h-14 border bg-[#17131E] overflow-hidden flex flex-col items-center justify-between p-1.5 transition-colors cursor-pointer ${
                  hud.isDodging
                    ? 'border-[#FDE047]'
                    : hud.perfectDodgeTimer > 0
                    ? 'border-[#38BDF8]'
                    : hud.lowHpPulse
                    ? 'border-[#EF4444]'
                    : dodgeReady
                    ? 'border-[#C89B3C]/80 hover:border-[#FACC15]'
                    : 'border-[#2E2836] opacity-70'
                }`}
              >
                {!dodgeReady && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-black/75"
                    style={{
                      height: `${(hud.dodgeCooldownRemaining / hud.dodgeCooldownMax) * 100}%`,
                    }}
                  />
                )}
                <span className="relative z-10 text-[9px] font-mono-num text-[#C89B3C]">SPACE</span>
                <span className="relative z-10 text-[11px] font-semibold text-[#F3EDE2]">
                  {hud.isDodging ? '무적' : hud.lowHpPulse ? '가속' : '회피'}
                </span>
                <span className="relative z-10 text-[9px] font-mono-num text-[#9E9589]">
                  {dodgeReady ? '준비됨' : `${hud.dodgeCooldownRemaining.toFixed(1)}s`}
                </span>
              </button>
            </div>

            {/* RIGHT: Character Drawer Buttons + Sapphire Mana Orb */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onOpenPanel('INVENTORY')}
                  className="px-2 py-1 border border-[#2E2836] bg-[#16121C] hover:border-[#C89B3C] text-[11px] text-[#E6E0D4] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Backpack className="w-3 h-3 text-[#C89B3C]" />
                  <span>장비 [I]</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPanel('PASSIVE')}
                  className={`px-2 py-1 border bg-[#16121C] text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    profile.passivePoints > 0
                      ? 'border-[#C89B3C] text-[#FDE047]'
                      : 'border-[#2E2836] text-[#E6E0D4] hover:border-[#C89B3C]'
                  }`}
                >
                  <GitFork className="w-3 h-3 text-[#C89B3C]" />
                  <span>
                    패시브 [P]{profile.passivePoints > 0 ? ` (${profile.passivePoints})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPanel('SKILLS')}
                  className="px-2 py-1 border border-[#2E2836] bg-[#16121C] hover:border-[#C89B3C] text-[11px] text-[#E6E0D4] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[#60A5FA]" />
                  <span>스킬 [K]</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPanel('MAP')}
                  className="px-2 py-1 border border-[#2E2836] bg-[#16121C] hover:border-[#C89B3C] text-[11px] text-[#E6E0D4] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-3 h-3 text-[#C89B3C]" />
                  <span>지도 [M]</span>
                </button>
              </div>

              <div className="relative w-16 h-16 rounded-full border-2 border-[#3C4B68] bg-[#0B1222] overflow-hidden flex items-center justify-center">
                {stats.keystones.bloodMagic ? (
                  <div className="relative z-10 text-center px-1">
                    <Flame className="w-4 h-4 text-[#DC2626] mx-auto" />
                    <div className="text-[9px] text-[#FCA5A5]">피의 마법</div>
                  </div>
                ) : (
                  <>
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#1E3A8A] via-[#2563EB] to-[#3B82F6] transition-[height] duration-100"
                      style={{ height: `${mpPct}%` }}
                    />
                    <div className="relative z-10 text-center leading-tight">
                      <div className="font-mono-num text-xs font-bold text-white drop-shadow">
                        {hud.mana}
                      </div>
                      <div className="font-mono-num text-[10px] text-white/80">/{hud.maxMana}</div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto mt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#9E9589] mb-1">
              <span className="flex items-center gap-2">
                <Shield className="w-3 h-3 text-[#C89B3C]" />
                <span className="text-[#E6E0D4] font-semibold">Lv.{profile.level}</span>
                <span>·</span>
                <span>
                  EXP {profile.xp.toLocaleString()} / {xpNeeded.toLocaleString()} ({xpPct.toFixed(1)}%)
                </span>
              </span>
              <span>
                골드 {profile.gold.toLocaleString()} · 변성 {profile.currencies.transmuteShards} ·
                제왕 {profile.currencies.regalShards} · 혼돈 {profile.currencies.chaosShards} ·
                성유물 {profile.currencies.bloodRelics}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#1C1824] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8F6B24] to-[#E5B853] transition-[width] duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
