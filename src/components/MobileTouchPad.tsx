import React, { useRef, useState } from 'react';
import {
  DerivedStats,
  HudSnapshot,
  PlayerProfile,
  SkillSlotKey,
} from '../game/types';
import { SKILLS, computeSkillManaAndCd } from '../game/data/skills';

interface MobileTouchPadProps {
  profile: PlayerProfile;
  stats: DerivedStats;
  hud: HudSnapshot;
  onMoveVector: (vx: number, vy: number) => void;
  onHoldSkill: (slot: 'LMB' | 'RMB', held: boolean) => void;
  onTapSkill: (slot: SkillSlotKey) => void;
  onDodge: () => void;
  onInteract: () => void;
  onEnterPortal: () => void;
}

const STICK_RADIUS = 38;

export const MobileTouchPad: React.FC<MobileTouchPadProps> = ({
  profile,
  stats,
  hud,
  onMoveVector,
  onHoldSkill,
  onTapSkill,
  onDodge,
  onInteract,
  onEnterPortal,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activeTouchIdRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(STICK_RADIUS, dist);
    const nx = dist > 0.5 ? (dx / dist) * clamped : 0;
    const ny = dist > 0.5 ? (dy / dist) * clamped : 0;
    setKnob({ x: nx, y: ny });
    onMoveVector(nx / STICK_RADIUS, ny / STICK_RADIUS);
  };

  const resetStick = () => {
    activeTouchIdRef.current = null;
    pointerActiveRef.current = false;
    setKnob({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  const handleStickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeTouchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    activeTouchIdRef.current = t.identifier;
    updateStickFromClient(t.clientX, t.clientY);
  };

  const handleStickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === activeTouchIdRef.current) {
        updateStickFromClient(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleStickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchIdRef.current) {
        resetStick();
        break;
      }
    }
  };

  const dodgeReady = hud.dodgeCooldownRemaining <= 0.01;

  const renderSkillBtn = (
    slot: SkillSlotKey,
    sizeClass: string,
    labelOverride?: string,
    holdable?: boolean
  ) => {
    const sk = SKILLS[profile.skillLoadout[slot]];
    const supports = profile.skillSupports[slot] ?? [];
    const calc = computeSkillManaAndCd(sk, supports, stats.attackSpeed);
    const cd = hud.skillCooldowns[slot];
    const onCd = cd && cd.remaining > 0.04;
    const cdPct = onCd ? Math.min(100, (cd.remaining / cd.max) * 100) : 0;

    if (holdable && (slot === 'LMB' || slot === 'RMB')) {
      return (
        <button
          key={slot}
          type="button"
          aria-label={`${labelOverride ?? slot} ${sk.name}`}
          onTouchStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onHoldSkill(slot, true);
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onHoldSkill(slot, false);
          }}
          onTouchCancel={(e) => {
            e.stopPropagation();
            onHoldSkill(slot, false);
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
            onHoldSkill(slot, true);
          }}
          onMouseUp={(e) => {
            e.stopPropagation();
            onHoldSkill(slot, false);
          }}
          onMouseLeave={() => onHoldSkill(slot, false)}
          className={`relative ${sizeClass} rounded-full border-2 bg-[#16111D]/90 active:scale-95 overflow-hidden flex flex-col items-center justify-center touch-none select-none cursor-pointer ${
            slot === 'LMB'
              ? 'border-[#C89B3C] shadow-[0_0_16px_rgba(200,155,60,0.28)]'
              : 'border-[#544668]'
          }`}
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{ backgroundColor: sk.color }}
          />
          {onCd && (
            <div
              className="absolute bottom-0 left-0 right-0 bg-black/75"
              style={{ height: `${cdPct}%` }}
            />
          )}
          <span className="relative z-10 text-[10px] font-mono-num font-semibold text-[#E5B853]">
            {labelOverride ?? slot}
          </span>
          <span
            className="relative z-10 text-xs font-bold leading-tight px-1 truncate max-w-full drop-shadow"
            style={{ color: sk.color }}
          >
            {sk.name.slice(0, 4)}
          </span>
          {calc.manaCost > 0 && (
            <span className="relative z-10 text-[9.5px] font-mono-num text-[#D6CFC4]">
              {onCd ? `${cd.remaining.toFixed(1)}s` : `${calc.manaCost}`}
            </span>
          )}
        </button>
      );
    }

    return (
      <button
        key={slot}
        type="button"
        aria-label={`${slot} ${sk.name}`}
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onTapSkill(slot);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onTapSkill(slot);
        }}
        className={`relative ${sizeClass} rounded-full border border-[#4B3F5C] bg-[#16111D]/88 active:scale-95 overflow-hidden flex flex-col items-center justify-center touch-none select-none cursor-pointer`}
      >
        <div className="absolute inset-0 opacity-18" style={{ backgroundColor: sk.color }} />
        {onCd && (
          <div
            className="absolute bottom-0 left-0 right-0 bg-black/75"
            style={{ height: `${cdPct}%` }}
          />
        )}
        <span className="relative z-10 text-[10px] font-mono-num font-semibold text-[#C2B9AC]">{slot}</span>
        <span
          className="relative z-10 text-[11px] font-bold leading-tight truncate max-w-full px-1 drop-shadow"
          style={{ color: sk.color }}
        >
          {sk.name.slice(0, 3)}
        </span>
        <span className="relative z-10 text-[9px] font-mono-num text-[#E6E0D4]">
          {onCd ? `${cd.remaining.toFixed(1)}s` : calc.manaCost > 0 ? `${calc.manaCost}` : ''}
        </span>
      </button>
    );
  };

  return (
    <div
      data-testid="mobile-touch-pad"
      className="pointer-events-none flex items-end justify-between px-3 pb-2.5 gap-3 select-none"
    >
      {/* Left Thumb Virtual Analog Joystick */}
      <div
        ref={baseRef}
        data-testid="virtual-joystick"
        aria-label="이동 조이스틱"
        onTouchStart={handleStickTouchStart}
        onTouchMove={handleStickTouchMove}
        onTouchEnd={handleStickTouchEnd}
        onTouchCancel={handleStickTouchEnd}
        onMouseDown={(e) => {
          e.stopPropagation();
          pointerActiveRef.current = true;
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (!pointerActiveRef.current) return;
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onMouseUp={() => {
          if (pointerActiveRef.current) resetStick();
        }}
        onMouseLeave={() => {
          if (pointerActiveRef.current) resetStick();
        }}
        className="pointer-events-auto relative w-28 h-28 rounded-full border-2 border-[#C89B3C]/55 bg-[#110D17]/65 flex items-center justify-center touch-none shrink-0"
      >
        <div className="w-12 h-12 rounded-full border border-[#3E354B]/70" />
        <div
          className="absolute w-11 h-11 rounded-full bg-[#C89B3C]/85 border border-[#FDE68A] shadow-md flex items-center justify-center text-[9px] font-semibold text-[#0B0A0D] pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        >
          이동
        </div>
      </div>

      {/* Right Thumb Action & Skill Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
        {/* Contextual Quick Action (Portal / Event / Loot) */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {hud.portalActive && (
            <button
              type="button"
              onClick={onEnterPortal}
              className="px-3 py-1.5 bg-[#C89B3C] text-[#0B0A0D] text-xs font-semibold cursor-pointer"
            >
              차원문 진입
            </button>
          )}
          {hud.nearbyEventPrompt && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.preventDefault();
                onInteract();
              }}
              onClick={onInteract}
              className="px-3 py-1.5 bg-[#281433]/95 border border-[#A855F7] text-xs font-semibold text-[#F3E8FF] cursor-pointer"
            >
              {hud.nearbyEventPrompt}
            </button>
          )}
          {hud.nearbyLootCount > 0 && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.preventDefault();
                onInteract();
              }}
              onClick={onInteract}
              className="px-3 py-1.5 bg-[#1E1826]/95 border border-[#C89B3C] text-xs font-semibold text-[#F5ECD9] cursor-pointer"
            >
              전리품 획득 ({hud.nearbyLootCount})
            </button>
          )}
        </div>

        {/* Top Arc: Q, E, R */}
        <div className="flex items-center gap-2 pr-1">
          {renderSkillBtn('Q', 'w-12 h-12')}
          {renderSkillBtn('E', 'w-12 h-12')}
          {renderSkillBtn('R', 'w-12 h-12')}
        </div>

        {/* Bottom Arc: Dodge, Secondary (RMB), Primary (LMB) */}
        <div className="flex items-end gap-2">
          <button
            type="button"
            aria-label="무적 회피"
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDodge();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onDodge();
            }}
            className={`relative w-13 h-13 rounded-full border-2 bg-[#17121F]/90 active:scale-95 overflow-hidden flex flex-col items-center justify-center touch-none cursor-pointer ${
              hud.isDodging
                ? 'border-[#FDE047]'
                : dodgeReady
                ? 'border-[#38BDF8]/80'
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
            <span className="relative z-10 text-[11px] font-bold text-[#F5EFE6]">회피</span>
            <span className="relative z-10 text-[9px] font-mono-num font-medium text-[#7DD3FC]">
              {dodgeReady ? '무적' : `${hud.dodgeCooldownRemaining.toFixed(1)}s`}
            </span>
          </button>

          {renderSkillBtn('RMB', 'w-13 h-13', '보조', true)}
          {renderSkillBtn('LMB', 'w-16 h-16', '공격', true)}
        </div>
      </div>
    </div>
  );
};
