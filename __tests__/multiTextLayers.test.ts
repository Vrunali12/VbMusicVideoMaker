import { SAMPLE_TEMPLATES } from '../src/data/templates';
import { buildExportConfig } from '../src/services/videoExporter';
import { createProjectFromTemplate } from '../src/utils/projectValidation';
import {
  computeDragNormalizedPosition,
  computePinchFontSize,
  computeTouchDistance,
  createNewTextOverlay,
  duplicateTextOverlay,
  getScaledFontSize,
  MAX_TEXT_FONT_SIZE,
  MIN_TEXT_FONT_SIZE,
  normalizedToMedia3Ndc,
  updateOverlayTiming,
} from '../src/utils/textLayerLayout';
import { getActiveTextOverlaysAtTime } from '../src/utils/timelineEngine';

describe('InShot-style Multi-Layer Text System', () => {
  it('supports adding, duplicating, and independently editing 3+ text layers', () => {
    const template = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_romantic_story')!;
    const base = createProjectFromTemplate(template);

    const added = createNewTextOverlay(base.textOverlays, 16.5, 2.0);
    const copied = duplicateTextOverlay(added, [...base.textOverlays, added]);
    const layers = [...base.textOverlays, added, copied];

    expect(layers.length).toBeGreaterThanOrEqual(4);
    expect(new Set(layers.map(l => l.id)).size).toBe(layers.length);
    expect(copied.zIndex).toBeGreaterThan(added.zIndex);

    // Edit added layer fontSize & color without changing sibling layers
    const edited = layers.map(layer =>
      layer.id === added.id ? { ...layer, text: 'Custom Headline', fontSize: 34 } : layer,
    );
    expect(edited.find(l => l.id === copied.id)?.fontSize).toBe(added.fontSize);
    expect(edited.find(l => l.id === added.id)?.fontSize).toBe(34);
  });

  it('computes clamped normalized coordinates from drag deltas on 9:16 and 16:9', () => {
    // Center drag right & down on 9:16 canvas (200 x 355)
    const moved = computeDragNormalizedPosition(0.5, 0.5, 50, -71, 200, 355, 60, 24);
    expect(moved.x).toBeCloseTo(0.75, 2);
    expect(moved.y).toBeCloseTo(0.3, 2);

    // Clamps inside visible canvas bounds when dragged excessively
    const clampedTopLeft = computeDragNormalizedPosition(0.5, 0.5, -500, -500, 320, 180, 64, 28);
    expect(clampedTopLeft.x).toBeGreaterThan(0.05);
    expect(clampedTopLeft.y).toBeGreaterThan(0.05);
    expect(clampedTopLeft.x).toBeLessThan(0.3);
    expect(clampedTopLeft.y).toBeLessThan(0.3);
  });

  it('computes pinch gesture font resizing smoothly with min/max bounds', () => {
    const startDist = computeTouchDistance([
      { pageX: 100, pageY: 200 },
      { pageX: 200, pageY: 200 },
    ]);
    expect(startDist).toBe(100);

    expect(computePinchFontSize(20, startDist, 150)).toBe(30);
    expect(computePinchFontSize(20, startDist, 500)).toBe(MAX_TEXT_FONT_SIZE);
    expect(computePinchFontSize(20, startDist, 20)).toBe(MIN_TEXT_FONT_SIZE);
  });

  it('keeps normalized-to-Media3 NDC coordinates and scaled font sizes consistent between 720p and 1080p', () => {
    expect(normalizedToMedia3Ndc(0.5, 0.5)).toEqual({
      bgAnchorX: 0,
      bgAnchorY: 0,
    });
    expect(normalizedToMedia3Ndc(0.25, 0.25)).toEqual({
      bgAnchorX: -0.5,
      bgAnchorY: 0.5,
    });
    expect(normalizedToMedia3Ndc(0.9, 0.85)).toEqual({
      bgAnchorX: 0.8,
      bgAnchorY: -0.7,
    });

    // Proportional fraction of frame short-side remains identical across preview, 720p, and 1080p
    const previewRatio = getScaledFontSize(22, 180, 320) / 180;
    const hdRatio = getScaledFontSize(22, 720, 1280) / 720;
    const fhdRatio = getScaledFontSize(22, 1080, 1920) / 1080;
    const landscapeRatio = getScaledFontSize(22, 1920, 1080) / 1080;

    expect(previewRatio).toBeCloseTo(hdRatio, 4);
    expect(hdRatio).toBeCloseTo(fhdRatio, 4);
    expect(fhdRatio).toBeCloseTo(landscapeRatio, 4);
  });

  it('enforces individual timing bounds, timeline filtering, and multi-layer export payload order', () => {
    const template = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const base = createProjectFromTemplate(template);

    const customLayer = createNewTextOverlay(base.textOverlays, 10.7, 3.0);
    const updatedTiming = updateOverlayTiming(
      customLayer,
      { startTimeSec: 3.5, endTimeSec: 8.2 },
      10.7,
    );
    const hiddenLayer = {
      ...createNewTextOverlay([...base.textOverlays, customLayer], 10.7, 0),
      text: 'Hidden Layer',
      visible: false,
    };

    const timedCustom = {
      ...customLayer,
      ...updatedTiming,
      text: 'Custom Middle',
      x: 0.28,
      y: 0.36,
      fontSize: 30,
      backgroundColor: 'rgba(12, 14, 24, 0.72)',
    };

    const overlays = [...base.textOverlays, hiddenLayer, timedCustom];

    // At t = 5.0s, timedCustom is visible, hiddenLayer is excluded
    const activeAt5 = getActiveTextOverlaysAtTime(overlays, 5.0);
    expect(activeAt5.map(a => a.overlay.id)).toContain(timedCustom.id);
    expect(activeAt5.map(a => a.overlay.id)).not.toContain(hiddenLayer.id);

    // Export config includes all visible layers sorted by zIndex and drops hiddenLayer
    const filledSlots = base.slots.map((item, idx) => ({
      ...item,
      media: {
        id: `m_${idx}`,
        uri: `file:///tmp/slot_${idx}.${item.slot.acceptedType === 'video' ? 'mp4' : 'jpg'}`,
        fileName: `slot_${idx}`,
        kind: (item.slot.acceptedType === 'video' ? 'video' : 'photo') as
          | 'video'
          | 'photo',
      },
    }));

    const exportConfig = buildExportConfig(
      { ...base, slots: filledSlots, textOverlays: overlays },
      '1080p',
    );
    const exportedIds = exportConfig.textOverlays.map(o => o.id);
    expect(exportedIds).not.toContain(hiddenLayer.id);
    expect(exportedIds[exportedIds.length - 1]).toBe(timedCustom.id);

    const exportedCustom = exportConfig.textOverlays.find(
      o => o.id === timedCustom.id,
    )!;
    expect(exportedCustom.x).toBeCloseTo(0.28, 3);
    expect(exportedCustom.y).toBeCloseTo(0.36, 3);
    expect(exportedCustom.fontSize).toBe(30);
    expect(exportedCustom.backgroundColor).toBe('rgba(12, 14, 24, 0.72)');
  });
});
