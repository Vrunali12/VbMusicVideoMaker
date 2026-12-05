import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';
import {
  EditableTextOverlay,
  MusicTrack,
  TemplateSlotState,
} from '../types/project';
import { VideoTemplate } from '../types/template';
import {
  formatEffectLabel,
  formatTransitionLabel,
} from '../utils/templateUtils';
import {
  ASPECT_RATIO_VALUES,
  EffectOverlayLayer,
  getTransitionAnimatedStyle,
} from './preview/previewVisuals';
import { InteractiveTextLayerCanvas } from './editor/InteractiveTextLayerCanvas';

interface PreviewStageProps {
  template: VideoTemplate;
  selectedSlotState: TemplateSlotState;
  totalSlots: number;
  textOverlays: ReadonlyArray<EditableTextOverlay>;
  selectedOverlayId: string | null;
  isTextEditingActive: boolean;
  currentMusic: MusicTrack | null;
  transitionTriggerKey: number;
  onPickSlotMedia: (slotId: string) => void;
  onSelectOverlay: (id: string) => void;
  onUpdateOverlay: (
    id: string,
    patch: Partial<EditableTextOverlay>,
  ) => void;
  onDeleteOverlay: (id: string) => void;
  onDuplicateOverlay: (id: string) => void;
}

export function PreviewStage({
  template,
  selectedSlotState,
  totalSlots,
  textOverlays,
  selectedOverlayId,
  isTextEditingActive,
  currentMusic,
  transitionTriggerKey,
  onPickSlotMedia,
  onSelectOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
  onDuplicateOverlay,
}: PreviewStageProps) {
  const { slot, media } = selectedSlotState;
  const [thumbFailed, setThumbFailed] = useState(false);
  const transitionAnim = useRef(new Animated.Value(1)).current;
  const flashVeilAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setThumbFailed(false);
  }, [media?.uri]);

  useEffect(() => {
    if (slot.transition === 'none') {
      transitionAnim.setValue(1);
      flashVeilAnim.setValue(0);
      return;
    }

    transitionAnim.setValue(0);
    Animated.timing(transitionAnim, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start();

    if (slot.transition === 'flash' || slot.transition === 'blur') {
      flashVeilAnim.setValue(slot.transition === 'flash' ? 0.85 : 0.45);
      Animated.timing(flashVeilAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } else {
      flashVeilAnim.setValue(0);
    }
  }, [flashVeilAnim, slot.id, slot.transition, transitionAnim, transitionTriggerKey]);

  const typeLabel =
    slot.acceptedType === 'video'
      ? 'Video'
      : slot.acceptedType === 'photo'
        ? 'Photo'
        : 'Photo or Video';

  const isVideoShort =
    media?.kind === 'video' &&
    typeof media.durationSec === 'number' &&
    media.durationSec > 0 &&
    media.durationSec < slot.durationSec;

  const animatedStyle = getTransitionAnimatedStyle(slot.transition, transitionAnim);

  return (
    <View style={styles.stageWrapper}>
      <Pressable
        onPress={() => Keyboard.dismiss()}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.canvasFrame,
          { aspectRatio: ASPECT_RATIO_VALUES[template.aspectRatio] },
        ]}>
        <Animated.View style={[styles.mediaMotionWrap, animatedStyle]}>
          {media ? (
            thumbFailed ? (
              <View style={styles.videoFallback}>
                <Text style={styles.videoFallbackIcon}>🎬</Text>
                <Text style={styles.videoFallbackTitle} numberOfLines={1}>
                  {media.fileName}
                </Text>
                <Text style={styles.videoFallbackMeta}>
                  {media.kind === 'video'
                    ? `Video Clip · ${media.durationSec ?? slot.durationSec}s`
                    : 'Image Selected'}
                </Text>
              </View>
            ) : (
              <Image
                source={{ uri: media.uri }}
                style={styles.previewImage}
                resizeMode="cover"
                onError={() => setThumbFailed(true)}
              />
            )
          ) : (
            <View style={styles.emptySlotContainer}>
              <Image
                source={template.thumbnail}
                style={styles.emptyBackdrop}
                resizeMode="cover"
              />
              <View style={styles.emptyOverlay}>
                <View style={styles.slotTypePill}>
                  <Text style={styles.slotTypePillText}>
                    SLOT #{slot.index} OF {totalSlots} · {typeLabel.toUpperCase()}
                  </Text>
                </View>

                <Text style={styles.emptyTitle} numberOfLines={2}>
                  {slot.label}
                </Text>
                <Text style={styles.emptyMeta}>
                  {slot.durationSec}s · {formatTransitionLabel(slot.transition)} ·{' '}
                  {formatEffectLabel(slot.effect)}
                </Text>

                <Pressable
                  onPress={() => onPickSlotMedia(slot.id)}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    { backgroundColor: template.accentColor },
                    pressed && styles.buttonPressed,
                  ]}>
                  <Text style={styles.primaryButtonText}>
                    + Select {typeLabel}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>

        <EffectOverlayLayer effect={slot.effect} />

        <Animated.View
          pointerEvents="none"
          style={[styles.flashVeil, { opacity: flashVeilAnim }]}
        />

        <View pointerEvents="box-none" style={styles.topOverlayRow}>
          <View style={styles.overlayBadgeCompact}>
            <Text style={styles.overlayBadgeText} numberOfLines={1}>
              EDIT · #{slot.index}/{totalSlots}
            </Text>
          </View>

          {media ? (
            <Pressable
              onPress={() => onPickSlotMedia(slot.id)}
              style={({ pressed }) => [
                styles.replaceChip,
                pressed && styles.buttonPressed,
              ]}>
              <Text style={styles.replaceChipText}>Replace</Text>
            </Pressable>
          ) : null}
        </View>

        <View pointerEvents="none" style={styles.bottomOverlayStack}>
          {isVideoShort && media ? (
            <View style={styles.warningChip}>
              <Text style={styles.warningChipText}>
                Clip ({media.durationSec}s) shorter than {slot.durationSec}s slot
              </Text>
            </View>
          ) : null}

          <View style={styles.overlayBadge}>
            <Text style={styles.overlayBadgeText} numberOfLines={1}>
              {formatTransitionLabel(slot.transition)} ·{' '}
              {formatEffectLabel(slot.effect)} ·{' '}
              {currentMusic ? `♪ ${currentMusic.title}` : 'No Music'}
            </Text>
          </View>
        </View>

        <InteractiveTextLayerCanvas
          overlays={textOverlays}
          selectedOverlayId={isTextEditingActive ? selectedOverlayId : null}
          interactive
          onSelectOverlay={onSelectOverlay}
          onUpdateOverlay={onUpdateOverlay}
          onDeleteOverlay={onDeleteOverlay}
          onDuplicateOverlay={onDuplicateOverlay}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stageWrapper: {
    flex: 1,
    minHeight: 140,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
  },
  canvasFrame: {
    maxHeight: '100%',
    maxWidth: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  mediaMotionWrap: {
    width: '100%',
    height: '100%',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  videoFallback: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    gap: 6,
  },
  videoFallbackIcon: {
    fontSize: 36,
  },
  videoFallbackTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  videoFallbackMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  flashVeil: {
    position: 'absolute',
    inset: 0,
    backgroundColor: COLORS.white,
  },
  textOverlayWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 4,
  },
  textPosTop: {
    top: 44,
  },
  textPosCenter: {
    top: '44%',
  },
  textPosBottom: {
    bottom: 42,
  },
  liveOverlayText: {
    textShadowColor: 'rgba(0, 0, 0, 0.88)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  minimalTagPill: {
    backgroundColor: 'rgba(11, 13, 18, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  topOverlayRow: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  bottomOverlayStack: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    zIndex: 4,
    gap: 5,
    alignItems: 'flex-start',
  },
  overlayBadge: {
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    maxWidth: '100%',
  },
  overlayBadgeCompact: {
    flexShrink: 1,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  overlayBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  warningChip: {
    backgroundColor: 'rgba(245, 158, 11, 0.92)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  warningChipText: {
    color: COLORS.black,
    fontSize: 10,
    fontWeight: '800',
  },
  replaceChip: {
    backgroundColor: 'rgba(255, 61, 110, 0.9)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  replaceChipText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  emptySlotContainer: {
    flex: 1,
    position: 'relative',
  },
  emptyBackdrop: {
    width: '100%',
    height: '100%',
    opacity: 0.3,
  },
  emptyOverlay: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(11, 13, 18, 0.56)',
  },
  slotTypePill: {
    backgroundColor: 'rgba(11, 13, 18, 0.84)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  slotTypePillText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  emptyMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 14,
  },
  primaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  buttonPressed: {
    opacity: 0.82,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
});
