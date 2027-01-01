import React, { useEffect, useMemo, useRef } from 'react';
import { PlayerProfile } from '../game/types';
import {
  CharacterAnimState,
  resolveCharacterAppearance,
} from '../game/characterAppearance';
import { ARCHIVIST_VISUAL_HEIGHT_WORLD } from '../game/engine/cameraMath';
import { renderArchivistRig } from '../game/engine/characterRenderer';
import { preloadAllSprites } from '../game/engine/spriteRegistry';

interface ArchivistPreviewCanvasProps {
  profile: Pick<PlayerProfile, 'equipment' | 'skillLoadout' | 'skillSupports'>;
  width?: number;
  height?: number;
  scale?: number;
  animState?: CharacterAnimState;
  aimAngle?: number;
  focusSlot?: 'weapon' | 'armor' | null;
  className?: string;
}

export const ArchivistPreviewCanvas: React.FC<ArchivistPreviewCanvasProps> = ({
  profile,
  width = 104,
  height = 124,
  scale,
  animState = 'IDLE',
  aimAngle = 0.25,
  focusSlot = null,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appearance = useMemo(
    () =>
      resolveCharacterAppearance({
        equipment: profile.equipment,
        skillLoadout: profile.skillLoadout,
        skillSupports: profile.skillSupports,
      }),
    [profile.equipment, profile.skillLoadout, profile.skillSupports]
  );

  useEffect(() => {
    preloadAllSprites();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const maxFitScale = Math.min(
      (width - 8) / (ARCHIVIST_VISUAL_HEIGHT_WORLD * 1.08),
      (height - 12) / (ARCHIVIST_VISUAL_HEIGHT_WORLD * 1.15)
    );
    const effectiveScale =
      scale !== undefined
        ? Math.min(scale * (52 / ARCHIVIST_VISUAL_HEIGHT_WORLD), maxFitScale)
        : maxFitScale;
    const anchorY = height - 8 - 16 * effectiveScale;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.52,
        8,
        width * 0.5,
        height * 0.55,
        width * 0.68
      );
      bgGrad.addColorStop(0, 'rgba(46, 38, 58, 0.78)');
      bgGrad.addColorStop(1, 'rgba(15, 12, 19, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const cycle = (t % 1.1) / 1.1;
      renderArchivistRig(ctx, {
        x: width * 0.5,
        y: anchorY,
        scale: effectiveScale,
        aimAngle,
        moveAngle: animState === 'MOVE' ? aimAngle : Math.PI * 0.5,
        moveSpeedRatio: animState === 'MOVE' ? 0.9 : 0,
        elapsedTime: t,
        animState,
        attackProgress: animState === 'ATTACK' ? cycle : 0,
        castProgress: animState === 'CAST' ? cycle : 0,
        dodgeProgress: animState === 'DODGE' ? cycle : 0,
        hitProgress: animState === 'HIT' ? cycle : 0,
        deathProgress: animState === 'DEATH' ? cycle : 0,
        levelUpProgress: animState === 'LEVEL_UP' ? 1 - cycle : 0,
        drinkTimer: 0,
        drinkFlaskKind: null,
        appearance,
        focusSlot,
      });

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [appearance, width, height, scale, animState, aimAngle, focusSlot]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-label="수석 기록관 장비 외형 미리보기"
      className={`border border-[#5B4930] bg-[#14101A] shrink-0 ${className}`}
    />
  );
};
