import React, { useCallback, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../../theme/colors';
import { EditableTextOverlay } from '../../types/project';
import {
  clampNormalizedPosition,
  clampNumber,
  computeDragNormalizedPosition,
  computePinchFontSize,
  computeTouchDistance,
  getScaledFontSize,
  MAX_TEXT_FONT_SIZE,
  MIN_TEXT_FONT_SIZE,
  normalizedToPositionPreset,
  sortOverlaysByZIndex,
} from '../../utils/textLayerLayout';
import {
  getOverlayFontStyle,
  getTextEntranceStyle,
} from '../preview/previewVisuals';

interface InteractiveTextLayerCanvasProps {
  overlays: ReadonlyArray<EditableTextOverlay>;
  selectedOverlayId?: string | null;
  interactive: boolean;
  /** Optional playback localProgress per overlay id during full preview. */
  overlayProgressMap?: Record<string, number>;
  onSelectOverlay?: (id: string) => void;
  onUpdateOverlay?: (
    id: string,
    patch: Partial<EditableTextOverlay>,
  ) => void;
  onDeleteOverlay?: (id: string) => void;
  onDuplicateOverlay?: (id: string) => void;
}

interface LayerGestureState {
  layerId: string;
  mode: 'drag' | 'pinch' | 'handleResize';
  startX: number;
  startY: number;
  startPageX: number;
  startPageY: number;
  startDistance: number;
  startFontSize: number;
}

function CloseHandleIcon() {
  return (
    <View style={styles.iconBox}>
      <View style={[styles.closeBar, styles.closeBarA]} />
      <View style={[styles.closeBar, styles.closeBarB]} />
    </View>
  );
}

function CopyHandleIcon() {
  return (
    <View style={styles.iconBox}>
      <View style={styles.copyBackRect} />
      <View style={styles.copyFrontRect} />
    </View>
  );
}

function ResizeHandleIcon() {
  return (
    <View style={styles.iconBox}>
      <View style={styles.resizeDiagonalWrap}>
        <View style={styles.resizeShaft} />
        <View style={styles.resizeHeadTopLeft} />
        <View style={styles.resizeHeadBottomRight} />
      </View>
    </View>
  );
}

function resolvePillBackground(overlay: EditableTextOverlay): string | undefined {
  if (overlay.backgroundColor === 'none') {
    return undefined;
  }
  if (overlay.backgroundColor) {
    return overlay.backgroundColor;
  }
  if (overlay.style === 'minimalTag') {
    return 'rgba(12, 14, 24, 0.72)';
  }
  if (overlay.style === 'festivePop') {
    return 'rgba(255, 45, 133, 0.74)';
  }
  return undefined;
}

export function InteractiveTextLayerCanvas({
  overlays,
  selectedOverlayId,
  interactive,
  overlayProgressMap,
  onSelectOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
  onDuplicateOverlay,
}: InteractiveTextLayerCanvasProps) {
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [boxSizes, setBoxSizes] = useState<
    Record<string, { width: number; height: number }>
  >({});

  const gestureRef = useRef<LayerGestureState | null>(null);
  const canvasPinchRef = useRef<{
    layerId: string;
    startDistance: number;
    startFontSize: number;
  } | null>(null);

  const handleCanvasLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setCanvasSize(prev =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height },
      );
    }
  }, []);

  const orderedVisibleLayers = sortOverlaysByZIndex(overlays).filter(
    item => item.visible !== false && item.text.trim().length > 0,
  );

  const selectedLayer = orderedVisibleLayers.find(
    item => item.id === selectedOverlayId,
  );

  const handleLayerGrant = useCallback(
    (overlay: EditableTextOverlay, event: GestureResponderEvent) => {
      if (!interactive) {
        return;
      }
      onSelectOverlay?.(overlay.id);
      const touches = event.nativeEvent.touches;
      if (touches.length >= 2) {
        gestureRef.current = {
          layerId: overlay.id,
          mode: 'pinch',
          startX: overlay.x,
          startY: overlay.y,
          startPageX: touches[0].pageX,
          startPageY: touches[0].pageY,
          startDistance: computeTouchDistance(touches),
          startFontSize: overlay.fontSize,
        };
      } else {
        const primary = touches[0] ?? event.nativeEvent;
        gestureRef.current = {
          layerId: overlay.id,
          mode: 'drag',
          startX: overlay.x,
          startY: overlay.y,
          startPageX: primary.pageX,
          startPageY: primary.pageY,
          startDistance: 0,
          startFontSize: overlay.fontSize,
        };
      }
    },
    [interactive, onSelectOverlay],
  );

  const handleLayerMove = useCallback(
    (overlay: EditableTextOverlay, event: GestureResponderEvent) => {
      if (!interactive || !onUpdateOverlay) {
        return;
      }
      const touches = event.nativeEvent.touches;
      const active = gestureRef.current;

      if (touches.length >= 2) {
        const dist = computeTouchDistance(touches);
        if (!active || active.mode !== 'pinch' || active.layerId !== overlay.id) {
          gestureRef.current = {
            layerId: overlay.id,
            mode: 'pinch',
            startX: overlay.x,
            startY: overlay.y,
            startPageX: touches[0].pageX,
            startPageY: touches[0].pageY,
            startDistance: dist,
            startFontSize: overlay.fontSize,
          };
          return;
        }
        const nextSize = computePinchFontSize(
          active.startFontSize,
          active.startDistance,
          dist,
        );
        onUpdateOverlay(overlay.id, { fontSize: nextSize });
        return;
      }

      if (!active || active.layerId !== overlay.id || active.mode !== 'drag') {
        return;
      }

      const touch = touches[0] ?? event.nativeEvent;
      const dx = touch.pageX - active.startPageX;
      const dy = touch.pageY - active.startPageY;
      const box = boxSizes[overlay.id] ?? { width: 80, height: 34 };
      const nextPos = computeDragNormalizedPosition(
        active.startX,
        active.startY,
        dx,
        dy,
        canvasSize.width,
        canvasSize.height,
        box.width,
        box.height,
      );

      onUpdateOverlay(overlay.id, {
        x: nextPos.x,
        y: nextPos.y,
        position: normalizedToPositionPreset(nextPos.y),
      });
    },
    [boxSizes, canvasSize.height, canvasSize.width, interactive, onUpdateOverlay],
  );

  const handleResizeHandleGrant = useCallback(
    (overlay: EditableTextOverlay, event: GestureResponderEvent) => {
      if (!interactive) {
        return;
      }
      onSelectOverlay?.(overlay.id);
      const touch = event.nativeEvent.touches[0] ?? event.nativeEvent;
      gestureRef.current = {
        layerId: overlay.id,
        mode: 'handleResize',
        startX: overlay.x,
        startY: overlay.y,
        startPageX: touch.pageX,
        startPageY: touch.pageY,
        startDistance: 0,
        startFontSize: overlay.fontSize,
      };
    },
    [interactive, onSelectOverlay],
  );

  const handleResizeHandleMove = useCallback(
    (overlay: EditableTextOverlay, event: GestureResponderEvent) => {
      if (!interactive || !onUpdateOverlay) {
        return;
      }
      const active = gestureRef.current;
      if (
        !active ||
        active.layerId !== overlay.id ||
        active.mode !== 'handleResize'
      ) {
        return;
      }
      const touch = event.nativeEvent.touches[0] ?? event.nativeEvent;
      const dx = touch.pageX - active.startPageX;
      const dy = touch.pageY - active.startPageY;
      const delta = (dx + dy) / 2.2;
      const nextSize = Number(
        clampNumber(
          Math.round((active.startFontSize + delta) * 2) / 2,
          MIN_TEXT_FONT_SIZE,
          MAX_TEXT_FONT_SIZE,
        ).toFixed(1),
      );
      onUpdateOverlay(overlay.id, { fontSize: nextSize });
    },
    [interactive, onUpdateOverlay],
  );

  const handleCanvasPinchGrant = useCallback(
    (event: GestureResponderEvent) => {
      if (!interactive || !selectedLayer) {
        return;
      }
      const touches = event.nativeEvent.touches;
      if (touches.length >= 2) {
        canvasPinchRef.current = {
          layerId: selectedLayer.id,
          startDistance: computeTouchDistance(touches),
          startFontSize: selectedLayer.fontSize,
        };
      }
    },
    [interactive, selectedLayer],
  );

  const handleCanvasPinchMove = useCallback(
    (event: GestureResponderEvent) => {
      if (!interactive || !onUpdateOverlay || !selectedLayer) {
        return;
      }
      const touches = event.nativeEvent.touches;
      if (touches.length < 2) {
        return;
      }
      const dist = computeTouchDistance(touches);
      if (
        !canvasPinchRef.current ||
        canvasPinchRef.current.layerId !== selectedLayer.id
      ) {
        canvasPinchRef.current = {
          layerId: selectedLayer.id,
          startDistance: dist,
          startFontSize: selectedLayer.fontSize,
        };
        return;
      }
      const nextSize = computePinchFontSize(
        canvasPinchRef.current.startFontSize,
        canvasPinchRef.current.startDistance,
        dist,
      );
      onUpdateOverlay(selectedLayer.id, { fontSize: nextSize });
    },
    [interactive, onUpdateOverlay, selectedLayer],
  );

  return (
    <View
      onLayout={handleCanvasLayout}
      pointerEvents={interactive ? 'box-none' : 'none'}
      onStartShouldSetResponder={e =>
        interactive && Boolean(selectedLayer) && e.nativeEvent.touches.length >= 2
      }
      onMoveShouldSetResponder={e =>
        interactive && Boolean(selectedLayer) && e.nativeEvent.touches.length >= 2
      }
      onResponderTerminationRequest={() => false}
      onResponderGrant={handleCanvasPinchGrant}
      onResponderMove={handleCanvasPinchMove}
      onResponderRelease={() => {
        canvasPinchRef.current = null;
      }}
      onResponderTerminate={() => {
        canvasPinchRef.current = null;
      }}
      style={styles.canvasOverlayRoot}>
      {canvasSize.width > 0 && canvasSize.height > 0
        ? orderedVisibleLayers.map(overlay => {
            const isSelected = interactive && overlay.id === selectedOverlayId;
            const measured = boxSizes[overlay.id];
            const boxW = measured?.width ?? 0;
            const boxH = measured?.height ?? 0;

            const clamped = clampNormalizedPosition(
              overlay.x,
              overlay.y,
              boxW,
              boxH,
              canvasSize.width,
              canvasSize.height,
            );
            const centerX = clamped.x * canvasSize.width;
            const centerY = clamped.y * canvasSize.height;

            const handleHalo = isSelected ? 15 : 0;
            const scaledFontSize = getScaledFontSize(
              overlay.fontSize,
              canvasSize.width,
              canvasSize.height,
            );
            const displayText =
              overlay.style === 'boldReel'
                ? overlay.text.toUpperCase()
                : overlay.text;
            const pillBg = resolvePillBackground(overlay);
            const entranceAnim =
              overlayProgressMap && typeof overlayProgressMap[overlay.id] === 'number'
                ? getTextEntranceStyle(
                    overlay.animation,
                    overlayProgressMap[overlay.id],
                  )
                : null;

            const padH = scaledFontSize * 0.45;
            const padV = scaledFontSize * 0.28;
            const layerOpacity = boxW > 0 ? (entranceAnim?.opacity ?? 1) : 0;

            // Center inside a full-width slot row so growing text never pinches
            // against the canvas right edge and forces mid-word line breaks.
            const anchorRowStyle = {
              top: (boxH > 0 ? centerY - boxH / 2 : centerY - 20) - handleHalo,
              left: centerX - canvasSize.width / 2,
              width: canvasSize.width,
              opacity: layerOpacity,
            };
            const haloContainerStyle = {
              padding: handleHalo,
            };
            const innerBoxWidthConstraint = {
              maxWidth: canvasSize.width * 0.88,
            };
            const layerPillDynamicStyle = {
              paddingHorizontal: padH,
              paddingVertical: padV,
              borderRadius: scaledFontSize * 0.42,
              backgroundColor: pillBg ?? 'transparent',
            };
            const dynamicTextStyle = {
              color: overlay.color,
              fontSize: scaledFontSize,
              lineHeight: Math.round(scaledFontSize * 1.18),
              textAlign: overlay.alignment,
            };

            return (
              <View
                key={overlay.id}
                pointerEvents="box-none"
                style={[
                  styles.layerAnchorRow,
                  anchorRowStyle,
                  entranceAnim?.transform && entranceAnim.transform.length > 0
                    ? { transform: entranceAnim.transform }
                    : null,
                ]}>
                <View pointerEvents="box-none" style={haloContainerStyle}>
                  <View
                    onLayout={e => {
                      const { width, height } = e.nativeEvent.layout;
                      if (width > 0 && height > 0) {
                        setBoxSizes(prev => {
                          const existing = prev[overlay.id];
                          if (
                            existing &&
                            Math.abs(existing.width - width) < 1 &&
                            Math.abs(existing.height - height) < 1
                          ) {
                            return prev;
                          }
                          return { ...prev, [overlay.id]: { width, height } };
                        });
                      }
                    }}
                    onStartShouldSetResponder={() => interactive}
                    onMoveShouldSetResponder={() => interactive}
                    onResponderTerminationRequest={() => false}
                    onResponderGrant={e => handleLayerGrant(overlay, e)}
                    onResponderMove={e => handleLayerMove(overlay, e)}
                    onResponderRelease={() => {
                      gestureRef.current = null;
                    }}
                    onResponderTerminate={() => {
                      gestureRef.current = null;
                    }}
                    style={[
                      innerBoxWidthConstraint,
                      isSelected && styles.layerSelectedFrame,
                    ]}>
                    <View
                      style={[
                        styles.textPillSurface,
                        layerPillDynamicStyle,
                        !overlay.backgroundColor &&
                          overlay.style === 'minimalTag' &&
                          styles.minimalTagBorder,
                      ]}>
                      <Text
                        allowFontScaling={false}
                        textBreakStrategy="simple"
                        style={[
                          styles.overlayText,
                          getOverlayFontStyle(overlay.style),
                          dynamicTextStyle,
                        ]}>
                        {displayText}
                      </Text>
                    </View>
                  </View>

                  {isSelected ? (
                    <>
                      {onDeleteOverlay ? (
                        <Pressable
                          onPress={() => onDeleteOverlay(overlay.id)}
                          hitSlop={4}
                          style={({ pressed }) => [
                            styles.cornerBtn,
                            styles.cornerTopLeft,
                            pressed && styles.cornerPressed,
                          ]}>
                          <CloseHandleIcon />
                        </Pressable>
                      ) : null}

                      {onDuplicateOverlay ? (
                        <Pressable
                          onPress={() => onDuplicateOverlay(overlay.id)}
                          hitSlop={4}
                          style={({ pressed }) => [
                            styles.cornerBtn,
                            styles.cornerTopRight,
                            pressed && styles.cornerPressed,
                          ]}>
                          <CopyHandleIcon />
                        </Pressable>
                      ) : null}

                      <View
                        hitSlop={6}
                        onStartShouldSetResponder={() => true}
                        onMoveShouldSetResponder={() => true}
                        onResponderTerminationRequest={() => false}
                        onResponderGrant={e => handleResizeHandleGrant(overlay, e)}
                        onResponderMove={e => handleResizeHandleMove(overlay, e)}
                        onResponderRelease={() => {
                          gestureRef.current = null;
                        }}
                        onResponderTerminate={() => {
                          gestureRef.current = null;
                        }}
                        style={[styles.cornerBtn, styles.cornerBottomRight]}>
                        <ResizeHandleIcon />
                      </View>
                    </>
                  ) : null}
                </View>
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvasOverlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
  layerAnchorRow: {
    position: 'absolute',
    alignItems: 'center',
  },
  layerSelectedFrame: {
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  textPillSurface: {
    alignSelf: 'center',
  },
  minimalTagBorder: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  overlayText: {
    textShadowColor: 'rgba(0, 0, 0, 0.88)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  cornerBtn: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(15, 18, 28, 0.92)',
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    elevation: 6,
  },
  cornerTopLeft: {
    top: 2,
    left: 2,
  },
  cornerTopRight: {
    top: 2,
    right: 2,
  },
  cornerBottomRight: {
    bottom: 2,
    right: 2,
    backgroundColor: COLORS.accent,
    borderColor: COLORS.white,
  },
  cornerPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.92 }],
  },
  iconBox: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBar: {
    position: 'absolute',
    width: 10,
    height: 1.8,
    borderRadius: 1,
    backgroundColor: COLORS.white,
  },
  closeBarA: {
    transform: [{ rotate: '45deg' }],
  },
  closeBarB: {
    transform: [{ rotate: '-45deg' }],
  },
  copyBackRect: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 7,
    height: 8,
    borderRadius: 1.5,
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  copyFrontRect: {
    position: 'absolute',
    bottom: 1.5,
    right: 1.5,
    width: 7,
    height: 8,
    borderRadius: 1.5,
    backgroundColor: 'rgba(15, 18, 28, 0.96)',
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  resizeDiagonalWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
  },
  resizeShaft: {
    width: 10,
    height: 1.8,
    borderRadius: 1,
    backgroundColor: COLORS.white,
  },
  resizeHeadTopLeft: {
    position: 'absolute',
    left: 1,
    width: 5,
    height: 5,
    borderLeftWidth: 1.8,
    borderBottomWidth: 1.8,
    borderColor: COLORS.white,
    transform: [{ rotate: '45deg' }],
  },
  resizeHeadBottomRight: {
    position: 'absolute',
    right: 1,
    width: 5,
    height: 5,
    borderRightWidth: 1.8,
    borderTopWidth: 1.8,
    borderColor: COLORS.white,
    transform: [{ rotate: '45deg' }],
  },
});
