import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';
import {
  AspectRatio,
  EditableTextOverlay,
  EffectType,
  MusicTrack,
  TemplateSlotState,
  TransitionType,
} from '../types/project';
import { TextOverlayStyle, VideoTemplate } from '../types/template';
import {
  formatEffectLabel,
  formatTransitionLabel,
} from '../utils/templateUtils';

interface PreviewStageProps {
  template: VideoTemplate;
  selectedSlotState: TemplateSlotState;
  totalSlots: number;
  activeOverlay: EditableTextOverlay | null;
  currentMusic: MusicTrack | null;
  transitionTriggerKey: number;
  onPickSlotMedia: (slotId: string) => void;
}

const ASPECT_RATIO_VALUES: Record<AspectRatio, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
};

function getOverlayFontStyle(styleType: TextOverlayStyle) {
  switch (styleType) {
    case 'cinematicSerif':
      return {
        fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia',
        fontWeight: '600' as const,
        letterSpacing: 1.4,
      };
    case 'neonGlow':
      return {
        fontWeight: '900' as const,
        letterSpacing: 1.1,
        textShadowColor: '#00E5FF',
        textShadowRadius: 10,
      };
    case 'minimalTag':
      return {
        fontWeight: '700' as const,
        letterSpacing: 2.0,
      };
    case 'festivePop':
      return {
        fontWeight: '900' as const,
        letterSpacing: 0.6,
        textShadowColor: 'rgba(255, 61, 110, 0.85)',
        textShadowRadius: 8,
      };
    case 'boldReel':
    default:
      return {
        fontWeight: '900' as const,
        letterSpacing: 0.4,
      };
  }
}

function renderEffectLayers(effect: EffectType) {
  switch (effect) {
    case 'cinematic':
      return (
        <View pointerEvents="none" style={styles.effectLayer}>
          <View style={styles.cinematicTint} />
          <View style={styles.letterboxTop} />
          <View style={styles.letterboxBottom} />
        </View>
      );
    case 'glow':
      return <View pointerEvents="none" style={styles.glowOverlay} />;
    case 'lightLeak':
      return (
        <View pointerEvents="none" style={styles.effectLayer}>
          <View style={styles.lightLeakTopLeft} />
          <View style={styles.lightLeakBottomRight} />
        </View>
      );
    case 'vintage':
      return <View pointerEvents="none" style={styles.vintageOverlay} />;
    case 'flash':
      return <View pointerEvents="none" style={styles.flashEffectOverlay} />;
    case 'warm':
      return <View pointerEvents="none" style={styles.warmOverlay} />;
    case 'cool':
      return <View pointerEvents="none" style={styles.coolOverlay} />;
    case 'bw':
      return <View pointerEvents="none" style={styles.bwOverlay} />;
    case 'vibrant':
      return <View pointerEvents="none" style={styles.vibrantOverlay} />;
    case 'none':
    default:
      return null;
  }
}

function getTransitionTransforms(
  transition: TransitionType,
  anim: Animated.Value,
) {
  switch (transition) {
    case 'fade':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.18, 1],
        }),
        transform: [],
      };
    case 'slideLeft':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
        transform: [
          {
            translateX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [65, 0],
            }),
          },
        ],
      };
    case 'slideUp':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [55, 0],
            }),
          },
        ],
      };
    case 'zoomIn':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.85, 1.04],
            }),
          },
        ],
      };
    case 'zoomOut':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.18, 1.0],
            }),
          },
        ],
      };
    case 'smoothMotion':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.0, 1.07],
            }),
          },
          {
            translateX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [-8, 8],
            }),
          },
        ],
      };
    case 'blur':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.4, 1],
        }),
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.06, 1.0],
            }),
          },
        ],
      };
    case 'wipe':
      return {
        opacity: 1,
        transform: [
          {
            scaleX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.72, 1],
            }),
          },
        ],
      };
    case 'flash':
    case 'none':
    default:
      return { opacity: 1, transform: [] };
  }
}

export function PreviewStage({
  template,
  selectedSlotState,
  totalSlots,
  activeOverlay,
  currentMusic,
  transitionTriggerKey,
  onPickSlotMedia,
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

  const animatedStyle = getTransitionTransforms(slot.transition, transitionAnim);

  const overlayPositionStyle =
    activeOverlay?.position === 'top'
      ? styles.textPosTop
      : activeOverlay?.position === 'center'
        ? styles.textPosCenter
        : styles.textPosBottom;

  return (
    <Pressable onPress={() => Keyboard.dismiss()} style={styles.stageWrapper}>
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

        {renderEffectLayers(slot.effect)}

        <Animated.View
          pointerEvents="none"
          style={[styles.flashVeil, { opacity: flashVeilAnim }]}
        />

        {activeOverlay && activeOverlay.text.trim().length > 0 ? (
          <View
            pointerEvents="none"
            style={[styles.textOverlayWrap, overlayPositionStyle]}>
            <Text
              style={[
                styles.liveOverlayText,
                getOverlayFontStyle(activeOverlay.style),
                {
                  color: activeOverlay.color,
                  fontSize: activeOverlay.fontSize,
                  textAlign: activeOverlay.alignment,
                },
                activeOverlay.style === 'minimalTag' && styles.minimalTagPill,
              ]}>
              {activeOverlay.text}
            </Text>
          </View>
        ) : null}

        <View style={styles.topOverlayRow}>
          <View style={styles.overlayBadge}>
            <Text style={styles.overlayBadgeText}>
              EDIT PREVIEW · #{slot.index}/{totalSlots}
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

        <View style={styles.bottomOverlayStack}>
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
      </View>
    </Pressable>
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
  effectLayer: {
    position: 'absolute',
    inset: 0,
  },
  cinematicTint: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(14, 165, 233, 0.08)',
  },
  letterboxTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '8%',
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
  },
  letterboxBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '8%',
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
  },
  glowOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(253, 224, 71, 0.13)',
    borderWidth: 6,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  lightLeakTopLeft: {
    position: 'absolute',
    top: -30,
    left: -30,
    width: '65%',
    height: '50%',
    borderRadius: 160,
    backgroundColor: 'rgba(251, 113, 133, 0.24)',
  },
  lightLeakBottomRight: {
    position: 'absolute',
    bottom: -30,
    right: -30,
    width: '55%',
    height: '42%',
    borderRadius: 140,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  vintageOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(180, 115, 55, 0.22)',
    borderWidth: 10,
    borderColor: 'rgba(28, 16, 8, 0.35)',
  },
  flashEffectOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  warmOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(249, 115, 22, 0.18)',
  },
  coolOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
  },
  bwOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(24, 28, 36, 0.44)',
  },
  vibrantOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(236, 72, 153, 0.14)',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bottomOverlayStack: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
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
