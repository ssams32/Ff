import {
  AccountCodex,
  DeathSummary,
  DerivedStats,
  EquipSlot,
  PlayerProfile,
} from './types';
import { ACTS, ELEMENT_LABELS, STAGE_LABELS } from './data/acts';
import { PASSIVE_NODES, PASSIVE_NODE_MAP } from './data/passiveTree';
import { RARITY_META, SLOT_LABELS } from './data/items';
import { SKILLS, SKILL_SLOT_ORDER, SUPPORT_RUNES, WEAPON_TYPE_LABELS } from './data/skills';

const EQUIP_ORDER: EquipSlot[] = ['weapon', 'helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'];

function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function drawGothicFrame(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string): void {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.3, 40, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#191322');
  bg.addColorStop(1, '#09080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical texture stripes
  ctx.strokeStyle = 'rgba(255,255,255,0.018)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Outer & inner hairline frames
  ctx.strokeStyle = '#382E45';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Corner ornaments
  const c = 18;
  const len = 18;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  const corners = [
    [c, c, 1, 1],
    [w - c, c, -1, 1],
    [c, h - c, 1, -1],
    [w - c, h - c, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * len, cy);
    ctx.stroke();
  }
}

export function exportBuildCardPng(
  profile: PlayerProfile,
  stats: DerivedStats,
  codex: AccountCodex
): void {
  const w = 960;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawGothicFrame(ctx, w, h, '#C89B3C');

  // Header
  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 12px "Pretendard", system-ui, sans-serif';
  ctx.fillText('ASHEN COVENANT · 성약의 기록서 (BUILD CARD)', 36, 48);

  ctx.fillStyle = '#F3EDE2';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText(`${profile.name}  Lv.${profile.level}`, 36, 82);

  ctx.fillStyle = '#A89F93';
  ctx.font = '500 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText(
    `${WEAPON_TYPE_LABELS[stats.weaponType]} · 최고 해금 액트 ${profile.progress.highestActUnlocked}/10 · 도감 유니크 ${codex.discoveredUniques.length}/10 · 보스 ${codex.defeatedBosses.length}/20 · 성유물함 ${codex.reliquaryClears}회`,
    36,
    105
  );

  // Estimated DPS box top-right
  ctx.fillStyle = '#15111C';
  ctx.fillRect(w - 220, 34, 184, 72);
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 1;
  ctx.strokeRect(w - 220, 34, 184, 72);
  ctx.fillStyle = '#9E9589';
  ctx.font = '500 11px "Pretendard", system-ui, sans-serif';
  ctx.fillText('추정 전투력 (EST. DPS)', w - 204, 56);
  ctx.fillStyle = '#FACC15';
  ctx.font = '700 26px monospace';
  ctx.fillText(stats.estimatedDps.toLocaleString(), w - 204, 90);

  // Horizontal divider
  ctx.strokeStyle = '#2E2836';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 122);
  ctx.lineTo(w - 36, 122);
  ctx.stroke();

  // ---- COLUMN 1: STATS & KEYSTONES (x=36..300) ----
  let y = 148;
  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText('핵심 능력치 및 방어', 36, y);
  y += 22;

  const statLines: [string, string, string][] = [
    ['기본 피해', `${stats.baseDamageMin} ~ ${stats.baseDamageMax}`, '#F3EDE2'],
    ['공격/시전 속도', `x${stats.attackSpeed.toFixed(2)}`, '#F3EDE2'],
    ['치명타 확률 / 배율', `${stats.critChance}% / ${Math.round(stats.critMulti * 100)}%`, '#FACC15'],
    ['최대 생명력', `${stats.maxHp} (흡혈 ${stats.leechPct}%)`, '#F87171'],
    ['최대 마나', stats.keystones.bloodMagic ? '피의 마법' : `${stats.maxMana}`, '#60A5FA'],
    ['방어도 / 회피율', `${stats.armor} / ${stats.evasion}%`, '#E6E0D4'],
    ['화염 / 냉기 저항', `${stats.fireRes}% / ${stats.coldRes}%`, '#EF6838'],
    ['번개 / 혼돈 저항', `${stats.lightningRes}% / ${stats.chaosRes}% (상한 ${stats.maxResCap}%)`, '#C084FC'],
  ];

  ctx.font = '500 12px "Pretendard", system-ui, sans-serif';
  for (const [label, val, col] of statLines) {
    ctx.fillStyle = '#9E9589';
    ctx.fillText(label, 36, y);
    ctx.fillStyle = col;
    ctx.textAlign = 'right';
    ctx.fillText(val, 300, y);
    ctx.textAlign = 'left';
    y += 23;
  }

  // Keystones
  y += 12;
  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText('활성 키스톤', 36, y);
  y += 20;
  const activeKeystones: string[] = [];
  if (stats.keystones.bloodMagic) activeKeystones.push('피의 마법 (Blood Magic)');
  if (stats.keystones.ironReflexes) activeKeystones.push('강철 반사 (Iron Reflexes)');
  if (stats.keystones.elementalOverload) activeKeystones.push('원소 과부하 (Elemental Overload)');
  if (stats.keystones.berserkerOath) activeKeystones.push('광전사의 서약 (Berserker Oath)');
  ctx.font = '500 12px "Pretendard", system-ui, sans-serif';
  if (activeKeystones.length === 0) {
    ctx.fillStyle = '#6E667A';
    ctx.fillText('해금된 키스톤 없음', 36, y);
  } else {
    for (const ks of activeKeystones) {
      ctx.fillStyle = '#FDBA74';
      ctx.fillText(`◆ ${ks}`, 36, y);
      y += 20;
    }
  }

  // ---- COLUMN 2: SKILLS & EQUIPMENT (x=332..656) ----
  let y2 = 148;
  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText('액티브 스킬 & 보조 각인', 332, y2);
  y2 += 22;

  for (const slot of SKILL_SLOT_ORDER) {
    const sk = SKILLS[profile.skillLoadout[slot]];
    const sup = (profile.skillSupports[slot] ?? [])
      .map((r) => SUPPORT_RUNES[r]?.shortTag ?? r)
      .join(' + ');
    ctx.fillStyle = '#8C8277';
    ctx.font = '600 11px monospace';
    ctx.fillText(`[${slot}]`, 332, y2);
    ctx.fillStyle = sk.color;
    ctx.font = '600 12px "Pretendard", system-ui, sans-serif';
    ctx.fillText(sk.name, 376, y2);
    if (sup) {
      ctx.fillStyle = '#A79EB5';
      ctx.font = '500 11px "Pretendard", system-ui, sans-serif';
      ctx.fillText(`(${sup})`, 484, y2);
    }
    y2 += 22;
  }

  y2 += 12;
  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText('장착 장비 (7부위)', 332, y2);
  y2 += 22;

  for (const slot of EQUIP_ORDER) {
    const item = profile.equipment[slot];
    ctx.fillStyle = '#8C8277';
    ctx.font = '500 11px "Pretendard", system-ui, sans-serif';
    ctx.fillText(SLOT_LABELS[slot], 332, y2);
    if (item) {
      ctx.fillStyle = RARITY_META[item.rarity].color;
      ctx.font = '600 12px "Pretendard", system-ui, sans-serif';
      const suffix = item.corrupted ? ' [타락]' : '';
      const txt = `${item.name}${suffix}`;
      ctx.fillText(txt.length > 22 ? `${txt.slice(0, 21)}…` : txt, 386, y2);
    } else {
      ctx.fillStyle = '#585064';
      ctx.font = '500 11px "Pretendard", system-ui, sans-serif';
      ctx.fillText('비어 있음', 386, y2);
    }
    y2 += 21;
  }

  // ---- COLUMN 3: MINI PASSIVE CONSTELLATION (x=684..924) ----
  const boxX = 684;
  const boxY = 148;
  const boxW = 240;
  const boxH = 266;
  ctx.fillStyle = '#0F0C14';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = '#2E2836';
  ctx.lineWidth = 1;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 12px "Pretendard", system-ui, sans-serif';
  ctx.fillText(`패시브 성좌 (${profile.unlockedNodes.length} / ${PASSIVE_NODES.length})`, boxX + 12, boxY + 22);

  const unlockedSet = new Set(profile.unlockedNodes);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of PASSIVE_NODES) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const mapPad = 24;
  const mapTop = boxY + 34;
  const mapW = boxW - mapPad * 2;
  const mapH = boxH - 48;
  const mapX = (nx: number) => boxX + mapPad + ((nx - minX) / spanX) * mapW;
  const mapY = (ny: number) => mapTop + ((ny - minY) / spanY) * mapH;

  // Draw edges
  const drawnEdges = new Set<string>();
  for (const n of PASSIVE_NODES) {
    for (const nbId of n.neighbors) {
      const key = n.id < nbId ? `${n.id}-${nbId}` : `${nbId}-${n.id}`;
      if (drawnEdges.has(key)) continue;
      drawnEdges.add(key);
      const nb = PASSIVE_NODE_MAP[nbId];
      if (!nb) continue;
      const bothLit = unlockedSet.has(n.id) && unlockedSet.has(nb.id);
      ctx.strokeStyle = bothLit ? '#C89B3C' : '#262030';
      ctx.lineWidth = bothLit ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(mapX(n.x), mapY(n.y));
      ctx.lineTo(mapX(nb.x), mapY(nb.y));
      ctx.stroke();
    }
  }

  // Draw nodes
  for (const n of PASSIVE_NODES) {
    const lit = unlockedSet.has(n.id);
    const px = mapX(n.x);
    const py = mapY(n.y);
    const r = n.kind === 'KEYSTONE' ? 5 : n.kind === 'NOTABLE' ? 3.8 : n.kind === 'START' ? 4.5 : 2.3;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = lit
      ? n.kind === 'KEYSTONE'
        ? '#F97316'
        : '#FACC15'
      : '#342C42';
    ctx.fill();
  }

  // Record footer under constellation
  ctx.fillStyle = '#9E9589';
  ctx.font = '500 11px monospace';
  ctx.fillText(`총 처치 ${profile.totalKills.toLocaleString()} · 보스 ${profile.bossesSlain}`, boxX, boxY + boxH + 24);
  ctx.fillText(`챔피언 ${profile.championsSlain} · 사망 ${profile.totalDeaths}`, boxX, boxY + boxH + 42);
  ctx.fillStyle = '#6E667A';
  ctx.fillText('ASHEN COVENANT ARPG', boxX, h - 32);

  triggerCanvasDownload(canvas, `ashen_covenant_build_lv${profile.level}.png`);
}

export function encodeBuildCode(profile: PlayerProfile, stats: DerivedStats): string {
  const skillSummary = SKILL_SLOT_ORDER.map((slot) => {
    const sk = SKILLS[profile.skillLoadout[slot]];
    const runes = (profile.skillSupports[slot] ?? [])
      .map((r) => SUPPORT_RUNES[r]?.shortTag ?? r)
      .join(',');
    return `${slot}:${sk.name}${runes ? `(${runes})` : ''}`;
  }).join(' / ');

  const keystones: string[] = [];
  if (stats.keystones.bloodMagic) keystones.push('피의마법');
  if (stats.keystones.ironReflexes) keystones.push('강철반사');
  if (stats.keystones.elementalOverload) keystones.push('원소과부하');
  if (stats.keystones.berserkerOath) keystones.push('광전사서약');

  const compactPayload = btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify({
          lv: profile.level,
          w: stats.weaponType,
          sk: profile.skillLoadout,
          sup: profile.skillSupports,
          n: profile.unlockedNodes,
        })
      )
    )
  ).slice(0, 44);

  return `[잿빛 성약 빌드] Lv.${profile.level} ${WEAPON_TYPE_LABELS[stats.weaponType]} | DPS ${stats.estimatedDps.toLocaleString()} | HP ${stats.maxHp} | 저항 ${stats.fireRes}/${stats.coldRes}/${stats.lightningRes}/${stats.chaosRes}% | 키스톤: ${
    keystones.length > 0 ? keystones.join(', ') : '없음'
  } | ${skillSummary} | #AC1-${compactPayload}`;
}

export function exportTombstonePng(
  summary: DeathSummary,
  profile: PlayerProfile,
  stats: DerivedStats
): void {
  const w = 840;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawGothicFrame(ctx, w, h, '#991B1B');

  // Subtle crimson vignette top
  const vig = ctx.createRadialGradient(w * 0.5, 90, 20, w * 0.5, 160, 420);
  vig.addColorStop(0, 'rgba(185, 28, 28, 0.24)');
  vig.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vig;
  ctx.fillRect(20, 20, w - 40, h - 40);

  const act = ACTS.find((a) => a.id === summary.actId);
  const elem = ELEMENT_LABELS[summary.damageElement];

  ctx.textAlign = 'center';
  ctx.fillStyle = '#DC2626';
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText('ASHEN COVENANT · 처형 묘비 기록 (EXECUTION TOMBSTONE)', w / 2, 62);

  ctx.fillStyle = '#F3EDE2';
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('추방자가 심연에 쓰러지다', w / 2, 114);

  ctx.fillStyle = '#A89F93';
  ctx.font = '500 14px "Pretendard", system-ui, sans-serif';
  const locText = summary.waystoneName
    ? `잿빛 성유물함 · ${summary.waystoneName}`
    : `Act ${summary.actId} ${act?.name ?? ''} · ${STAGE_LABELS[summary.stage]}`;
  ctx.fillText(`${profile.name} (Lv.${profile.level}) · ${locText}`, w / 2, 146);

  // Killer Banner Box
  ctx.fillStyle = '#180E14';
  ctx.fillRect(110, 174, w - 220, 108);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(110, 174, w - 220, 108);

  ctx.fillStyle = '#9E9589';
  ctx.font = '500 12px "Pretendard", system-ui, sans-serif';
  ctx.fillText('치명타 처형자', w / 2, 204);

  ctx.fillStyle = '#FCA5A5';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(summary.killerName, w / 2, 240);

  ctx.fillStyle = elem.color;
  ctx.font = '600 13px "Pretendard", system-ui, sans-serif';
  ctx.fillText(
    `치명 속성: ${elem.name} 피해  ·  경험치 손실: -${summary.xpLost.toLocaleString()} XP (-${summary.xpLostPct}%)`,
    w / 2,
    268
  );

  // Final Resistances & Build Snapshot at Death
  ctx.fillStyle = '#C2B9AC';
  ctx.font = '600 13px monospace';
  ctx.fillText(
    `사망 시 스탯: HP ${stats.maxHp}  |  DPS ${stats.estimatedDps.toLocaleString()}  |  방어도 ${stats.armor}  |  누적 사망 ${profile.totalDeaths}회`,
    w / 2,
    330
  );

  ctx.fillStyle = '#9E9589';
  ctx.font = '600 13px monospace';
  ctx.fillText(
    `화염 ${stats.fireRes}%   ·   냉기 ${stats.coldRes}%   ·   번개 ${stats.lightningRes}%   ·   혼돈 ${stats.chaosRes}%`,
    w / 2,
    362
  );

  ctx.fillStyle = '#7C7287';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('“재로 돌아간 자만이 더 단단한 성약을 품고 다시 일어난다.”', w / 2, 422);

  ctx.textAlign = 'left';
  triggerCanvasDownload(canvas, `ashen_covenant_tombstone_lv${profile.level}.png`);
}
