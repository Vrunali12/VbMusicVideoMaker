import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { findSampleMusicById } from '../../data/sampleMusic';
import { playSampleAudio, stopAudioPreview } from '../../services/audioPreview';
import { COLORS } from '../../theme/colors';
import { EditableTextOverlay } from '../../types/project';
import { VideoTemplate } from '../../types/template';
import {
  formatEffectLabel,
  formatTransitionLabel,
  getTemplateSummary,
} from '../../utils/templateUtils';
import { positionPresetToNormalizedY } from '../../utils/textLayerLayout';
import { InteractiveTextLayerCanvas } from '../editor/InteractiveTextLayerCanvas';
import {
  ASPECT_RATIO_VALUES,
  EffectOverlayLayer,
  getTransitionAnimatedStyle,
} from '../preview/previewVisuals';

interface TemplatePreviewModalProps {
  template: VideoTemplate | null;
  isFavorite?: boolean;
  onToggleFavorite?: (templateId: string) => void;
  onClose: () => void;
  onUseTemplate: (template: VideoTemplate) => void;
}

export function TemplatePreviewModal({
  template,
  isFavorite = false,
  onToggleFavorite,
  onClose,
  onUseTemplate,
}: TemplatePreviewModalProps) {
  const transitionAnim = useRef(new Animated.Value(1)).current;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [slotCursor, setSlotCursor] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  const usableHeight = Math.max(
    460,
    windowHeight - insets.top - insets.bottom - 24,
  );
  const sheetMaxHeight = Math.min(700, Math.round(usableHeight * 0.94));
  const showcaseHeight = Math.min(
    210,
    Math.max(152, Math.round(usableHeight * 0.27)),
  );
  const ratioValue = template ? ASPECT_RATIO_VALUES[template.aspectRatio] : 9 / 16;
  const maxFrameWidth = Math.max(180, Math.min(420, windowWidth - 28) - 52);
  const maxFrameHeight = showcaseHeight - 16;
  let frameHeight = maxFrameHeight;
  let frameWidth = Math.round(frameHeight * ratioValue);
  if (frameWidth > maxFrameWidth) {
    frameWidth = maxFrameWidth;
    frameHeight = Math.round(frameWidth / ratioValue);
  }

  const summary = useMemo(
    () => (template ? getTemplateSummary(template) : null),
    [template],
  );

  // Genuine timeline-driven slot preview using the template's real slot durations,
  // transitions, effects, and timed text overlays (no fake static zoom loop).
  useEffect(() => {
    if (!template || template.slots.length === 0) {
      setSlotCursor(0);
      setElapsedSec(0);
      setIsAudioPlaying(false);
      stopAudioPreview().catch(() => {});
      return;
    }

    setSlotCursor(0);
    setElapsedSec(0);

    const cumulativeStarts: number[] = [];
    let running = 0;
    for (const s of template.slots) {
      cumulativeStarts.push(running);
      running += s.durationSec;
    }
    const totalDur = Math.max(1, running);

    let tickSec = 0;
    let lastIdx = -1;

    const triggerSlotAnimation = (idx: number) => {
      const slot = template.slots[idx];
      if (!slot || slot.transition === 'none') {
        transitionAnim.setValue(1);
        return;
      }
      transitionAnim.setValue(0);
      Animated.timing(transitionAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }).start();
    };

    triggerSlotAnimation(0);
    lastIdx = 0;

    const interval = setInterval(() => {
      tickSec = (tickSec + 0.15) % totalDur;
      setElapsedSec(tickSec);

      let activeIdx = 0;
      for (let i = 0; i < template.slots.length; i += 1) {
        if (tickSec >= cumulativeStarts[i]) {
          activeIdx = i;
        }
      }
      if (activeIdx !== lastIdx) {
        lastIdx = activeIdx;
        setSlotCursor(activeIdx);
        triggerSlotAnimation(activeIdx);
      }
    }, 150);

    return () => {
      clearInterval(interval);
      stopAudioPreview().catch(() => {});
      setIsAudioPlaying(false);
    };
  }, [template, transitionAnim]);

  const mappedOverlays: EditableTextOverlay[] = useMemo(() => {
    if (!template) {
      return [];
    }
    return template.textOverlays
      .map((ov, idx) => ({
        ...ov,
        text: ov.defaultText,
        fontSize: ov.style === 'minimalTag' ? 15 : 22,
        alignment: 'center' as const,
        x: 0.5,
        y: positionPresetToNormalizedY(ov.position),
        visible: true,
        zIndex: idx,
        backgroundColor: null,
      }))
      .filter(
        ov => elapsedSec >= ov.startTimeSec && elapsedSec <= ov.endTimeSec,
      );
  }, [elapsedSec, template]);

  const handleToggleSampleAudio = async () => {
    if (!template) {
      return;
    }
    if (isAudioPlaying) {
      await stopAudioPreview().catch(() => {});
      setIsAudioPlaying(false);
      return;
    }
    const sample = findSampleMusicById(template.defaultMusic.id);
    if (!sample) {
      return;
    }
    try {
      await playSampleAudio(
        sample.rawResourceName,
        template.defaultMusic.defaultVolume,
        true,
      );
      setIsAudioPlaying(true);
    } catch {
      setIsAudioPlaying(false);
    }
  };

  const handleClose = () => {
    stopAudioPreview().catch(() => {});
    setIsAudioPlaying(false);
    onClose();
  };

  const handleUse = () => {
    if (!template) {
      return;
    }
    stopAudioPreview().catch(() => {});
    setIsAudioPlaying(false);
    onUseTemplate(template);
  };

  if (!template || !summary) {
    return null;
  }

  const activeSlot = template.slots[slotCursor] ?? template.slots[0];
  const slotAnimatedStyle = getTransitionAnimatedStyle(
    activeSlot.transition,
    transitionAnim,
  );
  const progressPct =
    summary.totalDurationSec > 0
      ? Math.min(100, (elapsedSec / summary.totalDurationSec) * 100)
      : 0;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={handleClose}>
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: Math.max(16, insets.top + 8),
            paddingBottom: Math.max(16, insets.bottom + 8),
          },
        ]}>
        <View style={[styles.sheet, { maxHeight: sheetMaxHeight }]}>
          <View style={styles.modalHeaderRow}>
            <View style={styles.headerMetaGroup}>
              <View style={styles.previewTopPill}>
                <Text style={styles.previewTopPillText} numberOfLines={1}>
                  RECIPE PREVIEW · #{activeSlot.index}/{template.slots.length}
                </Text>
              </View>
              <View style={styles.ratioBadge}>
                <Text style={styles.ratioBadgeText} numberOfLines={1}>
                  {template.aspectRatio}
                </Text>
              </View>
            </View>

            {onToggleFavorite ? (
              <Pressable
                onPress={() => onToggleFavorite(template.id)}
                style={[
                  styles.favPill,
                  isFavorite && styles.favPillActive,
                ]}>
                <Text
                  style={[
                    styles.favPillText,
                    isFavorite && styles.favPillTextActive,
                  ]}>
                  {isFavorite ? '♥ Saved' : '♡ Save'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyScrollContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.previewStage}>
              <View
                style={[
                  styles.previewShowcase,
                  { height: showcaseHeight },
                ]}>
                <Image
                  source={template.thumbnail}
                  style={styles.ambientBackdrop}
                  resizeMode="cover"
                  blurRadius={16}
                />
                <View style={styles.ambientScrim} />

                <View
                  style={[
                    styles.previewBox,
                    { width: frameWidth, height: frameHeight },
                  ]}>
                  <Animated.View
                    style={[styles.previewMediaWrap, slotAnimatedStyle]}>
                    <Image
                      source={template.thumbnail}
                      style={styles.previewImage}
                      resizeMode="cover"
                    />
                  </Animated.View>

                  <EffectOverlayLayer effect={activeSlot.effect} />

                  <InteractiveTextLayerCanvas
                    overlays={mappedOverlays}
                    interactive={false}
                  />
                </View>
              </View>

              <View style={styles.playbackBar}>
                <View style={styles.playbackMetaRow}>
                  <Text style={styles.previewMetaLine} numberOfLines={1}>
                    {activeSlot.label} ·{' '}
                    {formatTransitionLabel(activeSlot.transition)} ·{' '}
                    {formatEffectLabel(activeSlot.effect)}
                  </Text>
                  <Text style={styles.playbackTimeText}>
                    {elapsedSec.toFixed(1)}s / {summary.totalDurationSec}s
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${progressPct}%` }]}
                  />
                </View>
              </View>

              <Pressable
                onPress={handleToggleSampleAudio}
                style={({ pressed }) => [
                  styles.audioPreviewBtn,
                  isAudioPlaying && styles.audioPreviewBtnActive,
                  pressed && styles.pressed,
                ]}>
                <Text
                  style={[
                    styles.audioPreviewText,
                    isAudioPlaying && styles.audioPreviewTextActive,
                  ]}
                  numberOfLines={1}>
                  {isAudioPlaying
                    ? `⏹ Stop Music (${template.defaultMusic.title})`
                    : `▶ Listen Music: ${template.defaultMusic.title} (${template.defaultMusic.recommendedCategory})`}
                </Text>
              </Pressable>
            </View>

            <View style={styles.detailsSection}>
              <Text style={styles.title}>{template.title}</Text>
              <Text style={styles.subtitle}>{template.subtitle}</Text>

              <View style={styles.specsGrid}>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>Required Media</Text>
                  <Text style={styles.specValue}>{summary.slotLabel}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>Duration & Ratio</Text>
                  <Text style={styles.specValue}>
                    {summary.totalDurationSec}s · {template.aspectRatio}
                  </Text>
                </View>
              </View>

              <View style={styles.musicRecCard}>
                <Text style={styles.specLabel}>Recommended Music</Text>
                <Text style={styles.specValue}>
                  ♪ {template.defaultMusic.title} ·{' '}
                  {template.defaultMusic.recommendedCategory} (
                  {template.defaultMusic.bpm} BPM)
                </Text>
              </View>

              <Text style={styles.sectionLabel}>TEMPLATE SLOT SEQUENCE</Text>
              <View style={styles.slotsWrap}>
                {template.slots.map((slot, idx) => (
                  <View
                    key={slot.id}
                    style={[
                      styles.slotChip,
                      idx === slotCursor && styles.slotChipActive,
                    ]}>
                    <Text style={styles.slotChipIndex}>#{slot.index}</Text>
                    <Text style={styles.slotChipText}>
                      {slot.acceptedType === 'video' ? 'Video' : 'Photo'} ·{' '}
                      {slot.durationSec}s ·{' '}
                      {formatTransitionLabel(slot.transition)}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionLabel}>TRANSITIONS & EFFECTS</Text>
              <Text style={styles.styleSummary}>
                Transitions:{' '}
                {summary.uniqueTransitions
                  .map(formatTransitionLabel)
                  .join(', ')}
                {'\n'}Effects:{' '}
                {summary.uniqueEffects.length > 0
                  ? summary.uniqueEffects.map(formatEffectLabel).join(', ')
                  : 'Clean / Original'}
              </Text>
            </View>
          </ScrollView>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.cancelButtonText}>Close</Text>
            </Pressable>

            <Pressable
              onPress={handleUse}
              style={({ pressed }) => [
                styles.useButton,
                { backgroundColor: template.accentColor },
                pressed && styles.pressed,
              ]}>
              <Text style={styles.useButtonText}>Use This Template</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 10, 0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 10,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerMetaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  previewTopPill: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  previewTopPillText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  ratioBadge: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratioBadgeText: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
  },
  favPill: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  favPillActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  favPillText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  favPillTextActive: {
    color: COLORS.accent,
  },
  bodyScroll: {
    flexShrink: 1,
  },
  bodyScrollContent: {
    gap: 12,
    paddingBottom: 4,
  },
  previewStage: {
    gap: 8,
  },
  previewShowcase: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    position: 'relative',
  },
  ambientBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.24,
  },
  ambientScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7, 9, 14, 0.56)',
  },
  previewBox: {
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  previewMediaWrap: {
    width: '100%',
    height: '100%',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  playbackBar: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 5,
  },
  playbackMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewMetaLine: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  playbackTimeText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  audioPreviewBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  audioPreviewBtnActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  audioPreviewText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  audioPreviewTextActive: {
    color: COLORS.secondaryAccent,
  },
  detailsSection: {
    gap: 0,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
    marginBottom: 10,
  },
  specsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  specBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 9,
  },
  musicRecCard: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 9,
    marginBottom: 10,
  },
  specLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  specValue: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  slotChipActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  slotChipIndex: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
  },
  slotChipText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  styleSummary: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  useButton: {
    flex: 2,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  useButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});
