import { EditableTextOverlay, TemplateSlotState } from '../types/project';
import { sortOverlaysByZIndex } from './textLayerLayout';

export interface TimelineSegment {
  slotState: TemplateSlotState;
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
}

export interface ActiveTimelineState {
  segment: TimelineSegment;
  segmentIndex: number;
  localTimeSec: number;
  localProgress: number;
}

export interface ActiveTextOverlayState {
  overlay: EditableTextOverlay;
  localProgress: number;
}

export const AUDIO_FADE_IN_WINDOW_SEC = 1.0;
export const AUDIO_FADE_OUT_WINDOW_SEC = 1.5;

export function buildTimelineSegments(
  slots: ReadonlyArray<TemplateSlotState>,
): { segments: TimelineSegment[]; totalDurationSec: number } {
  let cursor = 0;
  const segments: TimelineSegment[] = slots.map((slotState, index) => {
    const durationSec = Math.max(0.2, slotState.slot.durationSec);
    const startSec = cursor;
    const endSec = Number((cursor + durationSec).toFixed(3));
    cursor = endSec;
    return {
      slotState,
      index,
      startSec,
      endSec,
      durationSec,
    };
  });

  return {
    segments,
    totalDurationSec: Number(cursor.toFixed(3)),
  };
}

export function getActiveSegmentAtTime(
  segments: ReadonlyArray<TimelineSegment>,
  currentTimeSec: number,
): ActiveTimelineState | null {
  if (segments.length === 0) {
    return null;
  }

  const clamped = Math.max(0, currentTimeSec);

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;
    if (clamped < seg.endSec || isLast) {
      const localTimeSec = Math.min(
        seg.durationSec,
        Math.max(0, clamped - seg.startSec),
      );
      const localProgress =
        seg.durationSec > 0 ? Math.min(1, localTimeSec / seg.durationSec) : 1;

      return {
        segment: seg,
        segmentIndex: i,
        localTimeSec,
        localProgress,
      };
    }
  }

  return null;
}

export function getActiveTextOverlaysAtTime(
  overlays: ReadonlyArray<EditableTextOverlay>,
  currentTimeSec: number,
): ActiveTextOverlayState[] {
  const results: ActiveTextOverlayState[] = [];
  const ordered = sortOverlaysByZIndex(overlays);

  for (const overlay of ordered) {
    if (
      overlay.visible !== false &&
      overlay.text.trim().length > 0 &&
      currentTimeSec >= overlay.startTimeSec &&
      currentTimeSec <= overlay.endTimeSec
    ) {
      const span = Math.max(0.1, overlay.endTimeSec - overlay.startTimeSec);
      const localProgress = Math.min(
        1,
        Math.max(0, (currentTimeSec - overlay.startTimeSec) / span),
      );
      results.push({ overlay, localProgress });
    }
  }

  return results;
}

export function computeEffectiveAudioVolume(
  baseVolume: number,
  fadeOut: boolean,
  currentTimeSec: number,
  totalDurationSec: number,
  fadeIn: boolean = false,
): number {
  const clampedBase = Math.min(1, Math.max(0, baseVolume));
  if (totalDurationSec <= 0) {
    return clampedBase;
  }

  let gain = 1;

  if (fadeIn) {
    const fadeInRatio = Math.min(
      1,
      Math.max(0, currentTimeSec / AUDIO_FADE_IN_WINDOW_SEC),
    );
    gain *= fadeInRatio;
  }

  if (fadeOut) {
    const remaining = Math.max(0, totalDurationSec - currentTimeSec);
    if (remaining < AUDIO_FADE_OUT_WINDOW_SEC) {
      const fadeOutRatio = Math.max(0, remaining / AUDIO_FADE_OUT_WINDOW_SEC);
      gain *= fadeOutRatio;
    }
  }

  return Number((clampedBase * gain).toFixed(3));
}

export function formatPlaybackTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
