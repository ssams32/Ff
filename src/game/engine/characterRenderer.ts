import {
  CharacterAnimState,
  CharacterAppearance,
  DirectionalSpritePose,
  HelmStyle,
  Resolved16WayDirection,
  WeaponVisualSpec,
  resolve16WayDirection,
  resolveFacingDirection,
} from '../characterAppearance';
import { FlaskKind } from '../types';
import { ARCHIVIST_VISUAL_HEIGHT_WORLD } from './cameraMath';
import {
  PlayerSpriteKey,
  SPRITE_SPECS,
  SpriteImageLookup,
  SpriteSpec,
  WALK_FRAMES_BY_DIR,
  WeightedSpriteLayer,
  drawBlendedSpritesWithOptionalTint,
  drawSpriteWithOptionalTint,
  getLoadedSprite,
  resolveDirectionalWalkSpritePair,
  resolvePlayerSpriteKey,
} from './spriteRegistry';

export interface ArchivistRenderPose {
  x: number;
  y: number;
  scale?: number;
  aimAngle: number;
  moveAngle: number;
  moveSpeedRatio: number;
  walkPhase?: number;
  resolvedDirection?: Resolved16WayDirection;
  hitRecoilX?: number;
  hitRecoilY?: number;
  elapsedTime: number;
  animState: CharacterAnimState;
  attackProgress: number;
  castProgress: number;
  dodgeProgress: number;
  hitProgress: number;
  deathProgress: number;
  levelUpProgress: number;
  drinkTimer: number;
  drinkFlaskKind: FlaskKind | null;
  appearance: CharacterAppearance;
  focusSlot?: 'weapon' | 'armor' | null;
  spriteLookup?: SpriteImageLookup;
  isAfterimage?: boolean;
  afterimageAlpha?: number;
  afterimageTint?: string;
}

export interface ArchivistKinematics {
  groundOffsetX: number;
  groundOffsetY: number;
  shadowAnchorX: number;
  shadowAnchorY: number;
  bodyAnchorX: number;
  bodyAnchorY: number;
  bodyLiftY: number;
  shadowScale: number;
  tilt: number;
  scaleX: number;
  scaleY: number;
  effectiveWalkPhase: number;
}

const FOOT_LOCAL_Y = 16;

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(243, 237, 226, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveEquipmentGlow(appearance: CharacterAppearance): {
  color: string | null;
  strength: number;
} {
  if (appearance.weapon.glowColor && appearance.weapon.glowStrength > 0) {
    return {
      color: appearance.weapon.glowColor,
      strength: appearance.weapon.glowStrength,
    };
  }
  const armorRarity = appearance.armor.rarity;
  if (armorRarity === 'UNIQUE') return { color: '#FB923C', strength: 0.9 };
  if (armorRarity === 'RARE') return { color: '#FACC15', strength: 0.62 };
  if (armorRarity === 'MAGIC') return { color: '#3B82F6', strength: 0.42 };
  return { color: null, strength: 0 };
}

export function computeArchivistKinematics(pose: ArchivistRenderPose): ArchivistKinematics {
  const {
    aimAngle,
    moveAngle,
    moveSpeedRatio,
    walkPhase,
    hitRecoilX,
    hitRecoilY,
    elapsedTime,
    animState,
    attackProgress,
    castProgress,
    hitProgress,
    appearance,
  } = pose;

  const effectiveWalkPhase =
    walkPhase !== undefined
      ? ((walkPhase % 8) + 8) % 8
      : (Math.max(0, elapsedTime) * 11.5 * Math.max(0.35, moveSpeedRatio)) % 8;

  let groundOffsetX = 0;
  let groundOffsetY = 0;
  let bodyLiftY = 0;
  let tilt = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (animState === 'IDLE') {
    const breathe = Math.sin(elapsedTime * 2.7);
    scaleY = 1 + breathe * 0.014;
    scaleX = 1 - breathe * 0.008;
  } else if (animState === 'MOVE') {
    const clampedSpeed = Math.min(1.25, Math.max(0, moveSpeedRatio));
    const stepSin = Math.abs(Math.sin((effectiveWalkPhase / 8) * Math.PI * 2));
    const plant = (1 - stepSin) * clampedSpeed;
    bodyLiftY = stepSin > 0 && clampedSpeed > 0 ? -stepSin * 3.5 * clampedSpeed : 0;
    scaleY = 1 - plant * 0.018 + stepSin * clampedSpeed * 0.012;
    scaleX = 1 + plant * 0.012 - stepSin * clampedSpeed * 0.008;
    const horizSign = Math.cos(moveAngle);
    tilt = horizSign * 0.036 * clampedSpeed;
  } else if (animState === 'DODGE') {
    const horizSign = Math.cos(moveAngle) < -0.05 ? -1 : 1;
    bodyLiftY = -1.4 * Math.sin(Math.max(0, Math.min(1, pose.dodgeProgress)) * Math.PI);
    scaleY = 0.91;
    scaleX = 1.07;
    tilt = horizSign * 0.08;
  } else if (animState === 'ATTACK') {
    const p = Math.max(0, Math.min(1, attackProgress));
    const lungeEnvelope =
      p < 0.32
        ? Math.sin((p / 0.32) * (Math.PI * 0.5))
        : Math.pow(Math.max(0, 1 - (p - 0.32) / 0.68), 1.55);
    const isMelee =
      appearance.weapon.type === 'SWORD' || appearance.weapon.type === 'DAGGER';
    const lungeDist = isMelee ? 14.5 : 6.2;
    groundOffsetX += Math.cos(aimAngle) * lungeDist * lungeEnvelope;
    groundOffsetY += Math.sin(aimAngle) * lungeDist * 0.72 * lungeEnvelope;
    bodyLiftY = isMelee ? -1.6 * lungeEnvelope : -0.8 * lungeEnvelope;
    const aimSign = Math.cos(aimAngle) < -0.05 ? -1 : 1;
    tilt = aimSign * 0.068 * lungeEnvelope;
    scaleX = 1 + 0.025 * lungeEnvelope;
    scaleY = 1 - 0.018 * lungeEnvelope;
  } else if (animState === 'CAST' || animState === 'LEVEL_UP') {
    const lift =
      animState === 'LEVEL_UP'
        ? 1
        : Math.sin(Math.max(0, Math.min(1, castProgress)) * Math.PI);
    bodyLiftY = -3.2 * lift;
    scaleY = 1 + 0.018 * lift;
  }

  if (animState === 'HIT' || hitProgress > 0.02) {
    const hp = Math.max(0, Math.min(1, hitProgress));
    const rawRx = hitRecoilX ?? -Math.cos(aimAngle);
    const rawRy = hitRecoilY ?? -Math.sin(aimAngle);
    const rLen = Math.hypot(rawRx, rawRy) || 1;
    const rx = rawRx / rLen;
    const ry = rawRy / rLen;
    const recoilPush = Math.sin(hp * Math.PI) * 6.8;
    const shudder = Math.sin(hp * Math.PI * 7.5) * hp * 4.4;
    groundOffsetX += rx * recoilPush - ry * shudder * 0.62 + rx * shudder * 0.42;
    groundOffsetY += ry * recoilPush * 0.72 + rx * shudder * 0.36;
    tilt += (rx >= 0 ? 1 : -1) * 0.075 * hp + shudder * 0.012;
  }

  const liftAmount = Math.max(0, -bodyLiftY);
  const shadowScale = Math.max(0.76, 1 - liftAmount * 0.038);
  const shadowAnchorX = groundOffsetX;
  const shadowAnchorY = FOOT_LOCAL_Y + groundOffsetY;
  const bodyAnchorX = groundOffsetX;
  const bodyAnchorY = shadowAnchorY + bodyLiftY;

  return {
    groundOffsetX,
    groundOffsetY,
    shadowAnchorX,
    shadowAnchorY,
    bodyAnchorX,
    bodyAnchorY,
    bodyLiftY,
    shadowScale,
    tilt,
    scaleX,
    scaleY,
    effectiveWalkPhase,
  };
}

function resolveIdleKeyForDir(
  dirPose: DirectionalSpritePose,
  pose: ArchivistRenderPose
): { key: PlayerSpriteKey; flipX: 1 | -1 } {
  if (dirPose.baseDir === 'FRONT') {
    return {
      key: resolvePlayerSpriteKey({
        animState: 'IDLE',
        weaponType: pose.appearance.weapon.type,
        armorTier: pose.appearance.armor.tier,
        hasEquippedWeapon: pose.appearance.weapon.equipped,
        hasEquippedArmor: pose.appearance.armor.rarity !== null,
        elapsedTime: pose.elapsedTime,
        baseDir: 'FRONT',
      }),
      flipX: 1,
    };
  }
  return {
    key: WALK_FRAMES_BY_DIR[dirPose.baseDir][0],
    flipX: dirPose.flipX,
  };
}

function resolvePoseSpriteRequests(
  pose: ArchivistRenderPose,
  effectiveWalkPhase: number
): { key: PlayerSpriteKey; flipX: 1 | -1; weight: number }[] {
  const { animState, aimAngle, moveAngle, appearance, elapsedTime, focusSlot = null } = pose;
  const aimFlipX = resolveFacingDirection(aimAngle).flipX;

  if (focusSlot) {
    return [
      {
        key: resolvePlayerSpriteKey({
          animState: 'IDLE',
          weaponType: appearance.weapon.type,
          armorTier: appearance.armor.tier,
          hasEquippedWeapon: appearance.weapon.equipped,
          hasEquippedArmor: appearance.armor.rarity !== null,
          elapsedTime,
          focusSlot,
        }),
        flipX: aimFlipX,
        weight: 1,
      },
    ];
  }

  if (animState === 'DODGE') {
    const dodgeFlip: 1 | -1 = Math.cos(moveAngle) < -0.05 ? -1 : 1;
    return [{ key: 'player_dodge', flipX: dodgeFlip, weight: 1 }];
  }

  const dir = pose.resolvedDirection ?? resolve16WayDirection(moveAngle);

  if (animState === 'HIT') {
    const isMoving = pose.moveSpeedRatio > 0.08;
    const isFrontish =
      dir.primary.baseDir === 'FRONT' || dir.primary.baseDir === 'FRONT_DIAG';
    if (!isMoving && isFrontish) {
      return [{ key: 'player_hit', flipX: aimFlipX, weight: 1 }];
    }
  }

  if (animState === 'CAST' || animState === 'LEVEL_UP') {
    return [{ key: 'player_cast', flipX: aimFlipX, weight: 1 }];
  }

  if (animState === 'ATTACK') {
    const key = resolvePlayerSpriteKey({
      animState: 'ATTACK',
      weaponType: appearance.weapon.type,
      armorTier: appearance.armor.tier,
      hasEquippedWeapon: appearance.weapon.equipped,
      hasEquippedArmor: appearance.armor.rarity !== null,
      elapsedTime,
    });
    return [{ key, flipX: aimFlipX, weight: 1 }];
  }

  if (animState === 'MOVE' || (animState === 'HIT' && pose.moveSpeedRatio > 0.08)) {
    const requests: { key: PlayerSpriteKey; flipX: 1 | -1; weight: number }[] = [];
    const wPrimary = 1 - dir.secondaryWeight;
    const primaryPair = resolveDirectionalWalkSpritePair(dir.primary.baseDir, effectiveWalkPhase);
    requests.push({
      key: primaryPair.keyA,
      flipX: dir.primary.flipX,
      weight: wPrimary * (1 - primaryPair.blend),
    });
    if (primaryPair.blend > 0.008) {
      requests.push({
        key: primaryPair.keyB,
        flipX: dir.primary.flipX,
        weight: wPrimary * primaryPair.blend,
      });
    }

    if (dir.secondary && dir.secondaryWeight > 0.008) {
      const secondaryPair = resolveDirectionalWalkSpritePair(
        dir.secondary.baseDir,
        effectiveWalkPhase
      );
      requests.push({
        key: secondaryPair.keyA,
        flipX: dir.secondary.flipX,
        weight: dir.secondaryWeight * (1 - secondaryPair.blend),
      });
      if (secondaryPair.blend > 0.008) {
        requests.push({
          key: secondaryPair.keyB,
          flipX: dir.secondary.flipX,
          weight: dir.secondaryWeight * secondaryPair.blend,
        });
      }
    }
    return requests;
  }

  const primaryIdle = resolveIdleKeyForDir(dir.primary, pose);
  if (animState === 'DEATH' || !dir.secondary || dir.secondaryWeight <= 0.01) {
    return [{ key: primaryIdle.key, flipX: primaryIdle.flipX, weight: 1 }];
  }

  const secondaryIdle = resolveIdleKeyForDir(dir.secondary, pose);
  if (primaryIdle.key === secondaryIdle.key && primaryIdle.flipX === secondaryIdle.flipX) {
    return [{ key: primaryIdle.key, flipX: primaryIdle.flipX, weight: 1 }];
  }
  return [
    { key: primaryIdle.key, flipX: primaryIdle.flipX, weight: 1 - dir.secondaryWeight },
    { key: secondaryIdle.key, flipX: secondaryIdle.flipX, weight: dir.secondaryWeight },
  ];
}

export function renderArchivistRig(
  ctx: CanvasRenderingContext2D,
  pose: ArchivistRenderPose
): void {
  const {
    x,
    y,
    scale = 1,
    aimAngle,
    moveAngle,
    elapsedTime,
    animState,
    levelUpProgress,
    appearance,
    spriteLookup,
    isAfterimage = false,
  } = pose;

  const kinematics = computeArchivistKinematics(pose);
  const activeHeading =
    animState === 'ATTACK' || animState === 'CAST' ? aimAngle : moveAngle;
  const fallbackFlipX = resolveFacingDirection(activeHeading).flipX;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (!isAfterimage && animState !== 'DEATH') {
    const baseShadowW = animState === 'DODGE' ? 25 : 21.5;
    const baseShadowH = animState === 'DODGE' ? 7.5 : 9.2;
    const shadowW = baseShadowW * kinematics.shadowScale;
    const shadowH = baseShadowH * kinematics.shadowScale;
    const shadowAlpha = 0.64 * Math.max(0.72, kinematics.shadowScale);

    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      kinematics.shadowAnchorX,
      kinematics.shadowAnchorY,
      shadowW,
      shadowH,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    const aura = appearance.buildAura;
    const pulse = 1 + Math.sin(elapsedTime * 3.8) * 0.07;
    ctx.strokeStyle = rgba(aura.primaryColor, 0.48);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(
      kinematics.shadowAnchorX,
      kinematics.shadowAnchorY - 0.5,
      22 * pulse,
      9.2 * pulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const orbAng = elapsedTime * 1.9 + (i * Math.PI * 2) / 3;
      const ox = kinematics.shadowAnchorX + Math.cos(orbAng) * 20;
      const oy =
        kinematics.shadowAnchorY -
        4 +
        Math.sin(orbAng) * 5.5 -
        Math.abs(Math.sin(elapsedTime * 2.5 + i)) * 11;
      ctx.fillStyle = rgba(aura.secondaryColor, 0.76);
      ctx.beginPath();
      if (aura.particleStyle === 'SPARK') {
        ctx.rect(ox - 1.6, oy - 1.6, 3.2, 3.2);
      } else if (aura.particleStyle === 'LEAF') {
        ctx.ellipse(ox, oy, 2.7, 1.3, orbAng, 0, Math.PI * 2);
      } else if (aura.particleStyle === 'DROPLET') {
        ctx.arc(ox, oy, 2.0, 0, Math.PI * 2);
      } else {
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  if (!isAfterimage && animState === 'LEVEL_UP' && levelUpProgress > 0) {
    drawLevelUpPillar(ctx, elapsedTime, levelUpProgress, appearance.scarRuneColor);
  }

  const requests = resolvePoseSpriteRequests(pose, kinematics.effectiveWalkPhase);
  const loadedLayers: WeightedSpriteLayer[] = [];
  for (const req of requests) {
    const img = getLoadedSprite(req.key, spriteLookup);
    if (img) {
      loadedLayers.push({
        image: img,
        spec: SPRITE_SPECS[req.key],
        weight: req.weight,
        flipX: req.flipX,
      });
    }
  }

  if (loadedLayers.length > 0) {
    renderRealisticArchivistSprite(ctx, pose, loadedLayers, kinematics);
    ctx.restore();
    return;
  }

  const fallbackScale = ARCHIVIST_VISUAL_HEIGHT_WORLD / 52;
  ctx.save();
  ctx.translate(
    kinematics.groundOffsetX,
    kinematics.shadowAnchorY - 15 * fallbackScale
  );
  ctx.scale(fallbackScale, fallbackScale);
  renderVectorArchivistFallback(ctx, pose, fallbackFlipX);
  ctx.restore();

  ctx.restore();
}

function renderRealisticArchivistSprite(
  ctx: CanvasRenderingContext2D,
  pose: ArchivistRenderPose,
  layers: readonly WeightedSpriteLayer[],
  kinematics: ArchivistKinematics
): void {
  const {
    aimAngle,
    elapsedTime,
    animState,
    attackProgress,
    castProgress,
    hitProgress,
    deathProgress,
    levelUpProgress,
    drinkTimer,
    drinkFlaskKind,
    appearance,
    isAfterimage = false,
    afterimageAlpha = 0.35,
    afterimageTint,
  } = pose;

  const spec = layers[0].spec;
  const drawH = ARCHIVIST_VISUAL_HEIGHT_WORLD * (spec.height / spec.bodyPixelHeight);
  const drawW = drawH * (spec.width / spec.height);
  const footRatio = spec.footY / spec.height;

  if (animState === 'DEATH') {
    drawSpriteDeathDissolve(
      ctx,
      layers[0].image,
      spec,
      drawW,
      drawH,
      footRatio,
      deathProgress,
      appearance,
      layers[0].flipX
    );
    return;
  }

  const equipGlow = resolveEquipmentGlow(appearance);
  const hitActive = !isAfterimage && (animState === 'HIT' || hitProgress > 0.05);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(kinematics.bodyAnchorX, kinematics.bodyAnchorY);
  ctx.rotate(kinematics.tilt);
  ctx.scale(kinematics.scaleX, kinematics.scaleY);

  if (isAfterimage) {
    ctx.globalAlpha = afterimageAlpha;
  }

  const destX = -drawW * 0.5;
  const destY = -drawH * footRatio;

  ctx.save();
  if (!isAfterimage && equipGlow.color && equipGlow.strength > 0) {
    const glowPulse = 0.88 + Math.sin(elapsedTime * 4.4) * 0.12;
    ctx.shadowColor = equipGlow.color;
    ctx.shadowBlur = (7 + 9 * equipGlow.strength) * glowPulse;
  } else if (isAfterimage) {
    ctx.shadowColor = afterimageTint ?? '#38BDF8';
    ctx.shadowBlur = 10;
  }

  const tintColor = isAfterimage
    ? afterimageTint ?? '#38BDF8'
    : hitActive
    ? '#FCA5A5'
    : null;
  const tintAlpha = isAfterimage ? 0.58 : hitActive ? Math.min(0.62, 0.25 + hitProgress * 0.45) : 0;

  drawBlendedSpritesWithOptionalTint(
    ctx,
    layers,
    destX,
    destY,
    drawW,
    drawH,
    tintColor,
    tintAlpha
  );
  ctx.restore();

  if (!isAfterimage) {
    const overlayFlipX =
      animState === 'ATTACK' || animState === 'CAST'
        ? resolveFacingDirection(aimAngle).flipX
        : layers[0].flipX;
    ctx.save();
    ctx.scale(overlayFlipX, 1);
    renderEquipmentAndActionOverlays(
      ctx,
      appearance,
      animState,
      attackProgress,
      castProgress,
      levelUpProgress,
      elapsedTime,
      drawH
    );
    ctx.restore();

    if (drinkTimer > 0 && drinkFlaskKind) {
      ctx.save();
      ctx.translate(0, -drawH * 0.36);
      drawPotionDrinkSparkle(ctx, elapsedTime, drinkTimer, drinkFlaskKind);
      ctx.restore();
    }
  }

  ctx.restore();
}

function renderEquipmentAndActionOverlays(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  animState: CharacterAnimState,
  attackProgress: number,
  castProgress: number,
  levelUpProgress: number,
  elapsedTime: number,
  drawH: number
): void {
  const wpn = appearance.weapon;

  if (animState === 'ATTACK') {
    const fade = Math.max(0, 1 - attackProgress);
    const arcColor = wpn.glowColor ?? appearance.scarRuneColor;
    ctx.save();
    if (wpn.type === 'SWORD' || wpn.type === 'DAGGER') {
      ctx.strokeStyle = rgba(arcColor, 0.65 * fade);
      ctx.lineWidth = wpn.type === 'SWORD' ? 3.8 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        4,
        -drawH * 0.44,
        wpn.type === 'SWORD' ? 30 : 22,
        -0.75 + attackProgress * 0.35,
        0.65 + attackProgress * 0.25
      );
      ctx.stroke();
    } else if (wpn.type === 'BOW') {
      ctx.strokeStyle = rgba(wpn.glowColor ?? '#FDE047', 0.78 * fade);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(10, -drawH * 0.54);
      ctx.lineTo(32, -drawH * 0.54);
      ctx.stroke();
    } else if (wpn.type === 'STAFF') {
      const pulseR = 6 + Math.sin(attackProgress * Math.PI) * 8;
      ctx.fillStyle = rgba(arcColor, 0.45 * fade);
      ctx.beginPath();
      ctx.arc(17, -drawH * 0.74, pulseR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (animState === 'CAST' || animState === 'LEVEL_UP') {
    const progress = animState === 'LEVEL_UP' ? levelUpProgress : castProgress;
    const ringR = 6 + progress * 9;
    ctx.save();
    ctx.strokeStyle = rgba(appearance.scarRuneColor, 0.78 * (1 - progress * 0.35));
    ctx.shadowColor = appearance.scarRuneColor;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-13, -drawH * 0.68, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (wpn.hasParticles && wpn.particleColor) {
    ctx.save();
    ctx.shadowBlur = 7;
    ctx.shadowColor = wpn.particleColor;
    ctx.fillStyle = wpn.particleColor;
    const anchorX = wpn.type === 'STAFF' ? 16 : wpn.type === 'BOW' ? 18 : 13;
    const anchorY = wpn.type === 'STAFF' ? -drawH * 0.72 : -drawH * 0.36;
    for (let i = 0; i < 3; i++) {
      const t = elapsedTime * 3.4 + i * 2.1;
      const px = anchorX + Math.cos(t) * 7.5;
      const py = anchorY + Math.sin(t * 1.3) * 8.5;
      ctx.beginPath();
      ctx.arc(px, py, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (wpn.corrupted) {
    ctx.save();
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#DC2626';
    ctx.shadowBlur = 6;
    for (let i = 0; i < 2; i++) {
      const ang = elapsedTime * 4.8 + i * Math.PI;
      ctx.beginPath();
      ctx.arc(12 + Math.cos(ang) * 7, -drawH * 0.38 + Math.sin(ang) * 6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSpriteDeathDissolve(
  ctx: CanvasRenderingContext2D,
  spriteImage: CanvasImageSource,
  spec: SpriteSpec,
  drawW: number,
  drawH: number,
  footRatio: number,
  deathProgress: number,
  appearance: CharacterAppearance,
  flipX: 1 | -1
): void {
  const p = Math.max(0, Math.min(1, deathProgress));
  const fall = Math.min(1, p * 1.7);
  const ashFade = Math.max(0, 1 - Math.max(0, p - 0.2) / 0.8);

  ctx.save();
  ctx.scale(flipX * spec.naturalFacingX, 1);
  ctx.translate(0, FOOT_LOCAL_Y);

  ctx.fillStyle = `rgba(20, 16, 24, ${0.5 * (1 - p * 0.45)})`;
  ctx.beginPath();
  ctx.ellipse(8 * fall, 0, 20 + p * 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ashFade > 0.03) {
    ctx.save();
    ctx.globalAlpha = ashFade;
    ctx.translate(6 * fall, -2 * fall);
    ctx.rotate(Math.PI * 0.44 * fall);
    drawSpriteWithOptionalTint(
      ctx,
      spriteImage,
      spec,
      -drawW * 0.5,
      -drawH * footRatio,
      drawW,
      drawH,
      '#1C1917',
      p * 0.65
    );
    ctx.restore();
  }

  for (let i = 0; i < 16; i++) {
    const seed = i * 37.3;
    const driftX = (Math.sin(seed) * 20 + p * 28) * (i % 2 === 0 ? 1 : 0.6);
    const driftY = -6 - p * (22 + (i % 5) * 10) + Math.cos(seed) * 6;
    const r = Math.max(0.6, (2.9 - p * 2.1) * (i % 3 === 0 ? 1.25 : 0.85));
    ctx.fillStyle =
      i % 4 === 0
        ? rgba(appearance.scarRuneColor, (1 - p) * 0.9)
        : `rgba(182, 174, 164, ${(1 - p) * 0.85})`;
    ctx.beginPath();
    ctx.arc(driftX, driftY, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderVectorArchivistFallback(
  ctx: CanvasRenderingContext2D,
  pose: ArchivistRenderPose,
  flipX: 1 | -1
): void {
  const {
    aimAngle,
    moveSpeedRatio,
    elapsedTime,
    animState,
    attackProgress,
    castProgress,
    dodgeProgress,
    hitProgress,
    deathProgress,
    levelUpProgress,
    drinkTimer,
    drinkFlaskKind,
    appearance,
    isAfterimage = false,
    afterimageAlpha = 0.35,
    afterimageTint,
  } = pose;

  const { vertical } = resolveFacingDirection(aimAngle);

  if (animState === 'DEATH') {
    drawDeathDissolve(ctx, deathProgress, appearance, flipX);
    return;
  }

  let bodyBobY = Math.sin(elapsedTime * 3.4) * 1.1;
  let bodyTilt = 0;
  let crouchY = 0;
  let stridePhase = 0;
  let cloakFlow = Math.sin(elapsedTime * 2.7) * 3.5;

  if (animState === 'MOVE') {
    const freq = 9.5 + moveSpeedRatio * 4.5;
    stridePhase = Math.sin(elapsedTime * freq) * Math.min(1, moveSpeedRatio * 1.15);
    bodyBobY = -Math.abs(Math.cos(elapsedTime * freq)) * 2.4;
    bodyTilt = 0.14 * Math.min(1, moveSpeedRatio);
    cloakFlow = -11 * Math.min(1, moveSpeedRatio) + Math.sin(elapsedTime * 12) * 2.8;
  } else if (animState === 'DODGE') {
    crouchY = 8.5;
    bodyTilt = 0.44;
    stridePhase = 0.85;
    cloakFlow = -19 - Math.sin(dodgeProgress * Math.PI) * 5;
  } else if (animState === 'HIT') {
    bodyTilt = -0.26 * hitProgress;
    bodyBobY = -1.8 * hitProgress;
    cloakFlow = 8 * hitProgress;
  } else if (animState === 'ATTACK') {
    const lunge = Math.sin(attackProgress * Math.PI);
    bodyTilt = 0.19 * lunge;
    crouchY = 1.6 * lunge;
    stridePhase = 0.55 * lunge;
    cloakFlow = -8 * lunge;
  } else if (animState === 'CAST' || animState === 'LEVEL_UP') {
    const lift = animState === 'LEVEL_UP' ? 1 : Math.sin(castProgress * Math.PI);
    bodyBobY = -2.2 * lift;
    bodyTilt = -0.07 * lift;
    cloakFlow = -6 * lift + Math.sin(elapsedTime * 9) * 3.5;
  }

  ctx.save();
  ctx.scale(flipX, 1);
  ctx.translate(0, bodyBobY + crouchY);
  ctx.rotate(bodyTilt);

  if (isAfterimage) {
    ctx.globalAlpha = afterimageAlpha;
  }

  const hitTint = !isAfterimage && (animState === 'HIT' || hitProgress > 0.05);
  const tintOverride = isAfterimage
    ? afterimageTint ?? '#38BDF8'
    : hitTint
    ? '#FCA5A5'
    : null;

  const outlineColor = isAfterimage
    ? tintOverride ?? '#38BDF8'
    : hitTint
    ? '#FECACA'
    : appearance.outlineColor;

  if (vertical === 'FRONT') {
    drawCloakBack(ctx, appearance, cloakFlow, outlineColor, tintOverride, false);
  }

  drawLegsAndBoots(ctx, appearance, stridePhase, animState === 'DODGE', tintOverride, outlineColor);

  drawLeftArm(
    ctx,
    appearance,
    animState,
    attackProgress,
    drinkTimer,
    drinkFlaskKind,
    stridePhase,
    tintOverride
  );

  drawTorsoAndArmor(ctx, appearance, vertical, outlineColor, tintOverride, elapsedTime);

  if (vertical === 'BACK') {
    drawCloakBack(ctx, appearance, cloakFlow, outlineColor, tintOverride, true);
  }

  drawHeadAndHood(ctx, appearance, vertical, outlineColor, tintOverride, elapsedTime);

  drawRightScarredArmAndWeapon(
    ctx,
    appearance,
    animState,
    attackProgress,
    castProgress,
    levelUpProgress,
    stridePhase,
    elapsedTime,
    outlineColor,
    tintOverride,
    isAfterimage
  );

  if (!isAfterimage && drinkTimer > 0 && drinkFlaskKind) {
    drawPotionDrinkSparkle(ctx, elapsedTime, drinkTimer, drinkFlaskKind);
  }

  ctx.restore();
}

function drawCloakBack(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  cloakFlow: number,
  outlineColor: string,
  tintOverride: string | null,
  overBack: boolean
): void {
  const robeFill = tintOverride ?? (overBack ? '#2D2638' : appearance.armor.robeColor);
  const trim = tintOverride ?? appearance.armor.trimColor;

  ctx.save();
  ctx.fillStyle = robeFill;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-7, -18);
  ctx.quadraticCurveTo(-15 + cloakFlow * 0.45, -2, -16 + cloakFlow, 12);
  ctx.lineTo(-9 + cloakFlow * 0.85, 9);
  ctx.lineTo(-4 + cloakFlow * 0.65, 13);
  ctx.lineTo(2 + cloakFlow * 0.4, 9.5);
  ctx.lineTo(7 + cloakFlow * 0.25, 12);
  ctx.quadraticCurveTo(9, -2, 6, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = rgba(trim, 0.72);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-14 + cloakFlow * 0.9, 9.5);
  ctx.lineTo(-4 + cloakFlow * 0.6, 11);
  ctx.lineTo(5 + cloakFlow * 0.25, 9.5);
  ctx.stroke();
  ctx.restore();
}

function drawLegsAndBoots(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  stridePhase: number,
  isCrouched: boolean,
  tintOverride: string | null,
  outlineColor: string
): void {
  const legSpread = stridePhase * 9.5;
  const backKneeY = isCrouched ? 5 : 4 - stridePhase * 2;
  const frontKneeY = isCrouched ? 4 : 4 + stridePhase * 2;

  const drawSingleLeg = (offsetX: number, kneeY: number, footLift: number, isFront: boolean) => {
    ctx.save();
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.5;

    ctx.fillStyle = tintOverride ?? (isFront ? '#2B2533' : '#1F1A26');
    ctx.beginPath();
    ctx.moveTo(offsetX * 0.35 - 3, 0);
    ctx.lineTo(offsetX * 0.35 + 3, 0);
    ctx.lineTo(offsetX + 3.2, kneeY + 4);
    ctx.lineTo(offsetX - 2.8, kneeY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const bootFill = tintOverride ?? appearance.limbs.bootColor;
    const bootTrim = tintOverride ?? appearance.limbs.bootTrim;
    const fx = offsetX;
    const fy = 13.5 - footLift;

    ctx.fillStyle = bootFill;
    ctx.beginPath();
    ctx.moveTo(fx - 3.2, fy - 6);
    ctx.lineTo(fx + 2.8, fy - 6);
    ctx.lineTo(fx + 5.6, fy);
    ctx.lineTo(fx - 3.4, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (appearance.limbs.bootStyle === 'GREAVES' || appearance.limbs.bootStyle === 'WINGED') {
      ctx.strokeStyle = bootTrim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fx - 2.8, fy - 4.5);
      ctx.lineTo(fx + 3.2, fy - 4.5);
      ctx.stroke();
    }
    if (appearance.limbs.bootStyle === 'WINGED') {
      ctx.fillStyle = bootTrim;
      ctx.beginPath();
      ctx.moveTo(fx - 3.4, fy - 4);
      ctx.lineTo(fx - 7.2, fy - 7.5);
      ctx.lineTo(fx - 3.2, fy - 1.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  drawSingleLeg(-3.5 - legSpread, backKneeY, Math.max(0, -stridePhase * 3.5), false);
  drawSingleLeg(3.5 + legSpread, frontKneeY, Math.max(0, stridePhase * 3.5), true);
}

function drawTorsoAndArmor(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  vertical: 'FRONT' | 'BACK',
  outlineColor: string,
  tintOverride: string | null,
  elapsedTime: number
): void {
  const { armor, accessories } = appearance;
  const torsoFill = tintOverride ?? armor.torsoColor;
  const trimFill = tintOverride ?? armor.trimColor;

  ctx.save();
  ctx.fillStyle = torsoFill;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-8.5, -17.5);
  ctx.lineTo(8.5, -17.5);
  ctx.lineTo(6.8, 2.5);
  ctx.lineTo(-6.8, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tintOverride ?? armor.robeColor;
  ctx.beginPath();
  ctx.moveTo(-6.8, 1.5);
  ctx.lineTo(6.8, 1.5);
  ctx.lineTo(8.2, 8.5);
  ctx.lineTo(1.5, 6.5);
  ctx.lineTo(-1.5, 8.5);
  ctx.lineTo(-8.2, 7.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (armor.hasChainPattern && !tintOverride) {
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
    ctx.lineWidth = 1;
    for (let row = -13; row <= -2; row += 3.8) {
      ctx.beginPath();
      ctx.moveTo(-6, row);
      ctx.lineTo(-2, row + 1.5);
      ctx.lineTo(2, row);
      ctx.lineTo(6, row + 1.5);
      ctx.stroke();
    }
  }

  if (armor.hasPlateBreastplate) {
    ctx.fillStyle = tintOverride ?? '#7C8798';
    ctx.strokeStyle = trimFill;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.8, -15.5);
    ctx.lineTo(6.8, -15.5);
    ctx.lineTo(5.2, -3.5);
    ctx.lineTo(0, -1);
    ctx.lineTo(-5.2, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (armor.tier === 'LEATHER') {
    ctx.strokeStyle = trimFill;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6.8, -15.5);
    ctx.lineTo(5.8, -1.5);
    ctx.stroke();
  }

  ctx.fillStyle = trimFill;
  ctx.fillRect(-7, 0.2, 14, 2.4);

  if (armor.pauldronSize > 0) {
    const ps = armor.pauldronSize;
    ctx.fillStyle = armor.hasPlateBreastplate ? (tintOverride ?? '#8A96A8') : torsoFill;
    ctx.strokeStyle = trimFill;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(-8.5, -15.5, ps * 0.62, Math.PI * 0.7, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(8.5, -15.5, ps * 0.68, -Math.PI * 0.95, Math.PI * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (vertical === 'FRONT' && accessories.hasAmulet && !tintOverride) {
    const pulse = 0.75 + Math.sin(elapsedTime * 5) * 0.25;
    ctx.save();
    ctx.strokeStyle = rgba(accessories.amuletColor, 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3.5, -16);
    ctx.lineTo(0, -10.5);
    ctx.lineTo(3.5, -16);
    ctx.stroke();

    ctx.shadowColor = accessories.amuletColor;
    ctx.shadowBlur = 7 * pulse;
    ctx.fillStyle = accessories.amuletColor;
    ctx.beginPath();
    ctx.arc(0, -10, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawHeadAndHood(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  vertical: 'FRONT' | 'BACK',
  outlineColor: string,
  tintOverride: string | null,
  elapsedTime: number
): void {
  const hoodFill = tintOverride ?? appearance.armor.robeColor;
  const trim = tintOverride ?? appearance.armor.trimColor;

  ctx.save();
  ctx.translate(0, -24.5);

  ctx.fillStyle = hoodFill;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-8.5, 7);
  ctx.quadraticCurveTo(-10, -2, -5.5, -8.5);
  ctx.lineTo(-1.5, -12.5);
  ctx.quadraticCurveTo(6.5, -9.5, 8.8, -1.5);
  ctx.lineTo(8.2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (vertical === 'FRONT') {
    ctx.fillStyle = tintOverride ?? '#0D0A12';
    ctx.beginPath();
    ctx.ellipse(2.2, 0.6, 4.8, 5.4, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgba(trim, 0.65);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (!tintOverride) {
      const eyeGlow = 0.8 + Math.sin(elapsedTime * 4.2) * 0.2;
      ctx.fillStyle = rgba(appearance.scarRuneColor, eyeGlow);
      ctx.shadowColor = appearance.scarRuneColor;
      ctx.shadowBlur = 5;
      ctx.fillRect(0.6, -0.8, 2.1, 1.4);
      ctx.fillRect(4.0, -0.8, 2.0, 1.4);
      ctx.shadowBlur = 0;
    }
  } else {
    ctx.strokeStyle = rgba(trim, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-1.2, -11);
    ctx.lineTo(-0.5, 5.8);
    ctx.stroke();
  }

  drawHelmOrnament(
    ctx,
    appearance.helm.style,
    appearance.helm.primaryColor,
    appearance.helm.accentColor,
    vertical,
    tintOverride
  );

  ctx.restore();
}

function drawHelmOrnament(
  ctx: CanvasRenderingContext2D,
  style: HelmStyle,
  primary: string,
  accent: string,
  vertical: 'FRONT' | 'BACK',
  tintOverride: string | null
): void {
  if (style === 'NONE') return;
  const fill = tintOverride ?? primary;
  const trim = tintOverride ?? accent;

  ctx.save();
  if (style === 'LEATHER_COWL') {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0.5, -2.5, 7.6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else if (style === 'IRON_HELM') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-7.5, -3);
    ctx.quadraticCurveTo(0, -10.5, 8.2, -3);
    ctx.lineTo(7.4, 0.5);
    if (vertical === 'FRONT') {
      ctx.lineTo(3.2, 0.5);
      ctx.lineTo(2.4, 4.2);
      ctx.lineTo(1.4, 0.5);
    }
    ctx.lineTo(-7.2, 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'INQUISITOR_MASK') {
    if (vertical === 'FRONT') {
      ctx.fillStyle = fill;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1.2, -3.5);
      ctx.lineTo(6.6, -3.5);
      ctx.lineTo(5.8, 4.8);
      ctx.lineTo(2.4, 6.5);
      ctx.lineTo(-0.8, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#110E15';
      ctx.fillRect(0.3, -1.2, 2.2, 1.3);
      ctx.fillRect(3.8, -1.2, 2.0, 1.3);
    }
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7.8, -4.2);
    ctx.lineTo(7.8, -4.2);
    ctx.stroke();
  } else if (style === 'CROWN') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7.5, -4.5);
    ctx.lineTo(-6.2, -11.5);
    ctx.lineTo(-3.0, -7.2);
    ctx.lineTo(0.2, -14.2);
    ctx.lineTo(3.4, -7.2);
    ctx.lineTo(6.8, -11.5);
    ctx.lineTo(7.8, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawLeftArm(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  animState: CharacterAnimState,
  attackProgress: number,
  drinkTimer: number,
  drinkFlaskKind: FlaskKind | null,
  stridePhase: number,
  tintOverride: string | null
): void {
  ctx.save();
  ctx.translate(-7.2, -14.5);

  let armAngle = 0.28 - stridePhase * 0.45;
  if (drinkTimer > 0) {
    armAngle = -1.28;
  } else if (animState === 'ATTACK' && appearance.weapon.type === 'BOW') {
    armAngle = -0.12;
  } else if (animState === 'CAST' || animState === 'LEVEL_UP') {
    armAngle = -0.55;
  } else if (animState === 'ATTACK') {
    armAngle = 0.45 + Math.sin(attackProgress * Math.PI) * 0.35;
  }

  ctx.rotate(armAngle);

  ctx.fillStyle = tintOverride ?? appearance.armor.robeColor;
  ctx.strokeStyle = tintOverride ?? appearance.outlineColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-2.4, 0, 4.8, 10.5, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tintOverride ?? appearance.limbs.gloveColor;
  ctx.beginPath();
  ctx.arc(0, 11.8, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (appearance.accessories.hasRing && !tintOverride) {
    ctx.fillStyle = appearance.accessories.ringColor;
    ctx.shadowColor = appearance.accessories.ringColor;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(1.2, 12.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  if (drinkTimer > 0 && drinkFlaskKind && !tintOverride) {
    const bottleColor =
      drinkFlaskKind === 'LIFE'
        ? '#EF4444'
        : drinkFlaskKind === 'MANA'
        ? '#3B82F6'
        : drinkFlaskKind === 'QUICKSILVER'
        ? '#38BDF8'
        : '#F59E0B';
    ctx.fillStyle = bottleColor;
    ctx.strokeStyle = '#F3EDE2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(2.5, 13.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawRightScarredArmAndWeapon(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  animState: CharacterAnimState,
  attackProgress: number,
  castProgress: number,
  levelUpProgress: number,
  stridePhase: number,
  elapsedTime: number,
  outlineColor: string,
  tintOverride: string | null,
  isAfterimage: boolean
): void {
  const wpn = appearance.weapon;
  ctx.save();
  ctx.translate(7.4, -14.5);

  let armRot = -0.25 + stridePhase * 0.35;
  let thrustOffset = 0;
  let bowDraw = 0;

  if (animState === 'CAST' || animState === 'LEVEL_UP') {
    const p = animState === 'LEVEL_UP' ? 1 : Math.sin(castProgress * Math.PI);
    armRot = -1.95 * p - 0.2 * (1 - p);
  } else if (animState === 'ATTACK') {
    if (wpn.type === 'SWORD') {
      armRot = -1.55 + attackProgress * 2.75;
    } else if (wpn.type === 'DAGGER') {
      armRot = -0.15;
      thrustOffset = Math.sin(attackProgress * Math.PI) * 11.5;
    } else if (wpn.type === 'BOW') {
      armRot = -0.05;
      bowDraw = Math.sin(attackProgress * Math.PI);
    } else if (wpn.type === 'STAFF') {
      armRot = -0.55 - Math.sin(attackProgress * Math.PI) * 1.15;
    }
  } else if (animState === 'DODGE') {
    armRot = 0.55;
  }

  ctx.rotate(armRot);
  ctx.translate(thrustOffset, 0);

  ctx.fillStyle = tintOverride ?? '#3A2322';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-2.6, -1, 5.4, 12.5, 2.4);
  ctx.fill();
  ctx.stroke();

  if (!tintOverride) {
    const isCasting = animState === 'CAST' || animState === 'LEVEL_UP';
    const runeIntensity = isCasting
      ? 1
      : 0.65 + Math.sin(elapsedTime * 5.5) * 0.25;
    ctx.save();
    ctx.strokeStyle = isCasting ? '#FEF08A' : appearance.scarRuneColor;
    ctx.shadowColor = appearance.scarRuneColor;
    ctx.shadowBlur = isCasting ? 15 : 7;
    ctx.lineWidth = isCasting ? 2.1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-0.8, 1.5);
    ctx.lineTo(1.4, 4.2);
    ctx.lineTo(-1.1, 6.8);
    ctx.lineTo(1.2, 9.8);
    ctx.stroke();

    if (isCasting) {
      const ringR = 7 + (castProgress || levelUpProgress) * 9;
      ctx.strokeStyle = rgba(appearance.scarRuneColor, 0.85 * runeIntensity);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 12.5, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.fillStyle = tintOverride ?? appearance.limbs.gloveColor;
  ctx.strokeStyle =
    appearance.limbs.gloveStyle === 'GAUNTLET' ? appearance.limbs.gloveTrim : outlineColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 12.5, 3.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, 12.5);
  drawEquippedWeapon(
    ctx,
    wpn,
    animState,
    attackProgress,
    bowDraw,
    elapsedTime,
    outlineColor,
    tintOverride,
    isAfterimage
  );
  ctx.restore();

  ctx.restore();
}

function drawEquippedWeapon(
  ctx: CanvasRenderingContext2D,
  wpn: WeaponVisualSpec,
  animState: CharacterAnimState,
  attackProgress: number,
  bowDraw: number,
  elapsedTime: number,
  outlineColor: string,
  tintOverride: string | null,
  isAfterimage: boolean
): void {
  const s = wpn.lengthScale;
  const blade = tintOverride ?? wpn.bladeColor;
  const edge = tintOverride ?? wpn.edgeColor;

  ctx.save();
  if (!tintOverride && wpn.glowColor) {
    ctx.shadowColor = wpn.glowColor;
    ctx.shadowBlur = 12 * wpn.glowStrength;
  }

  if (wpn.type === 'SWORD') {
    ctx.rotate(0.55);
    const len = 30 * s;

    ctx.fillStyle = '#3B2F2F';
    ctx.fillRect(-1.5, -5, 3, 6);

    ctx.fillStyle = edge;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.rect(-6.5, 0, 13, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = blade;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3.4, 3);
    ctx.lineTo(3.4, 3);
    ctx.lineTo(4.2, len - 6);
    ctx.lineTo(0, len + 3);
    ctx.lineTo(-4.2, len - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, len - 3);
    ctx.stroke();

    if (!isAfterimage && animState === 'ATTACK') {
      ctx.strokeStyle = rgba(wpn.glowColor ?? edge, 0.72 * (1 - attackProgress));
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, len * 0.92, 0.8, 2.2);
      ctx.stroke();
    }
  } else if (wpn.type === 'BOW') {
    ctx.rotate(-1.35);
    const arcR = 17.5 * s;

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4, 0, arcR, -1.08, 1.08);
    ctx.stroke();

    ctx.strokeStyle = blade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-4, 0, arcR, -1.02, 1.02);
    ctx.stroke();

    const topX = -4 + Math.cos(-1.05) * arcR;
    const topY = Math.sin(-1.05) * arcR;
    const botX = -4 + Math.cos(1.05) * arcR;
    const botY = Math.sin(1.05) * arcR;
    const pullX = topX - bowDraw * 9.5;

    ctx.strokeStyle = '#F3EDE2';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(pullX, 0);
    ctx.lineTo(botX, botY);
    ctx.stroke();

    if (animState === 'ATTACK' || bowDraw > 0.05) {
      ctx.strokeStyle = wpn.glowColor ?? '#FDE047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pullX, 0);
      ctx.lineTo(pullX + 20, 0);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(pullX + 23, 0);
      ctx.lineTo(pullX + 18, -3);
      ctx.lineTo(pullX + 18, 3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (wpn.type === 'STAFF') {
    ctx.rotate(0.22);
    const topLen = -24 * s;
    const botLen = 14 * s;

    ctx.strokeStyle = blade;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, botLen);
    ctx.lineTo(0, topLen);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, topLen - 4, 5.8, 0.25, Math.PI * 1.75);
    ctx.stroke();

    const orbColor = tintOverride ?? wpn.glowColor ?? edge;
    ctx.fillStyle = orbColor;
    ctx.shadowColor = orbColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, topLen - 4, 3.6 + Math.sin(elapsedTime * 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (wpn.type === 'DAGGER') {
    ctx.rotate(-0.85);
    const len = 17.5 * s;

    ctx.fillStyle = '#3B2F2F';
    ctx.fillRect(-1.3, -4, 2.6, 4.5);

    ctx.fillStyle = edge;
    ctx.fillRect(-4.2, 0, 8.4, 2.2);

    ctx.fillStyle = blade;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2.4, 2.2);
    ctx.lineTo(2.4, 2.2);
    ctx.quadraticCurveTo(3.2, len * 0.6, 0, len);
    ctx.quadraticCurveTo(-2.2, len * 0.55, -2.4, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (!isAfterimage && !tintOverride && wpn.hasParticles && wpn.particleColor) {
    ctx.shadowBlur = 6;
    ctx.shadowColor = wpn.particleColor;
    ctx.fillStyle = wpn.particleColor;
    for (let i = 0; i < 3; i++) {
      const t = elapsedTime * 3.5 + i * 2.1;
      const px = Math.cos(t) * 8;
      const py = (wpn.type === 'STAFF' ? -22 : 15) + Math.sin(t * 1.3) * 7;
      ctx.beginPath();
      ctx.arc(px, py, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!isAfterimage && !tintOverride && wpn.corrupted) {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(Math.sin(elapsedTime * 7) * 5, 10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPotionDrinkSparkle(
  ctx: CanvasRenderingContext2D,
  elapsedTime: number,
  drinkTimer: number,
  kind: FlaskKind
): void {
  const color =
    kind === 'LIFE'
      ? '#4ADE80'
      : kind === 'MANA'
      ? '#60A5FA'
      : kind === 'QUICKSILVER'
      ? '#38BDF8'
      : '#FACC15';
  const alpha = Math.min(1, drinkTimer * 2.2);

  ctx.save();
  ctx.strokeStyle = rgba(color, alpha * 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 8 - (0.55 - drinkTimer) * 26, 16, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = rgba(color, alpha);
  for (let i = 0; i < 4; i++) {
    const a = elapsedTime * 5 + (i * Math.PI) / 2;
    const px = Math.cos(a) * 12;
    const py = -4 - ((elapsedTime * 35 + i * 9) % 24);
    ctx.fillRect(px - 1, py - 3, 2, 6);
    ctx.fillRect(px - 3, py - 1, 6, 2);
  }
  ctx.restore();
}

function drawLevelUpPillar(
  ctx: CanvasRenderingContext2D,
  elapsedTime: number,
  progress: number,
  runeColor: string
): void {
  const alpha = Math.sin(Math.min(1, progress) * Math.PI);
  const beamW = 28 + (1 - progress) * 14;

  ctx.save();
  const grad = ctx.createLinearGradient(0, FOOT_LOCAL_Y + 2, 0, -148);
  grad.addColorStop(0, rgba('#FDE047', alpha * 0.72));
  grad.addColorStop(0.45, rgba(runeColor, alpha * 0.42));
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-beamW * 0.5, -148, beamW, 166);

  const ringR = 18 + (1 - progress) * 60;
  ctx.strokeStyle = rgba('#FEF08A', alpha * 0.92);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, FOOT_LOCAL_Y - 2, ringR, ringR * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = rgba('#FEF08A', alpha);
  for (let i = 0; i < 6; i++) {
    const ang = elapsedTime * 3 + (i * Math.PI * 2) / 6;
    const rx = Math.cos(ang) * (ringR * 0.85);
    const ry = FOOT_LOCAL_Y - 4 + Math.sin(ang) * (ringR * 0.35) - (1 - progress) * 34;
    ctx.beginPath();
    ctx.moveTo(rx, ry - 4);
    ctx.lineTo(rx + 3, ry);
    ctx.lineTo(rx, ry + 4);
    ctx.lineTo(rx - 3, ry);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDeathDissolve(
  ctx: CanvasRenderingContext2D,
  deathProgress: number,
  appearance: CharacterAppearance,
  flipX: 1 | -1
): void {
  const p = Math.max(0, Math.min(1, deathProgress));
  const fall = Math.min(1, p * 1.8);
  const ashFade = Math.max(0, 1 - Math.max(0, p - 0.25) / 0.75);

  ctx.save();
  ctx.scale(flipX, 1);

  ctx.fillStyle = `rgba(28, 24, 32, ${0.45 * (1 - p * 0.4)})`;
  ctx.beginPath();
  ctx.ellipse(6 * fall, 14, 18 + p * 8, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ashFade > 0.04) {
    ctx.save();
    ctx.globalAlpha = ashFade;
    ctx.translate(4 * fall, 11 * fall);
    ctx.rotate(Math.PI * 0.46 * fall);

    ctx.fillStyle = appearance.armor.robeColor;
    ctx.strokeStyle = appearance.outlineColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(8, -18);
    ctx.lineTo(10, 8);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -23, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 16; i++) {
    const seed = i * 37.3;
    const driftX = (Math.sin(seed) * 18 + p * 26) * (i % 2 === 0 ? 1 : 0.6);
    const driftY = 10 - p * (18 + (i % 5) * 9) + Math.cos(seed) * 6;
    const r = Math.max(0.6, (2.8 - p * 2.1) * (i % 3 === 0 ? 1.2 : 0.8));
    ctx.fillStyle =
      i % 4 === 0
        ? rgba(appearance.scarRuneColor, (1 - p) * 0.9)
        : `rgba(182, 174, 164, ${(1 - p) * 0.85})`;
    ctx.beginPath();
    ctx.arc(driftX, driftY, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
