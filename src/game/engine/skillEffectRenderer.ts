import { SkillId, SupportRuneId } from '../types';

export interface SkillEffectInstance {
  kind:
    | 'HEAVY_CONE'
    | 'WHIRLWIND_RING'
    | 'SUNDER_FISSURE'
    | 'RAIN_FALL'
    | 'VENOM_SLASH'
    | 'FROST_RING'
    | 'ARC_BOLT'
    | 'GOLD_TRAIL';
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  angle?: number;
  radius: number;
  maxRadius?: number;
  color: string;
  life: number;
  maxLife: number;
  supports?: SupportRuneId[];
  points?: { x: number; y: number }[];
  seed?: number;
}

export interface ShapedProjectileInput {
  fromPlayer: boolean;
  skillId?: SkillId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  chainsLeft?: number;
  supports?: SupportRuneId[];
}

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(249, 115, 22, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function renderShapedProjectile(
  ctx: CanvasRenderingContext2D,
  p: ShapedProjectileInput,
  elapsedTime: number
): void {
  const ang = Math.atan2(p.vy, p.vx);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);

  if (!p.fromPlayer) {
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(p.radius * 1.4, 0);
    ctx.lineTo(-p.radius, p.radius * 0.85);
    ctx.lineTo(-p.radius * 0.5, 0);
    ctx.lineTo(-p.radius, -p.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (p.skillId === 'twin_shot') {
    const trailGrad = ctx.createLinearGradient(-34, 0, 10, 0);
    trailGrad.addColorStop(0, 'rgba(243, 237, 226, 0)');
    trailGrad.addColorStop(1, 'rgba(253, 230, 138, 0.85)');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();

    ctx.strokeStyle = '#F3EDE2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(6, -3.5);
    ctx.lineTo(8, 0);
    ctx.lineTo(6, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#C89B3C';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(-16, -3.5);
    ctx.moveTo(-11, 0);
    ctx.lineTo(-16, 3.5);
    ctx.stroke();
  } else if (p.skillId === 'venom_flurry') {
    const vGrad = ctx.createLinearGradient(-26, 0, 8, 0);
    vGrad.addColorStop(0, 'rgba(34, 197, 94, 0)');
    vGrad.addColorStop(1, 'rgba(74, 222, 128, 0.85)');
    ctx.strokeStyle = vGrad;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-10, Math.sin(elapsedTime * 22) * 3, 6, 0);
    ctx.stroke();

    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = '#BBF7D0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(-10, Math.sin(elapsedTime * 18) * 3.5, 2.1, 0, Math.PI * 2);
    ctx.arc(-18, -Math.cos(elapsedTime * 15) * 3, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.skillId === 'fireball') {
    const tail = ctx.createLinearGradient(-42, 0, 6, 0);
    tail.addColorStop(0, 'rgba(239, 68, 68, 0)');
    tail.addColorStop(0.5, 'rgba(249, 115, 22, 0.55)');
    tail.addColorStop(1, 'rgba(253, 224, 71, 0.92)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(4, -p.radius * 0.95);
    ctx.quadraticCurveTo(-22, -p.radius * 0.5 + Math.sin(elapsedTime * 25) * 2.5, -42, 0);
    ctx.quadraticCurveTo(-22, p.radius * 0.5 - Math.sin(elapsedTime * 25) * 2.5, 4, p.radius * 0.95);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = '#F97316';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(2, 0, p.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.skillId === 'bone_spear') {
    const wake = ctx.createLinearGradient(-46, 0, 12, 0);
    wake.addColorStop(0, 'rgba(192, 132, 252, 0)');
    wake.addColorStop(1, 'rgba(233, 213, 255, 0.72)');
    ctx.strokeStyle = wake;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();

    ctx.fillStyle = '#F3EDE2';
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(4, -4.5);
    ctx.lineTo(1, -2);
    ctx.lineTo(-16, -2.5);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-16, 2.5);
    ctx.lineTo(1, 2);
    ctx.lineTo(4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if ((p.chainsLeft ?? 0) > 0) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.3;
    for (let c = 0; c < Math.min(3, p.chainsLeft ?? 0); c++) {
      const orbA = elapsedTime * 10 + c * 2.1;
      ctx.beginPath();
      ctx.arc(Math.cos(orbA) * (p.radius + 5), Math.sin(orbA) * (p.radius + 5), 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderPlayerBuffOverlays(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  elapsedTime: number,
  bloodRageTimer: number,
  aegisWardTimer: number
): void {
  if (bloodRageTimer > 0) {
    ctx.save();
    ctx.translate(px, py);
    const pulse = 1 + Math.sin(elapsedTime * 8) * 0.08;
    const grad = ctx.createRadialGradient(0, -6, 6, 0, -6, 32 * pulse);
    grad.addColorStop(0, 'rgba(220, 38, 38, 0.28)');
    grad.addColorStop(0.7, 'rgba(153, 27, 27, 0.16)');
    grad.addColorStop(1, 'rgba(153, 27, 27, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -6, 32 * pulse, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const phase = (elapsedTime * 1.6 + i / 6) % 1;
      const ang = i * 1.05 + elapsedTime * 2.2;
      const bx = Math.cos(ang) * (13 + phase * 8);
      const by = 12 - phase * 38;
      ctx.fillStyle = `rgba(244, 63, 94, ${(1 - phase) * 0.9})`;
      ctx.beginPath();
      ctx.moveTo(bx, by - 3.5);
      ctx.quadraticCurveTo(bx + 2.5, by + 1, bx, by + 3);
      ctx.quadraticCurveTo(bx - 2.5, by + 1, bx, by - 3.5);
      ctx.fill();
    }
    ctx.restore();
  }

  if (aegisWardTimer > 0) {
    ctx.save();
    ctx.translate(px, py - 5);
    const rot = elapsedTime * 0.9;
    const hexR = 27;

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.fillStyle = 'rgba(200, 155, 60, 0.13)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI) / 3;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * (hexR * 0.86);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * hexR, Math.sin(a) * (hexR * 0.86), 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function renderSkillEffectInstance(
  ctx: CanvasRenderingContext2D,
  fx: SkillEffectInstance
): void {
  const t = Math.max(0, Math.min(1, fx.life / fx.maxLife));
  const progress = 1 - t;

  ctx.save();

  if (fx.kind === 'HEAVY_CONE') {
    const ang = fx.angle ?? 0;
    const r = fx.radius * (0.65 + progress * 0.35);
    ctx.translate(fx.x, fx.y);

    const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, r);
    grad.addColorStop(0, 'rgba(243, 237, 226, 0)');
    grad.addColorStop(0.7, rgba(fx.color, t * 0.38));
    grad.addColorStop(1, rgba('#FEF08A', t * 0.85));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, ang - 1.08, ang + 1.08);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba('#FFFBEB', t * 0.95);
    ctx.lineWidth = 5 * t + 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, ang - 1.02, ang + 1.02);
    ctx.stroke();

    for (let i = -3; i <= 3; i++) {
      const da = ang + i * 0.3;
      const dist = r * (0.7 + progress * 0.42);
      ctx.fillStyle = `rgba(214, 207, 196, ${t * 0.7})`;
      ctx.beginPath();
      ctx.arc(Math.cos(da) * dist, Math.sin(da) * dist, 3.8 * t + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'WHIRLWIND_RING') {
    const curR = fx.radius + ((fx.maxRadius ?? fx.radius) - fx.radius) * progress;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(progress * Math.PI * 2.4);

    for (let blade = 0; blade < 3; blade++) {
      const start = (blade * Math.PI * 2) / 3;
      ctx.strokeStyle = blade % 2 === 0 ? rgba('#EF4444', t * 0.95) : rgba('#FCA5A5', t * 0.85);
      ctx.lineWidth = 7 * t + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, curR, start, start + 1.45);
      ctx.stroke();

      ctx.strokeStyle = rgba('#991B1B', t * 0.65);
      ctx.lineWidth = 3.5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 0.74, start + 0.3, start + 1.65);
      ctx.stroke();
    }
  } else if (fx.kind === 'SUNDER_FISSURE') {
    const ang = fx.angle ?? 0;
    const len = fx.radius;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(ang);

    ctx.strokeStyle = rgba('#F97316', t * 0.95);
    ctx.shadowColor = '#EA580C';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 5 * t + 1.5;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(len * 0.3, -12);
    ctx.lineTo(len * 0.58, 10);
    ctx.lineTo(len * 0.85, -8);
    ctx.lineTo(len * 1.12, 0);
    ctx.stroke();

    ctx.strokeStyle = rgba('#FEF08A', t * 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (let i = 1; i <= 5; i++) {
      const rx = (len / 5.2) * i;
      const side = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 4);
      const pop = Math.min(1, progress * 3.2);
      const rockH = (12 + (i % 2) * 6) * pop * t;

      ctx.fillStyle = '#44403C';
      ctx.strokeStyle = rgba('#FB923C', t * 0.9);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx - 6, side + 4);
      ctx.lineTo(rx, side - rockH);
      ctx.lineTo(rx + 7, side + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (fx.kind === 'RAIN_FALL') {
    ctx.translate(fx.x, fx.y);

    ctx.strokeStyle = rgba('#EAB308', t * 0.85);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, fx.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 16; i++) {
      const s = (fx.seed ?? 1) + i * 19.7;
      const ox = Math.sin(s) * fx.radius * 0.82;
      const oy = Math.cos(s * 1.3) * fx.radius * 0.72;
      const dropPhase = Math.min(1, Math.max(0, progress * 1.6 - (i % 5) * 0.11));
      const skyY = oy - (1 - dropPhase) * 145;

      ctx.strokeStyle = rgba('#FEF08A', t * 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox - 5, skyY - 18);
      ctx.lineTo(ox, skyY);
      ctx.stroke();

      if (dropPhase >= 0.98) {
        ctx.strokeStyle = rgba('#C89B3C', t * 0.65);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (fx.kind === 'VENOM_SLASH') {
    const ang = fx.angle ?? 0;
    ctx.translate(fx.x, fx.y);
    ctx.strokeStyle = rgba('#22C55E', t * 0.9);
    ctx.lineWidth = 4 * t + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 34 + progress * 16, ang - 0.68, ang + 0.68);
    ctx.stroke();

    for (let i = -2; i <= 2; i++) {
      const a = ang + i * 0.25;
      const d = 28 + progress * 24;
      ctx.fillStyle = rgba('#4ADE80', t * 0.9);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2.8 * t + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'FROST_RING') {
    const curR = fx.radius + ((fx.maxRadius ?? fx.radius) - fx.radius) * progress;
    ctx.translate(fx.x, fx.y);

    const grad = ctx.createRadialGradient(0, 0, curR * 0.45, 0, 0, curR);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.8, rgba('#38BDF8', t * 0.28));
    grad.addColorStop(1, rgba('#E0F2FE', t * 0.88));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, curR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgba('#BAE6FD', t * 0.95);
    ctx.lineWidth = 3 * t + 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, curR, 0, Math.PI * 2);
    ctx.stroke();

    const spikes = 12;
    ctx.fillStyle = rgba('#E0F2FE', t * 0.92);
    ctx.strokeStyle = rgba('#38BDF8', t);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2;
      const inner = curR - 6;
      const outer = curR + 13 * t;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.08) * inner, Math.sin(a - 0.08) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.lineTo(Math.cos(a + 0.08) * inner, Math.sin(a + 0.08) * inner);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (fx.kind === 'ARC_BOLT' && fx.points && fx.points.length >= 2) {
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? rgba('#38BDF8', t * 0.65) : rgba('#FEF08A', t);
      ctx.lineWidth = pass === 0 ? 7 * t : 2.6 * t + 0.8;
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = pass === 0 ? 16 : 6;
      ctx.beginPath();
      ctx.moveTo(fx.points[0].x, fx.points[0].y);
      for (let i = 1; i < fx.points.length; i++) {
        const prev = fx.points[i - 1];
        const cur = fx.points[i];
        const segs = 4;
        for (let s = 1; s <= segs; s++) {
          const f = s / segs;
          const jitter = s === segs ? 0 : Math.sin(i * 17 + s * 31 + progress * 40) * 14;
          const nx = -(cur.y - prev.y);
          const ny = cur.x - prev.x;
          const nl = Math.hypot(nx, ny) || 1;
          ctx.lineTo(
            prev.x + (cur.x - prev.x) * f + (nx / nl) * jitter,
            prev.y + (cur.y - prev.y) * f + (ny / nl) * jitter
          );
        }
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    for (let i = 1; i < fx.points.length; i++) {
      const pt = fx.points[i];
      ctx.fillStyle = rgba('#FEF08A', t);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6 * t + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'GOLD_TRAIL' && fx.tx !== undefined && fx.ty !== undefined) {
    const cx = fx.x + (fx.tx - fx.x) * progress;
    const cy = fx.y + (fx.ty - fx.y) * progress - Math.sin(progress * Math.PI) * 18;
    const prevX = fx.x + (fx.tx - fx.x) * Math.max(0, progress - 0.22);
    const prevY =
      fx.y +
      (fx.ty - fx.y) * Math.max(0, progress - 0.22) -
      Math.sin(Math.max(0, progress - 0.22) * Math.PI) * 18;

    ctx.strokeStyle = rgba(fx.color, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.shadowColor = fx.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
