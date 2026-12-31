export interface WorldPoint {
  x: number;
  y: number;
}

export interface CameraTransform {
  camX: number;
  camY: number;
  zoom: number;
  viewW: number;
  viewH: number;
  shakeX: number;
  shakeY: number;
}

export const ARCHIVIST_VISUAL_HEIGHT_WORLD = 64;
export const MIN_PLAYER_SCREEN_HEIGHT_PX = 72;

export function computeCameraZoom(viewW: number, viewH: number): number {
  const shortSide = Math.min(viewW, viewH);
  const isMobilePortrait = viewW < 768;
  const targetZoom = isMobilePortrait
    ? Math.max(1.24, Math.min(1.38, viewW / 300))
    : Math.max(1.35, Math.min(1.54, shortSide / 580));
  const minZoomForPlayerHeight = (MIN_PLAYER_SCREEN_HEIGHT_PX + 2) / ARCHIVIST_VISUAL_HEIGHT_WORLD;
  return Number(Math.max(minZoomForPlayerHeight, targetZoom).toFixed(3));
}

export function computeBossEncounterSpawn(
  worldW: number,
  worldH: number
): { player: WorldPoint; boss: WorldPoint } {
  return {
    player: { x: worldW * 0.5, y: worldH * 0.57 },
    boss: { x: worldW * 0.5, y: worldH * 0.42 },
  };
}

export function computeCameraTarget(params: {
  playerX: number;
  playerY: number;
  bossPos: WorldPoint | null;
  viewW: number;
  viewH: number;
  zoom: number;
}): WorldPoint {
  const { playerX, playerY, bossPos, viewW, viewH, zoom } = params;
  const isMobile = viewW < 768;
  const hudVerticalBiasWorld = isMobile ? 26 / zoom : 14 / zoom;

  if (!bossPos) {
    return {
      x: playerX,
      y: playerY + hudVerticalBiasWorld,
    };
  }

  const dx = bossPos.x - playerX;
  const dy = bossPos.y - playerY;
  const dist = Math.hypot(dx, dy);
  if (dist > 640) {
    return {
      x: playerX,
      y: playerY + hudVerticalBiasWorld,
    };
  }

  const blend = 0.34;
  const maxOffsetX = (viewW / zoom) * 0.24;
  const maxOffsetY = (viewH / zoom) * 0.22;
  const shiftX = Math.max(-maxOffsetX, Math.min(maxOffsetX, dx * blend));
  const shiftY = Math.max(-maxOffsetY, Math.min(maxOffsetY, dy * blend));

  return {
    x: playerX + shiftX,
    y: playerY + shiftY + hudVerticalBiasWorld,
  };
}

export function worldToScreenPoint(
  wx: number,
  wy: number,
  cam: CameraTransform
): WorldPoint {
  return {
    x: (wx - cam.camX) * cam.zoom + cam.viewW * 0.5 + cam.shakeX,
    y: (wy - cam.camY) * cam.zoom + cam.viewH * 0.5 + cam.shakeY,
  };
}

export function screenToWorldPoint(
  sx: number,
  sy: number,
  cam: CameraTransform
): WorldPoint {
  return {
    x: cam.camX + (sx - cam.viewW * 0.5 - cam.shakeX) / cam.zoom,
    y: cam.camY + (sy - cam.viewH * 0.5 - cam.shakeY) / cam.zoom,
  };
}
