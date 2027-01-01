import {
  ActDefinition,
  ElementType,
  EnemyArchetype,
  EnemyTier,
} from '../types';
import { RARE_MODIFIERS } from '../data/acts';
import {
  EnemyVisualSpec,
  FLOOR_TEXTURE_SPECS,
  FloorImageLookup,
  SPRITE_SPECS,
  SpriteImageLookup,
  SpriteSpec,
  drawSpriteWithOptionalTint,
  getLoadedFloorTexture,
  getLoadedSprite,
  prepareFloorTileSource,
  resolveActFloorVisual,
  resolveEnemyVisual,
} from './spriteRegistry';

export interface EnvProp {
  kind: 'TOMBSTONE' | 'TORCH' | 'BANNER' | 'BRAZIER' | 'CRYSTAL' | 'RUIN_SLAB';
  x: number;
  y: number;
  scale: number;
  seed: number;
}

export interface EnemyRenderInput {
  id: string;
  actId?: number;
  name: string;
  title?: string;
  tier: EnemyTier;
  role: EnemyArchetype['role'] | 'BOSS';
  element: ElementType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  color: string;
  accentColor: string;
  modifiers: (keyof typeof RARE_MODIFIERS)[];
  hitFlash: number;
  slowTimer: number;
  phase: 1 | 2;
  chargeActive: boolean;
  walkPhase?: number;
  facingX?: 1 | -1;
  spriteLookup?: SpriteImageLookup;
}

export interface EnemyKinematics {
  flipX: 1 | -1;
  moveRatio: number;
  bounceY: number;
  swayX: number;
  tilt: number;
  scaleX: number;
  scaleY: number;
  shadowScale: number;
}

export function computeEnemyKinematics(
  e: Pick<
    EnemyRenderInput,
    'id' | 'tier' | 'role' | 'x' | 'y' | 'vx' | 'vy' | 'hitFlash' | 'chargeActive' | 'walkPhase' | 'facingX'
  >,
  playerX: number,
  playerY: number,
  elapsedTime: number
): EnemyKinematics {
  const isBoss = e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS';
  const speed = Math.hypot(e.vx, e.vy);
  const refSpeed = e.tier === 'ACT_BOSS' ? 82 : e.tier === 'MID_BOSS' ? 95 : 108;
  const moveRatio = e.chargeActive ? 1.32 : Math.min(1.25, speed / refSpeed);

  let flipX: 1 | -1;
  if (e.facingX !== undefined) {
    flipX = e.facingX;
  } else if (Math.abs(e.vx) > 12) {
    flipX = e.vx < 0 ? -1 : 1;
  } else {
    const look = Math.atan2(playerY - e.y, playerX - e.x);
    flipX = Math.cos(look) < -0.05 ? -1 : 1;
  }

  let hash = 0;
  for (let i = 0; i < e.id.length; i++) {
    hash = (hash * 31 + e.id.charCodeAt(i)) % 997;
  }
  const phaseSeed = (hash / 997) * Math.PI * 2;
  const stridePhase =
    e.walkPhase !== undefined
      ? e.walkPhase
      : elapsedTime * (isBoss ? 5.8 : 8.4) + phaseSeed;

  const activeMove = Math.min(1, moveRatio / 0.16);
  const idleWeight = 1 - activeMove;

  const stepSin = Math.abs(Math.sin(stridePhase));
  const bounceAmp = e.tier === 'ACT_BOSS' ? 5.8 : e.tier === 'MID_BOSS' ? 4.7 : 3.9;
  const bounceY =
    activeMove > 0 && stepSin > 0
      ? -stepSin * bounceAmp * Math.min(1.18, moveRatio) * activeMove
      : 0;

  const swayAmp = isBoss ? 3.4 : 2.5;
  let swayX = Math.sin(stridePhase) * swayAmp * Math.min(1.1, moveRatio) * activeMove;

  const strideRock = Math.cos(stridePhase) * (isBoss ? 0.034 : 0.048);
  const forwardLean = e.chargeActive ? 0.15 : 0.032;
  let tilt = (strideRock + forwardLean) * Math.min(1.1, moveRatio) * activeMove;

  const plant = (1 - stepSin) * activeMove * Math.min(1, moveRatio);
  const breatheWave = Math.sin(elapsedTime * (isBoss ? 2.4 : 3.4) + phaseSeed);
  const bomberPulse = e.role === 'BOMBER' ? Math.sin(elapsedTime * 11 + phaseSeed) * 0.06 : 0;

  const scaleY =
    (1 +
      breatheWave * (isBoss ? 0.025 : 0.019) * idleWeight -
      plant * 0.022 +
      stepSin * activeMove * 0.014) *
    (1 + bomberPulse);
  const scaleX =
    (1 -
      breatheWave * (isBoss ? 0.015 : 0.011) * idleWeight +
      plant * 0.015 -
      stepSin * activeMove * 0.01) *
    (1 + bomberPulse);

  if (e.hitFlash > 0) {
    const shudder = Math.sin(e.hitFlash * 92) * 2.4;
    swayX += shudder;
    tilt -= 0.05;
  }

  const shadowScale = Math.max(0.75, 1 - Math.abs(bounceY) * 0.034);

  return {
    flipX,
    moveRatio,
    bounceY,
    swayX,
    tilt,
    scaleX,
    scaleY,
    shadowScale,
  };
}

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(220, 38, 38, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function brightenHex(hex: string, boost: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + boost));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + boost));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + boost));
  return `rgb(${r}, ${g}, ${b})`;
}

export function generateActProps(
  actId: number,
  worldW: number,
  worldH: number,
  pillars: { x: number; y: number; r: number }[]
): EnvProp[] {
  const props: EnvProp[] = [];
  let seed = actId * 1373 + 89;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const propPoolForAct = (): EnvProp['kind'][] => {
    if (actId === 1) return ['TOMBSTONE', 'TORCH', 'TOMBSTONE', 'RUIN_SLAB'];
    if (actId === 2 || actId === 7) return ['TORCH', 'RUIN_SLAB', 'CRYSTAL'];
    if (actId === 3 || actId === 8) return ['BANNER', 'BRAZIER', 'TORCH', 'RUIN_SLAB'];
    if (actId === 4) return ['BRAZIER', 'BRAZIER', 'RUIN_SLAB'];
    if (actId === 5 || actId === 9) return ['CRYSTAL', 'TORCH', 'RUIN_SLAB'];
    return ['TORCH', 'BRAZIER', 'TOMBSTONE', 'CRYSTAL'];
  };

  const pool = propPoolForAct();

  const torchSpots = [
    { x: worldW * 0.5 - 230, y: worldH * 0.5 - 165 },
    { x: worldW * 0.5 + 230, y: worldH * 0.5 - 165 },
    { x: worldW * 0.5 - 230, y: worldH * 0.5 + 165 },
    { x: worldW * 0.5 + 230, y: worldH * 0.5 + 165 },
  ];
  for (const spot of torchSpots) {
    props.push({
      kind: actId === 4 || actId >= 8 ? 'BRAZIER' : 'TORCH',
      x: spot.x,
      y: spot.y,
      scale: 1.05,
      seed: rand() * 100,
    });
  }

  for (let i = 0; i < 34; i++) {
    const x = 110 + rand() * (worldW - 220);
    const y = 110 + rand() * (worldH - 220);
    if (Math.hypot(x - worldW * 0.5, y - worldH * 0.5) < 135) continue;
    if (pillars.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + 34)) continue;
    const kind = pool[Math.floor(rand() * pool.length)];
    props.push({
      kind,
      x,
      y,
      scale: 0.85 + rand() * 0.35,
      seed: rand() * 100,
    });
  }

  return props;
}

function drawArenaRitualAndBorder(
  ctx: CanvasRenderingContext2D,
  act: ActDefinition,
  worldW: number,
  worldH: number
): void {
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
  ctx.strokeStyle = rgba(act.palette.accent, 0.28);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 215, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 224, 212, 0.11)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 196, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
    ctx.lineTo(cx + Math.cos(a) * 215, cy + Math.sin(a) * 215);
    ctx.stroke();
  }

  ctx.strokeStyle = brightenHex(act.palette.wallHighlight, 18);
  ctx.lineWidth = 20;
  ctx.strokeRect(14, 14, worldW - 28, worldH - 28);
}

export function bakeActTerrain(
  ctx: CanvasRenderingContext2D,
  act: ActDefinition,
  worldW: number,
  worldH: number,
  floorLookup?: FloorImageLookup
): boolean {
  const floorVisual = resolveActFloorVisual(act.id);
  const floorSpec = FLOOR_TEXTURE_SPECS[floorVisual.textureKey];
  const floorImage = getLoadedFloorTexture(floorVisual.textureKey, floorLookup);

  if (floorImage) {
    const tileSource = prepareFloorTileSource(floorImage, floorSpec, floorVisual);
    const tileSize = floorVisual.tileSizeWorld;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let y = 0; y < worldH; y += tileSize) {
      for (let x = 0; x < worldW; x += tileSize) {
        ctx.drawImage(tileSource, x, y, tileSize, tileSize);
      }
    }

    if (floorVisual.darkenAlpha > 0.01) {
      ctx.fillStyle = rgba(floorVisual.darkenColor, floorVisual.darkenAlpha);
      ctx.fillRect(0, 0, worldW, worldH);
    }

    const edgeVig = ctx.createRadialGradient(
      worldW * 0.5,
      worldH * 0.5,
      Math.min(worldW, worldH) * 0.28,
      worldW * 0.5,
      worldH * 0.5,
      Math.max(worldW, worldH) * 0.65
    );
    edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeVig.addColorStop(1, 'rgba(4, 3, 8, 0.34)');
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, worldW, worldH);
    ctx.restore();

    drawArenaRitualAndBorder(ctx, act, worldW, worldH);
    return true;
  }

  const baseFloor = brightenHex(act.palette.floor, 22);
  const patchFloor = brightenHex(act.palette.floorTile, 28);

  ctx.fillStyle = baseFloor;
  ctx.fillRect(0, 0, worldW, worldH);

  let seed = act.id * 4999 + 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 58; i++) {
    const px = rand() * worldW;
    const py = rand() * worldH;
    const rx = 90 + rand() * 180;
    const ry = 65 + rand() * 130;
    const grad = ctx.createRadialGradient(px, py, 10, px, py, rx);
    grad.addColorStop(0, patchFloor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  for (let i = 0; i < 210; i++) {
    const sx = 40 + rand() * (worldW - 80);
    const sy = 40 + rand() * (worldH - 80);
    const w = 26 + rand() * 44;
    const h = 16 + rand() * 28;
    const rot = (rand() - 0.5) * 0.35;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);

    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 248, 235, 0.045)' : 'rgba(0, 0, 0, 0.16)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 4);
    ctx.fill();
    ctx.stroke();

    if (i % 4 === 0) {
      ctx.strokeStyle = 'rgba(12, 10, 16, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.2);
      ctx.lineTo(0, h * 0.1);
      ctx.lineTo(w * 0.25, -h * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  const pathGrad = ctx.createLinearGradient(worldW * 0.5, 80, worldW * 0.5, worldH - 80);
  pathGrad.addColorStop(0, 'rgba(230, 220, 200, 0.03)');
  pathGrad.addColorStop(0.5, 'rgba(230, 220, 200, 0.08)');
  pathGrad.addColorStop(1, 'rgba(230, 220, 200, 0.03)');
  ctx.fillStyle = pathGrad;
  ctx.fillRect(worldW * 0.5 - 78, 40, 156, worldH - 80);

  if (act.id === 2 || act.id === 4 || act.id === 5 || act.id === 10) {
    const hazardColor =
      act.id === 2
        ? 'rgba(34, 197, 94, 0.12)'
        : act.id === 4
        ? 'rgba(249, 115, 22, 0.15)'
        : act.id === 5
        ? 'rgba(125, 211, 252, 0.13)'
        : 'rgba(192, 132, 252, 0.13)';
    for (let i = 0; i < 16; i++) {
      const hx = 100 + rand() * (worldW - 200);
      const hy = 100 + rand() * (worldH - 200);
      ctx.fillStyle = hazardColor;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 35 + rand() * 50, 20 + rand() * 30, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawArenaRitualAndBorder(ctx, act, worldW, worldH);
  return false;
}

export function renderEnvProps(
  ctx: CanvasRenderingContext2D,
  props: EnvProp[],
  elapsedTime: number,
  accentColor: string
): void {
  for (const p of props) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale, p.scale);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'TOMBSTONE') {
      ctx.fillStyle = '#3F3A47';
      ctx.strokeStyle = '#6E667A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, 7);
      ctx.lineTo(-8, -7);
      ctx.arc(0, -7, 8, Math.PI, 0);
      ctx.lineTo(8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#231F29';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 1);
      ctx.moveTo(-4, -6);
      ctx.lineTo(4, -6);
      ctx.stroke();
    } else if (p.kind === 'TORCH' || p.kind === 'BRAZIER') {
      const flicker = Math.sin(elapsedTime * 11 + p.seed) * 1.6;
      if (p.kind === 'TORCH') {
        ctx.fillStyle = '#4A3728';
        ctx.fillRect(-2, -12, 4, 19);
        ctx.fillStyle = '#78716C';
        ctx.fillRect(-4, -14, 8, 3);
      } else {
        ctx.fillStyle = '#3F3A45';
        ctx.strokeStyle = '#78716C';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-9, -4);
        ctx.lineTo(9, -4);
        ctx.lineTo(6, 7);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      const fireY = p.kind === 'TORCH' ? -17 : -8;
      const halo = ctx.createRadialGradient(0, fireY, 1, 0, fireY, 26 + flicker);
      halo.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      halo.addColorStop(0.5, 'rgba(249, 115, 22, 0.22)');
      halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, fireY, 26 + flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-4.5, fireY + 3);
      ctx.quadraticCurveTo(0, fireY - 10 - flicker, 4.5, fireY + 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, fireY, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'BANNER') {
      ctx.strokeStyle = '#78716C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -22);
      ctx.stroke();

      const sway = Math.sin(elapsedTime * 3 + p.seed) * 2;
      ctx.fillStyle = rgba(accentColor, 0.85);
      ctx.strokeStyle = '#C89B3C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, -20);
      ctx.lineTo(6, -20);
      ctx.lineTo(5 + sway, -3);
      ctx.lineTo(sway, -7);
      ctx.lineTo(-5 + sway, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'CRYSTAL') {
      ctx.fillStyle = rgba(accentColor, 0.72);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(6, -2);
      ctx.lineTo(3, 7);
      ctx.lineTo(-4, 7);
      ctx.lineTo(-6, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#35303D';
      ctx.strokeStyle = '#575063';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(-6, -4);
      ctx.lineTo(7, -3);
      ctx.lineTo(11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

function computeEnemyBodyWorldHeight(e: EnemyRenderInput, scaleMultiplier: number): number {
  if (e.tier === 'ACT_BOSS') return 124 * scaleMultiplier;
  if (e.tier === 'MID_BOSS') return 96 * scaleMultiplier;
  if (e.tier === 'RARE') return 78 * scaleMultiplier;
  if (e.tier === 'CHAMPION') return 68 * scaleMultiplier;
  const radiusRatio = Math.max(0.9, Math.min(1.16, e.radius / 15));
  return 58 * radiusRatio * scaleMultiplier;
}

function renderRealisticEnemySprite(
  ctx: CanvasRenderingContext2D,
  e: EnemyRenderInput,
  spriteImage: CanvasImageSource,
  spec: SpriteSpec,
  visual: EnemyVisualSpec,
  footOffsetY: number,
  bodyWorldH: number,
  kinematics: EnemyKinematics,
  isBoss: boolean
): void {
  const drawH = bodyWorldH * (spec.height / spec.bodyPixelHeight);
  const drawW = drawH * (spec.width / spec.height);
  const footRatio = spec.footY / spec.height;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(kinematics.swayX, footOffsetY + kinematics.bounceY);
  ctx.scale(kinematics.flipX * spec.naturalFacingX, 1);
  ctx.rotate(kinematics.tilt);
  ctx.scale(kinematics.scaleX, kinematics.scaleY);

  if (e.tier !== 'NORMAL') {
    const glowCol =
      e.tier === 'CHAMPION'
        ? '#38BDF8'
        : e.tier === 'RARE'
        ? '#FACC15'
        : e.phase === 2
        ? '#EF4444'
        : e.accentColor;
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = isBoss ? 14 : 9;
  }

  const tintColor = e.hitFlash > 0 ? '#FFFFFF' : e.slowTimer > 0 ? '#60A5FA' : null;
  const tintAlpha = e.hitFlash > 0 ? 0.76 : e.slowTimer > 0 ? 0.38 : 0;

  drawSpriteWithOptionalTint(
    ctx,
    spriteImage,
    spec,
    -drawW * 0.5,
    -drawH * footRatio,
    drawW,
    drawH,
    tintColor,
    tintAlpha,
    visual.baseTintColor,
    visual.baseTintAlpha
  );

  ctx.restore();
}

export function renderDistinctEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyRenderInput,
  playerX: number,
  playerY: number,
  elapsedTime: number
): void {
  const isBoss = e.tier === 'ACT_BOSS' || e.tier === 'MID_BOSS';
  const visualMult =
    e.tier === 'ACT_BOSS'
      ? 1.55
      : e.tier === 'MID_BOSS'
      ? 1.45
      : e.tier === 'RARE'
      ? 1.24
      : e.tier === 'CHAMPION'
      ? 1.12
      : 1.0;
  const r = e.radius * visualMult;
  const footOffsetY = r * 0.62;
  const kinematics = computeEnemyKinematics(e, playerX, playerY, elapsedTime);
  const shadowX = e.x + kinematics.swayX * 0.38;

  const enemyVisual = resolveEnemyVisual({
    actId: e.actId ?? 1,
    name: e.name,
    role: e.role,
    tier: e.tier,
  });
  const spriteSpec = SPRITE_SPECS[enemyVisual.spriteKey];
  const spriteImage = getLoadedSprite(enemyVisual.spriteKey, e.spriteLookup);
  const bodyWorldH = computeEnemyBodyWorldHeight(e, enemyVisual.scaleMultiplier);

  if (e.tier !== 'NORMAL') {
    const auraColor =
      e.tier === 'CHAMPION'
        ? '#38BDF8'
        : e.tier === 'RARE'
        ? '#FACC15'
        : e.accentColor;
    const pulse = 1 + Math.sin(elapsedTime * 4.8) * 0.08;

    ctx.save();
    ctx.strokeStyle = rgba(auraColor, isBoss ? 0.88 : 0.75);
    ctx.lineWidth = isBoss ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(shadowX, e.y + footOffsetY - 2, (r + 11) * pulse, (r * 0.5 + 5) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = rgba(auraColor, isBoss ? 0.2 : 0.14);
    ctx.beginPath();
    ctx.ellipse(shadowX, e.y + footOffsetY - 2, r + 8, r * 0.48 + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const shadowAlpha = 0.62 * Math.max(0.72, kinematics.shadowScale);
  ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(
    shadowX,
    e.y + footOffsetY,
    r * 1.12 * kinematics.shadowScale,
    r * 0.46 * kinematics.shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const bodyFill =
    e.hitFlash > 0
      ? '#FFFFFF'
      : e.slowTimer > 0
      ? '#60A5FA'
      : brightenHex(e.color, 18);
  const rimStroke =
    e.tier === 'CHAMPION'
      ? '#7DD3FC'
      : e.tier === 'RARE'
      ? '#FEF08A'
      : isBoss
      ? '#FDE047'
      : '#E6E0D4';

  ctx.save();
  ctx.translate(e.x, e.y);

  if (spriteImage) {
    renderRealisticEnemySprite(
      ctx,
      e,
      spriteImage,
      spriteSpec,
      enemyVisual,
      footOffsetY,
      bodyWorldH,
      kinematics,
      isBoss
    );
  } else if (isBoss) {
    renderBossFigure(ctx, e, r, kinematics.flipX, bodyFill, rimStroke, elapsedTime, kinematics);
  } else {
    renderArchetypeSilhouette(
      ctx,
      e.role,
      r,
      kinematics.flipX,
      bodyFill,
      rimStroke,
      e.accentColor,
      elapsedTime,
      kinematics
    );
  }

  ctx.restore();

  const overheadAnchorY = spriteImage
    ? e.y + footOffsetY - bodyWorldH
    : e.y - r;

  if (isBoss) {
    const bw = e.tier === 'ACT_BOSS' ? 116 : 96;
    const bh = 8;
    const bx = e.x - bw * 0.5;
    const by = overheadAnchorY - (spriteImage ? 14 : 24);

    ctx.save();
    ctx.font = '700 12px "Noto Serif KR", "Noto Sans KR", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 6, 12, 0.95)';
    ctx.lineWidth = 3.5;
    const titleLabel = e.phase === 2 ? `${e.name} [광폭]` : e.name;
    ctx.strokeText(titleLabel, e.x, by - 6);
    ctx.fillStyle = e.tier === 'ACT_BOSS' ? '#FEF08A' : '#FCA5A5';
    ctx.fillText(titleLabel, e.x, by - 6);

    ctx.fillStyle = 'rgba(10, 8, 14, 0.9)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = e.phase === 2 ? '#EF4444' : '#DC2626';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    ctx.strokeStyle = '#C89B3C';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.restore();
  } else if (e.tier !== 'NORMAL' || e.hp < e.maxHp) {
    const bw = e.tier === 'RARE' ? 58 : e.tier === 'CHAMPION' ? 44 : 32;
    const bh = e.tier === 'RARE' ? 5.5 : 4.5;
    const bx = e.x - bw * 0.5;
    const by = overheadAnchorY - (spriteImage ? 10 : 13);

    if (e.tier === 'RARE') {
      ctx.font = '600 10.5px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8, 6, 12, 0.92)';
      ctx.lineWidth = 2.8;
      ctx.strokeText(e.name, e.x, by - 4);
      ctx.fillStyle = '#FDE047';
      ctx.fillText(e.name, e.x, by - 4);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle =
      e.tier === 'CHAMPION'
        ? '#38BDF8'
        : e.tier === 'RARE'
        ? '#FACC15'
        : '#EF4444';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}

function renderArchetypeSilhouette(
  ctx: CanvasRenderingContext2D,
  role: EnemyArchetype['role'] | 'BOSS',
  r: number,
  flipX: 1 | -1,
  bodyFill: string,
  rimStroke: string,
  accent: string,
  elapsedTime: number,
  kinematics?: EnemyKinematics
): void {
  const bob = kinematics ? kinematics.bounceY : Math.sin(elapsedTime * 7) * 1.4;
  const sway = kinematics ? kinematics.swayX : 0;
  ctx.save();
  ctx.translate(sway, bob);
  ctx.scale(flipX * (kinematics ? kinematics.scaleX : 1), kinematics ? kinematics.scaleY : 1);
  if (kinematics) ctx.rotate(kinematics.tilt);
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';

  if (role === 'MELEE') {
    ctx.fillStyle = '#241E2B';
    ctx.fillRect(-r * 0.42, r * 0.45, r * 0.28, r * 0.42);
    ctx.fillRect(r * 0.14, r * 0.45, r * 0.28, r * 0.42);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.52);
    ctx.lineTo(r * 0.75, -r * 0.58);
    ctx.lineTo(r * 0.52, r * 0.54);
    ctx.lineTo(-r * 0.56, r * 0.54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 12, 20, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.2);
    ctx.lineTo(r * 0.35, -r * 0.2);
    ctx.moveTo(-r * 0.28, r * 0.08);
    ctx.lineTo(r * 0.28, r * 0.08);
    ctx.stroke();

    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(r * 0.12, -r * 0.86, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.12);
    ctx.lineTo(r * 1.38, -r * 0.92);
    ctx.lineTo(r * 1.48, -r * 0.62);
    ctx.lineTo(r * 0.75, 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (role === 'RANGED') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 1.18);
    ctx.lineTo(r * 0.48, -r * 0.45);
    ctx.lineTo(r * 0.56, r * 0.62);
    ctx.lineTo(0, r * 0.48);
    ctx.lineTo(-r * 0.58, r * 0.62);
    ctx.lineTo(-r * 0.48, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14101A';
    ctx.beginPath();
    ctx.arc(r * 0.08, -r * 0.74, r * 0.26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#E5C77B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(r * 0.48, -r * 0.12, r * 0.7, -1.0, 1.0);
    ctx.stroke();
    ctx.strokeStyle = '#F3EDE2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r * 0.48 + Math.cos(-1) * r * 0.7, -r * 0.12 + Math.sin(-1) * r * 0.7);
    ctx.lineTo(r * 0.48 + Math.cos(1) * r * 0.7, -r * 0.12 + Math.sin(1) * r * 0.7);
    ctx.stroke();
  } else if (role === 'CHARGER') {
    ctx.fillStyle = '#1E1A24';
    ctx.fillRect(-r * 0.52, r * 0.36, r * 0.26, r * 0.46);
    ctx.fillRect(r * 0.22, r * 0.32, r * 0.28, r * 0.5);

    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.22);
    ctx.lineTo(-r * 0.18, -r * 0.76);
    ctx.lineTo(r * 0.68, -r * 0.48);
    ctx.lineTo(r * 0.54, r * 0.44);
    ctx.lineTo(-r * 0.58, r * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(r * 0.58, -r * 0.66, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'BOMBER') {
    const swell = 1 + Math.sin(elapsedTime * 12) * 0.1;
    ctx.scale(swell, swell);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.25, r * 0.24, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.15, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 1.25);
    ctx.lineTo(r * 0.45, -r * 0.6);
    ctx.lineTo(r * 0.68, r * 0.72);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.68, r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(r * 0.85, -r * 0.35, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(r * 0.12, -r * 0.88, 2.4, 2);
  ctx.restore();
}

function renderBossFigure(
  ctx: CanvasRenderingContext2D,
  e: EnemyRenderInput,
  r: number,
  flipX: 1 | -1,
  bodyFill: string,
  rimStroke: string,
  elapsedTime: number,
  kinematics?: EnemyKinematics
): void {
  const bob = kinematics ? kinematics.bounceY : Math.sin(elapsedTime * 3.2) * 2.5;
  const sway = kinematics ? kinematics.swayX : 0;
  ctx.save();
  ctx.translate(sway, bob);
  ctx.scale(flipX * (kinematics ? kinematics.scaleX : 1), kinematics ? kinematics.scaleY : 1);
  if (kinematics) ctx.rotate(kinematics.tilt);

  ctx.fillStyle = rgba(e.accentColor, 0.36);
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.65, -r * 0.65);
  ctx.quadraticCurveTo(-r * 1.35, 0, -r * 1.05, r * 0.78);
  ctx.lineTo(r * 0.72, r * 0.75);
  ctx.lineTo(r * 0.55, -r * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#241E2B';
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 2;
  ctx.fillRect(-r * 0.45, r * 0.42, r * 0.3, r * 0.42);
  ctx.strokeRect(-r * 0.45, r * 0.42, r * 0.3, r * 0.42);
  ctx.fillRect(r * 0.15, r * 0.42, r * 0.3, r * 0.42);
  ctx.strokeRect(r * 0.15, r * 0.42, r * 0.3, r * 0.42);

  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.78, -r * 0.72);
  ctx.lineTo(r * 0.82, -r * 0.72);
  ctx.lineTo(r * 0.56, r * 0.52);
  ctx.lineTo(-r * 0.56, r * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = rgba(e.accentColor, 0.78);
  ctx.lineWidth = 2;
  for (let rib = -0.42; rib <= 0.18; rib += 0.28) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * rib);
    ctx.quadraticCurveTo(0, r * (rib + 0.14), r * 0.48, r * rib);
    ctx.stroke();
  }
  ctx.fillStyle = e.accentColor;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.35);
  ctx.lineTo(r * 0.16, -r * 0.15);
  ctx.lineTo(0, r * 0.08);
  ctx.lineTo(-r * 0.16, -r * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = e.accentColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.68);
  ctx.lineTo(-r * 1.25, -r * 1.05);
  ctx.lineTo(-r * 0.45, -r * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(r * 0.82, -r * 0.68);
  ctx.lineTo(r * 1.25, -r * 1.08);
  ctx.lineTo(r * 0.45, -r * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bodyFill;
  ctx.beginPath();
  ctx.arc(0, -r * 0.98, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = e.phase === 2 ? '#EF4444' : '#FDE047';
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, -r * 1.22);
  ctx.lineTo(-r * 0.24, -r * 1.58);
  ctx.lineTo(-r * 0.08, -r * 1.3);
  ctx.lineTo(0.04 * r, -r * 1.66);
  ctx.lineTo(r * 0.18, -r * 1.3);
  ctx.lineTo(r * 0.34, -r * 1.55);
  ctx.lineTo(r * 0.38, -r * 1.22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = e.accentColor;
  ctx.shadowBlur = 10;
  ctx.fillRect(-r * 0.08, -r * 1.04, 4, 2.6);
  ctx.fillRect(r * 0.14, -r * 1.04, 4, 2.6);
  ctx.shadowBlur = 0;

  const swing = Math.sin(elapsedTime * 4) * 0.18;
  ctx.save();
  ctx.translate(r * 0.78, -r * 0.2);
  ctx.rotate(0.45 + swing);
  ctx.fillStyle = '#1E1B26';
  ctx.strokeStyle = e.accentColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4, -r * 0.95);
  ctx.lineTo(5, -r * 0.95);
  ctx.lineTo(8, r * 0.55);
  ctx.lineTo(0, r * 0.92);
  ctx.lineTo(-7, r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
