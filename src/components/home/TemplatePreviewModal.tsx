import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';
import {
  formatEffectLabel,
  formatTransitionLabel,
  getTemplateSummary,
} from '../../utils/templateUtils';

interface TemplatePreviewModalProps {
  template: VideoTemplate | null;
  onClose: () => void;
  onUseTemplate: (template: VideoTemplate) => void;
}

export function TemplatePreviewModal({
  template,
  onClose,
  onUseTemplate,
}: TemplatePreviewModalProps) {
  const motionAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!template) {
      return;
    }
    motionAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(motionAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(motionAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [motionAnim, template]);

  if (!template) {
    return null;
  }

  const summary = getTemplateSummary(template);
  const scale = motionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const textOpacity = motionAnim.interpolate({
    inputRange: [0, 0.25, 0.85, 1],
    outputRange: [0.55, 1, 1, 0.65],
  });

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.previewBox}>
            <Animated.View
              style={[styles.previewMediaWrap, { transform: [{ scale }] }]}>
              <Image
                source={template.thumbnail}
                style={styles.previewImage}
                resizeMode="cover"
              />
            </Animated.View>

            <View style={styles.previewTopPill}>
              <Text style={styles.previewTopPillText}>
                TEMPLATE STYLE PREVIEW · {template.aspectRatio}
              </Text>
            </View>

            <Animated.View
              style={[styles.previewHeadlineWrap, { opacity: textOpacity }]}>
              <Text style={styles.previewHeadline}>
                {template.headlineSample}
              </Text>
              <Text style={styles.previewMusicTag}>
                ♪ {template.defaultMusic.title} · {template.defaultMusic.bpm} BPM
              </Text>
            </Animated.View>
          </View>

          <ScrollView
            style={styles.detailsScroll}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>{template.title}</Text>
            <Text style={styles.subtitle}>{template.subtitle}</Text>

            <View style={styles.specsRow}>
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Required Media</Text>
                <Text style={styles.specValue}>{summary.slotLabel}</Text>
              </View>
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Video Length</Text>
                <Text style={styles.specValue}>
                  {summary.totalDurationSec}s · {template.renderConfig.fps}fps
                </Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>TEMPLATE SLOT SEQUENCE</Text>
            <View style={styles.slotsWrap}>
              {template.slots.map(slot => (
                <View key={slot.id} style={styles.slotChip}>
                  <Text style={styles.slotChipIndex}>#{slot.index}</Text>
                  <Text style={styles.slotChipText}>
                    {slot.acceptedType === 'video' ? 'Video' : 'Photo'} ·{' '}
                    {slot.durationSec}s · {formatTransitionLabel(slot.transition)}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionLabel}>TRANSITIONS &amp; EFFECTS</Text>
            <Text style={styles.styleSummary}>
              Transitions:{' '}
              {summary.uniqueTransitions.map(formatTransitionLabel).join(', ')}
              {'\n'}Effects:{' '}
              {summary.uniqueEffects.map(formatEffectLabel).join(', ')}
            </Text>
          </ScrollView>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.cancelButtonText}>Close</Text>
            </Pressable>

            <Pressable
              onPress={() => onUseTemplate(template)}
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
    backgroundColor: 'rgba(5, 7, 10, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  previewBox: {
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14,
    backgroundColor: COLORS.black,
  },
  previewMediaWrap: {
    width: '100%',
    height: '100%',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewTopPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  previewTopPillText: {
    color: COLORS.textPrimary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  previewHeadlineWrap: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  previewHeadline: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  previewMusicTag: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  detailsScroll: {
    maxHeight: 250,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  specsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  specBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  specLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginBottom: 2,
  },
  specValue: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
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
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  useButton: {
    flex: 1.7,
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
    opacity: 0.82,
  },
});
