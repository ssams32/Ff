import React, { useState } from 'react';
import {
  DerivedStats,
  PlayerProfile,
  SkillId,
  SkillSlotKey,
  SupportRuneId,
} from '../game/types';
import {
  ALL_SKILLS,
  ALL_SUPPORT_RUNES,
  SKILLS,
  SKILL_SLOT_ORDER,
  SUPPORT_RUNES,
  WEAPON_TYPE_LABELS,
  computeSkillManaAndCd,
} from '../game/data/skills';
import { ELEMENT_LABELS } from '../game/data/acts';
import { Link2, X } from 'lucide-react';

interface SkillLoadoutModalProps {
  profile: PlayerProfile;
  stats: DerivedStats;
  onAssignSkill: (slot: SkillSlotKey, skillId: SkillId) => void;
  onToggleSupportRune: (slot: SkillSlotKey, runeId: SupportRuneId) => void;
  onClose: () => void;
}

const SLOT_LABELS_KR: Record<SkillSlotKey, string> = {
  LMB: '마우스 좌클릭 (주 공격)',
  RMB: '마우스 우클릭 (보조 공격)',
  Q: 'Q 스킬',
  E: 'E 스킬',
  R: 'R 스킬',
};

export const SkillLoadoutModal: React.FC<SkillLoadoutModalProps> = ({
  profile,
  stats,
  onAssignSkill,
  onToggleSupportRune,
  onClose,
}) => {
  const [activeSlot, setActiveSlot] = useState<SkillSlotKey>('RMB');

  const activeSkill = SKILLS[profile.skillLoadout[activeSlot]];
  const linkedRunes = profile.skillSupports[activeSlot] ?? [];
  const activeCalc = computeSkillManaAndCd(activeSkill, linkedRunes, stats.attackSpeed);

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl max-h-[90vh] bg-[#131018] border border-[#3B3348] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2E2836] gap-4">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
              자유 스킬 &amp; 보조 각인 조합
            </h2>
            <span className="text-xs text-[#9E9589]">
              현재 무기: {WEAPON_TYPE_LABELS[stats.weaponType]} · 추천 무기 일치 시 피해 +20% · 슬롯당 보조 각인 최대 2개 연결
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기 [K]</span>
          </button>
        </div>

        {/* Top: Active 5-Slot Bar Selector */}
        <div className="p-4 border-b border-[#2E2836] bg-[#100D14]">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {SKILL_SLOT_ORDER.map((slot) => {
              const sk = SKILLS[profile.skillLoadout[slot]];
              const slotSupports = profile.skillSupports[slot] ?? [];
              const calc = computeSkillManaAndCd(sk, slotSupports, stats.attackSpeed);
              const isSelected = activeSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setActiveSlot(slot)}
                  className={`text-left p-3 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#C89B3C] bg-[#211B29]'
                      : 'border-[#2E2836] bg-[#16121C] hover:border-[#554865]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9E9589]">
                    <span>{SLOT_LABELS_KR[slot]}</span>
                    <span className="text-[#C89B3C]">{slotSupports.length}/2</span>
                  </div>
                  <div className="text-sm font-semibold mt-1 truncate" style={{ color: sk.color }}>
                    {sk.name}
                  </div>
                  <div className="text-[11px] text-[#B5ABA0] font-mono-num mt-0.5">
                    {stats.keystones.bloodMagic ? `HP ${calc.manaCost}` : `MP ${calc.manaCost}`} ·{' '}
                    {calc.cooldown}s
                  </div>
                  <div className="mt-1.5 text-[10px] truncate">
                    {slotSupports.length > 0 ? (
                      slotSupports.map((rId, i) => (
                        <span key={rId}>
                          {i > 0 && <span className="text-[#5E556B]"> · </span>}
                          <span style={{ color: SUPPORT_RUNES[rId].color }}>
                            {SUPPORT_RUNES[rId].shortTag}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="text-[#645C70]">연결된 각인 없음</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle: Support Rune Link Panel for Selected Slot */}
        <div className="px-5 py-4 border-b border-[#2E2836] bg-[#15111C]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs">
              <Link2 className="w-4 h-4 text-[#C89B3C]" />
              <span className="font-semibold text-[#F3EDE2]">
                [{activeSlot}] {activeSkill.name} 보조 각인 연결
              </span>
              <span className="text-[#9E9589] font-mono-num">
                ({linkedRunes.length}/2 장착)
              </span>
            </div>
            <div className="text-xs font-mono-num text-[#C2B9AC] flex items-center gap-2">
              <span>
                최종 소모:{' '}
                <strong className="text-[#F3EDE2]">
                  {stats.keystones.bloodMagic
                    ? `생명력 ${activeCalc.manaCost}`
                    : `마나 ${activeCalc.manaCost}`}
                </strong>
              </span>
              <span className="text-[#554B63]">·</span>
              <span>
                최종 쿨타임: <strong className="text-[#F3EDE2]">{activeCalc.cooldown}초</strong>
              </span>
              {activeSkill.damageMultiplier > 0 && (
                <>
                  <span className="text-[#554B63]">·</span>
                  <span>
                    최종 배율:{' '}
                    <strong className="text-[#FACC15]">
                      {Math.round(activeCalc.damageMult * 100)}%
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {ALL_SUPPORT_RUNES.map((rune) => {
              const isLinked = linkedRunes.includes(rune.id);
              const isFull = !isLinked && linkedRunes.length >= 2;
              return (
                <button
                  key={rune.id}
                  type="button"
                  onClick={() => onToggleSupportRune(activeSlot, rune.id)}
                  className={`text-left p-2.5 border transition-colors cursor-pointer ${
                    isLinked
                      ? 'border-[#C89B3C] bg-[#241D2E]'
                      : isFull
                      ? 'border-[#26202F] bg-[#120F17] opacity-65 hover:opacity-100 hover:border-[#4F4361]'
                      : 'border-[#2E2836] bg-[#181420] hover:border-[#635478]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate" style={{ color: rune.color }}>
                      {rune.name}
                    </span>
                    <span
                      className={`text-[10px] font-mono-num whitespace-nowrap shrink-0 ${
                        isLinked ? 'text-[#C89B3C]' : 'text-[#8C8277]'
                      }`}
                    >
                      {isLinked ? '연결됨' : `MP x${rune.manaMultiplier.toFixed(2)}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B5ABA0] leading-snug mt-1">
                    {rune.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom: All 12 Active Skills Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="text-xs text-[#9E9589] mb-3">
            액티브 스킬 교체 — 아래 스킬을 클릭해 <strong className="text-[#F3EDE2]">{activeSlot}</strong> 슬롯에 배치합니다.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_SKILLS.map((sk) => {
              const equippedSlot = SKILL_SLOT_ORDER.find(
                (s) => profile.skillLoadout[s] === sk.id
              );
              const isCurrentSlot = profile.skillLoadout[activeSlot] === sk.id;
              const hasSynergy =
                sk.preferredWeapon === 'ANY' || sk.preferredWeapon === stats.weaponType;

              return (
                <button
                  key={sk.id}
                  type="button"
                  title={sk.flavorText}
                  onClick={() => onAssignSkill(activeSlot, sk.id)}
                  className={`text-left p-3.5 border transition-colors flex flex-col justify-between gap-2 cursor-pointer ${
                    isCurrentSlot
                      ? 'border-[#C89B3C] bg-[#221C2B]'
                      : 'border-[#2E2836] bg-[#17131E] hover:border-[#5D4F70]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm" style={{ color: sk.color }}>
                        {sk.name}
                      </span>
                      {equippedSlot && (
                        <span className="text-[11px] font-mono-num text-[#C89B3C] whitespace-nowrap shrink-0">
                          [{equippedSlot} 장착 중]
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9E9589] font-mono-num flex items-center gap-1.5 flex-wrap">
                      <span style={{ color: ELEMENT_LABELS[sk.element].color }}>
                        {ELEMENT_LABELS[sk.element].name}
                      </span>
                      <span>·</span>
                      <span>MP {sk.manaCost}</span>
                      <span>·</span>
                      <span>기본 {sk.cooldown}s</span>
                      {sk.damageMultiplier > 0 && (
                        <>
                          <span>·</span>
                          <span>배율 {Math.round(sk.damageMultiplier * 100)}%</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-[#C2B9AC] leading-relaxed pt-1">{sk.description}</p>
                    <p className="font-display text-[11px] text-[#A89B89] leading-relaxed pt-1 border-t border-[#26202F]/80">
                      {sk.flavorText}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#26202F] flex items-center justify-between text-[11px]">
                    <span className={hasSynergy ? 'text-[#86EFAC]' : 'text-[#8C8277]'}>
                      추천 무기: {WEAPON_TYPE_LABELS[sk.preferredWeapon]}
                      {hasSynergy && sk.preferredWeapon !== 'ANY' ? ' (+20%)' : ''}
                    </span>
                    <span className="text-[#C89B3C] whitespace-nowrap shrink-0">
                      {isCurrentSlot ? '선택됨' : `${activeSlot}에 배치`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
