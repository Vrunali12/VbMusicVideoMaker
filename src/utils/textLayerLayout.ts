import { EditableTextOverlay, TextAlignment } from '../types/project';
import { TextOverlayStyle, TextPosition } from '../types/template';

export const MIN_TEXT_FONT_SIZE = 12;
export const MAX_TEXT_FONT_SIZE = 44;
export const MAX_TEXT_LAYERS = 12;
export const REFERENCE_CANVAS_SHORT_SIDE = 320;
export const MIN_TEXT_DURATION_SEC = 0.4;

export interface TouchPoint {
  pageX: number;
  pageY: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

export function positionPresetToNormalizedY(position: TextPosition): number {
  switch (position) {
    case 'top':
      return 0.16;
    case 'center':
      return 0.5;
    case 'bottom':
    default:
      return 0.82;
  }
}

export function normalizedToPositionPreset(y: number): TextPosition {
  if (y < 0.34) {
    return 'top';
  }
  if (y > 0.66) {
    return 'bottom';
  }
  return 'center';
}

/**
 * Scales logical fontSize consistently across preview canvases (9:16, 16:9, 1:1)
 * and 720p/1080p MP4 renders using the shorter canvas dimension.
 */
export function getScaledFontSize(
  fontSize: number,
  canvasWidth: number,
  canvasHeight: number,
): number {
  const shortSide = Math.max(1, Math.min(canvasWidth, canvasHeight));
  const scale = shortSide / REFERENCE_CANVAS_SHORT_SIDE;
  return Math.max(8, fontSize * scale);
}

/**
 * Clamps normalized center coordinates (x, y) so the overlay box remains
 * cleanly inside visible video canvas boundaries.
 */
export function clampNormalizedPosition(
  x: number,
  y: number,
  boxWidth = 0,
  boxHeight = 0,
  canvasWidth = 0,
  canvasHeight = 0,
): { x: number; y: number } {
  const minPad = 0.05;
  const halfFracX =
    canvasWidth > 0 && boxWidth > 0
      ? Math.min(0.42, boxWidth / (2 * canvasWidth) + 0.02)
      : minPad;
  const halfFracY =
    canvasHeight > 0 && boxHeight > 0
      ? Math.min(0.42, boxHeight / (2 * canvasHeight) + 0.02)
      : minPad;

  const minX = Math.max(minPad, halfFracX);
  const maxX = Math.min(1 - minPad, 1 - halfFracX);
  const minY = Math.max(minPad, halfFracY);
  const maxY = Math.min(1 - minPad, 1 - halfFracY);

  return {
    x: Number(clampNumber(x, Math.min(minX, 0.5), Math.max(maxX, 0.5)).toFixed(4)),
    y: Number(clampNumber(y, Math.min(minY, 0.5), Math.max(maxY, 0.5)).toFixed(4)),
  };
}

export function computeDragNormalizedPosition(
  startX: number,
  startY: number,
  dxPx: number,
  dyPx: number,
  canvasWidth: number,
  canvasHeight: number,
  boxWidth = 0,
  boxHeight = 0,
): { x: number; y: number } {
  if (canvasWidth <= 0 || canvasHeight <= 0) {
    return clampNormalizedPosition(startX, startY);
  }
  const rawX = startX + dxPx / canvasWidth;
  const rawY = startY + dyPx / canvasHeight;
  return clampNormalizedPosition(
    rawX,
    rawY,
    boxWidth,
    boxHeight,
    canvasWidth,
    canvasHeight,
  );
}

export function computeTouchDistance(touches: ReadonlyArray<TouchPoint>): number {
  if (touches.length < 2) {
    return 0;
  }
  const dx = touches[1].pageX - touches[0].pageX;
  const dy = touches[1].pageY - touches[0].pageY;
  return Math.hypot(dx, dy);
}

export function computePinchFontSize(
  startFontSize: number,
  startDistance: number,
  currentDistance: number,
): number {
  if (startDistance <= 4 || currentDistance <= 0) {
    return clampNumber(startFontSize, MIN_TEXT_FONT_SIZE, MAX_TEXT_FONT_SIZE);
  }
  const scaled = startFontSize * (currentDistance / startDistance);
  return Number(
    clampNumber(Math.round(scaled * 2) / 2, MIN_TEXT_FONT_SIZE, MAX_TEXT_FONT_SIZE).toFixed(1),
  );
}

/**
 * Converts normalized (x, y) (origin top-left, 0..1) into Media3 StaticOverlaySettings
 * backgroundFrameAnchor coordinates (GL NDC: x in [-1, 1], y in [-1, 1] bottom-to-top).
 */
export function normalizedToMedia3Ndc(
  x: number,
  y: number,
): { bgAnchorX: number; bgAnchorY: number } {
  const clampedX = clampNumber(x, 0, 1);
  const clampedY = clampNumber(y, 0, 1);
  return {
    bgAnchorX: Number((clampedX * 2 - 1).toFixed(4)),
    bgAnchorY: Number((1 - clampedY * 2).toFixed(4)),
  };
}

export function sortOverlaysByZIndex(
  overlays: ReadonlyArray<EditableTextOverlay>,
): EditableTextOverlay[] {
  return [...overlays].sort((a, b) => a.zIndex - b.zIndex);
}

export function createNewTextOverlay(
  existing: ReadonlyArray<EditableTextOverlay>,
  totalDurationSec: number,
  currentTimeHintSec = 0,
): EditableTextOverlay {
  const maxZ = existing.reduce((acc, item) => Math.max(acc, item.zIndex), -1);
  const safeTotal = Math.max(MIN_TEXT_DURATION_SEC, totalDurationSec);
  const startTimeSec = Number(
    clampNumber(
      currentTimeHintSec,
      0,
      Math.max(0, safeTotal - MIN_TEXT_DURATION_SEC),
    ).toFixed(1),
  );
  const defaultSpan = Math.min(4, safeTotal - startTimeSec);
  const endTimeSec = Number(
    clampNumber(
      startTimeSec + Math.max(MIN_TEXT_DURATION_SEC, defaultSpan),
      startTimeSec + MIN_TEXT_DURATION_SEC,
      safeTotal,
    ).toFixed(1),
  );

  const offsetStep = existing.length % 4;
  const baseY = clampNumber(0.5 + (offsetStep - 1) * 0.08, 0.2, 0.8);

  const defaultStyle: TextOverlayStyle = 'boldReel';
  const defaultAlignment: TextAlignment = 'center';

  return {
    id: `txt_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    defaultText: 'Tap to Edit',
    text: 'Tap to Edit',
    style: defaultStyle,
    animation: 'fadeUp',
    position: normalizedToPositionPreset(baseY),
    x: 0.5,
    y: Number(baseY.toFixed(4)),
    fontSize: 22,
    alignment: defaultAlignment,
    color: '#FFFFFF',
    backgroundColor: null,
    startTimeSec,
    endTimeSec,
    visible: true,
    zIndex: maxZ + 1,
  };
}

export function duplicateTextOverlay(
  source: EditableTextOverlay,
  existing: ReadonlyArray<EditableTextOverlay>,
): EditableTextOverlay {
  const maxZ = existing.reduce((acc, item) => Math.max(acc, item.zIndex), -1);
  const shifted = clampNormalizedPosition(source.x + 0.05, source.y + 0.06);
  return {
    ...source,
    id: `txt_copy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    x: shifted.x,
    y: shifted.y,
    position: normalizedToPositionPreset(shifted.y),
    zIndex: maxZ + 1,
  };
}

export function updateOverlayTiming(
  overlay: EditableTextOverlay,
  patch: {
    startTimeSec?: number;
    endTimeSec?: number;
    durationSec?: number;
  },
  totalDurationSec: number,
): Pick<EditableTextOverlay, 'startTimeSec' | 'endTimeSec'> {
  const safeTotal = Math.max(MIN_TEXT_DURATION_SEC, Number(totalDurationSec.toFixed(1)));
  let nextStart = overlay.startTimeSec;
  let nextEnd = overlay.endTimeSec;

  if (typeof patch.startTimeSec === 'number') {
    nextStart = clampNumber(
      patch.startTimeSec,
      0,
      Math.max(0, safeTotal - MIN_TEXT_DURATION_SEC),
    );
    if (nextEnd - nextStart < MIN_TEXT_DURATION_SEC) {
      nextEnd = clampNumber(
        nextStart + MIN_TEXT_DURATION_SEC,
        MIN_TEXT_DURATION_SEC,
        safeTotal,
      );
    }
  } else if (typeof patch.endTimeSec === 'number') {
    nextEnd = clampNumber(
      patch.endTimeSec,
      Math.min(safeTotal, nextStart + MIN_TEXT_DURATION_SEC),
      safeTotal,
    );
  } else if (typeof patch.durationSec === 'number') {
    const desiredSpan = Math.max(MIN_TEXT_DURATION_SEC, patch.durationSec);
    nextEnd = clampNumber(
      nextStart + desiredSpan,
      nextStart + MIN_TEXT_DURATION_SEC,
      safeTotal,
    );
    if (nextEnd - nextStart < desiredSpan && nextStart > 0) {
      nextStart = clampNumber(nextEnd - desiredSpan, 0, safeTotal - MIN_TEXT_DURATION_SEC);
    }
  }

  return {
    startTimeSec: Number(nextStart.toFixed(1)),
    endTimeSec: Number(nextEnd.toFixed(1)),
  };
}
